import { fireEvent, render as rtlRender, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { LocaleProvider } from "@/components/i18n/Link";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { en } from "@/lib/i18n/messages/en";
import { csvHeaders, guessMapping } from "@/lib/shop/imports";
import { ImportSourceForm } from "./ImportSourceForm";

/** These tests show the English UI, so internal links and redirects carry /en. */
const render = (ui: ReactElement) => rtlRender(<LocaleProvider locale="en">{ui}</LocaleProvider>);

const router = { push: vi.fn(), refresh: vi.fn() };
vi.mock("next/navigation", () => ({ useParams: () => ({ locale: "en" }), useRouter: () => router }));
const api = vi.hoisted(() => ({ createSource: vi.fn() }));
vi.mock("@/lib/shop/imports", async (original) => ({ ...(await original<typeof import("@/lib/shop/imports")>()), createSource: api.createSource }));

const branches = [{ id: "b1", name: "Main", area: "Sidi Gaber", isActive: true }];
const submit = () => fireEvent.submit(screen.getByRole("form", { name: en.imports.newTitle }));

beforeEach(() => vi.clearAllMocks());

describe("CSV headers", () => {
  it("reads the first row with quotes, a BOM and any common separator", () => {
    expect(csvHeaders('﻿SKU,"Item name","Price, EGP",Qty\r\nA1,Pads,850,3')).toEqual(["SKU", "Item name", "Price, EGP", "Qty"]);
    expect(csvHeaders("كود;الاسم;السعر;الكمية\n1;تيل;850;2")).toEqual(["كود", "الاسم", "السعر", "الكمية"]);
    expect(csvHeaders("\n\nSKU\tName\tPrice\tQty")).toEqual(["SKU", "Name", "Price", "Qty"]);
    expect(csvHeaders('"He said ""hi""",x')).toEqual(['He said "hi"', "x"]);
  });

  it("guesses each field's column in English or Arabic, never one column twice", () => {
    expect(guessMapping(["SKU", "Item name", "Price", "Qty", "Part No", "Brand"])).toEqual({
      sku: "SKU",
      name: "Item name",
      price: "Price",
      quantity: "Qty",
      partNumber: "Part No",
      brand: "Brand",
    });
    expect(guessMapping(["كود", "الاسم", "السعر", "الكمية"])).toEqual({ sku: "كود", name: "الاسم", price: "السعر", quantity: "الكمية" });
    expect(guessMapping(["Something", "Else"])).toEqual({});
  });
});

describe("ImportSourceForm", () => {
  it("needs a name, the four required columns, and a column per field", async () => {
    render(<ImportSourceForm locale="en" t={en} orgId="o1" branches={branches} />);
    await userEvent.type(screen.getByTestId("map-sku"), "Code");
    await userEvent.type(screen.getByTestId("map-name"), "code");
    submit();
    expect(await screen.findByText(en.imports.form.errors.name)).toBeInTheDocument();
    expect(screen.getAllByText(en.imports.form.errors.duplicate)).toHaveLength(2);
    expect(screen.getAllByText(en.imports.form.errors.required)).toHaveLength(2);
    expect(api.createSource).not.toHaveBeenCalled();
  });

  it("a Google Sheet source needs a Google Sheets link", async () => {
    render(<ImportSourceForm locale="en" t={en} orgId="o1" branches={branches} />);
    await userEvent.click(screen.getByLabelText(en.imports.kinds.google_sheet));
    await userEvent.type(screen.getByLabelText(/^Google Sheet link/), "https://example.com/sheet");
    submit();
    expect(await screen.findByText(en.imports.form.errors.sheetUrl)).toBeInTheDocument();
  });

  it("fills the columns from a CSV file and saves the source", async () => {
    api.createSource.mockResolvedValue({ id: "src1" });
    render(<ImportSourceForm locale="en" t={en} orgId="o1" branches={branches} />);
    await userEvent.type(screen.getByLabelText(/^Source name/), "Main stock");
    const csv = new File(["SKU,Item name,Price,Qty,Notes\nA1,Pads,850,3,x"], "stock.csv", { type: "text/csv" });
    await userEvent.upload(screen.getByLabelText(en.imports.form.readHeaders), csv);
    expect(await screen.findByText("Found 5 columns.")).toBeInTheDocument();
    expect(screen.getByTestId("map-price")).toHaveValue("Price");
    submit();
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/en/shop/o1/imports/src1"));
    expect(api.createSource).toHaveBeenCalledWith("o1", {
      name: "Main stock",
      kind: "upload",
      branchId: "b1",
      sheetUrl: null,
      mapping: { sku: "SKU", name: "Item name", price: "Price", quantity: "Qty", partNumber: null, brand: null, condition: null, notes: "Notes" },
      defaultCondition: "new",
    });
  });
});
