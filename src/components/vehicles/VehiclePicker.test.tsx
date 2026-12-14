import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ar } from "@/lib/i18n/messages/ar";
import { en } from "@/lib/i18n/messages/en";
import { VehiclePicker } from "./VehiclePicker";

const makes = [
  { id: "mk-toyota", vehicleType: "car", slug: "toyota", nameEn: "Toyota", nameAr: "تويوتا" },
  { id: "mk-hyundai", vehicleType: "car", slug: "hyundai", nameEn: "Hyundai", nameAr: "هيونداي" },
];
const models = [{ id: "md-corolla", makeId: "mk-toyota", slug: "corolla", nameEn: "Corolla", nameAr: "كورولا" }];
const variant = { id: "v-16a", slug: "1-6-automatic", nameEn: "1.6 L automatic", nameAr: "1.6 لتر أوتوماتيك", engineCc: 1600, fuel: "petrol", transmission: "automatic" };
const generations = [
  { id: "g-2014", modelId: "md-corolla", slug: "2014-2019", nameEn: "2014–2019", nameAr: "2014–2019", yearFrom: 2014, yearTo: 2019, bodyType: "sedan", variants: [variant] },
  { id: "g-old", modelId: "md-corolla", slug: "1990", nameEn: "1990–1991", nameAr: "1990–1991", yearFrom: 1990, yearTo: 1991, bodyType: null, variants: [] },
];

function mockTree() {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const u = new URL(url);
      calls.push(`${u.pathname}${u.search}`);
      const body = u.pathname.endsWith("/makes")
        ? { items: makes }
        : u.pathname.endsWith("/models")
          ? { items: models }
          : { items: generations };
      return new Response(JSON.stringify(body), { status: 200 });
    }),
  );
  return calls;
}

function renderPicker(onConfirm = vi.fn()) {
  render(<VehiclePicker locale="en" text={en.picker} confirmLabel="Add to garage" onConfirm={onConfirm} />);
  return onConfirm;
}

describe("VehiclePicker", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.test"));
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("separates the Arabic summary with the Arabic comma (a dot reads as zero)", async () => {
    mockTree();
    render(<VehiclePicker locale="ar" text={ar.picker} confirmLabel="ضيف" onConfirm={vi.fn()} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: ar.picker.types.car }));
    await user.click(await screen.findByRole("button", { name: "تويوتا" }));
    await user.click(await screen.findByRole("button", { name: "كورولا" }));
    await user.click(await screen.findByRole("button", { name: /2014–2019/ }));
    await user.click(screen.getByRole("button", { name: "2016" }));
    await user.click(screen.getByRole("button", { name: ar.picker.variantUnknown }));
    expect(screen.getByTestId("picker-summary")).toHaveTextContent("تويوتا، كورولا، 2016");
  });

  it("walks type → make → model → generation → year → engine and returns the choice", async () => {
    const calls = mockTree();
    const onConfirm = renderPicker();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Car" }));
    await user.click(await screen.findByRole("button", { name: "Toyota" }));
    await user.click(await screen.findByRole("button", { name: "Corolla" }));
    await user.click(await screen.findByRole("button", { name: /2014–2019/ }));
    await user.click(screen.getByRole("button", { name: "2016" }));
    await user.click(screen.getByRole("button", { name: "1.6 L automatic" }));

    expect(screen.getByTestId("picker-summary")).toHaveTextContent("Toyota · Corolla · 2016 · 1.6 L automatic");
    await user.click(screen.getByRole("button", { name: "Add to garage" }));
    expect(onConfirm).toHaveBeenCalledWith(
      expect.objectContaining({ vehicleType: "car", year: 2016, variant: expect.objectContaining({ id: "v-16a" }) }),
    );
    expect(onConfirm.mock.calls[0][0].generation.id).toBe("g-2014");
    expect(calls).toEqual([
      "/v1/vehicles/makes?type=car",
      "/v1/vehicles/makes/mk-toyota/models",
      "/v1/vehicles/models/md-corolla/generations",
    ]);
  });

  it("searches inside a step in either language, and focuses the search box", async () => {
    mockTree();
    renderPicker();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Car" }));
    const search = await screen.findByRole("searchbox", { name: "Search: Make" });
    await waitFor(() => expect(search).toHaveFocus());
    await screen.findByRole("button", { name: "Toyota" });

    await user.type(search, "هيون");
    expect(screen.queryByRole("button", { name: "Toyota" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hyundai" })).toBeInTheDocument();
    await user.clear(search);
    await user.type(search, "bmw");
    expect(screen.getByText("No matches")).toBeInTheDocument();
  });

  it("allows an unknown engine, and skips the engine step when there are none", async () => {
    mockTree();
    const onConfirm = renderPicker();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Car" }));
    await user.click(await screen.findByRole("button", { name: "Toyota" }));
    await user.click(await screen.findByRole("button", { name: "Corolla" }));
    await user.click(await screen.findByRole("button", { name: /1990–1991/ }));
    await user.click(screen.getByRole("button", { name: "1990" }));
    expect(screen.getByTestId("picker-summary")).toHaveTextContent("Toyota · Corolla · 1990");

    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("heading", { name: "Model year" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Back" }));
    await user.click(await screen.findByRole("button", { name: /2014–2019/ }));
    await user.click(screen.getByRole("button", { name: "2015" }));
    await user.click(screen.getByRole("button", { name: "I don't know" }));
    await user.click(screen.getByRole("button", { name: "Add to garage" }));
    expect(onConfirm.mock.calls[0][0]).toMatchObject({ year: 2015, variant: null });
  });

  it("works with the keyboard alone", async () => {
    mockTree();
    renderPicker();
    const user = userEvent.setup();
    await user.tab();
    expect(screen.getByRole("button", { name: "Car" })).toHaveFocus();
    await user.keyboard("{Enter}");
    await screen.findByRole("button", { name: "Toyota" });
    await user.tab();
    await user.tab();
    expect(screen.getByRole("button", { name: "Hyundai" })).toHaveFocus();
    await user.keyboard("{Enter}");
    await screen.findByRole("searchbox", { name: "Search: Model" });
  });

  it("offers a retry when a list cannot be loaded", async () => {
    let fail = true;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => (fail ? Promise.reject(new TypeError("offline")) : new Response(JSON.stringify({ items: makes })))),
    );
    renderPicker();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Car" }));
    expect(await screen.findByText(en.picker.loadFailed)).toBeInTheDocument();
    fail = false;
    await user.click(screen.getByRole("button", { name: en.picker.retry }));
    expect(await screen.findByRole("button", { name: "Toyota" })).toBeInTheDocument();
  });
});
