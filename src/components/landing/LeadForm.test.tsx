import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { en } from "@/lib/i18n/messages/en";
import { LeadForm, type LeadFormText } from "./LeadForm";

const text: LeadFormText = {
  title: "Register your shop",
  fields: en.leads.fields,
  errors: en.leads.errors,
  submit: en.leads.submit,
  submitting: en.leads.submitting,
  successTitle: en.leads.successTitle,
  successBody: en.leads.successBody,
  apiErrors: en.errors,
};

function renderForm(kind: "shop" | "rider" = "shop") {
  render(
    <LeadForm
      kind={kind}
      locale="en"
      text={text}
      areas={[{ value: "Smouha", label: "Smouha" }]}
      shopTypes={[
        { value: "parts_shop", label: "Parts shop" },
        { value: "both", label: "Both" },
      ]}
      vehicleTypes={[
        { value: "motorcycle", label: "Motorcycle" },
        { value: "car", label: "Car" },
      ]}
    />,
  );
}

async function fillShop() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/^Name/), "Mahmoud");
  await user.type(screen.getByLabelText(/^Shop name/), "El Nour");
  await user.type(screen.getByLabelText(/^Mobile number/), "01012345678");
  await user.selectOptions(screen.getByLabelText(/^Area/), "Smouha");
  await user.click(screen.getByLabelText("Parts shop"));
  await user.click(screen.getByLabelText(en.leads.fields.consent));
  return user;
}

function mockFetch(status: number, body: unknown) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("LeadForm", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.test"));
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("shows every missing field, links the messages and focuses the first", async () => {
    const fetchMock = mockFetch(202, { status: "received" });
    renderForm();
    await userEvent.click(screen.getByRole("button", { name: "Request an invitation" }));

    expect(screen.getByRole("alert")).toHaveTextContent(en.leads.errors.summary);
    expect(screen.getByLabelText(/^Name/)).toHaveAccessibleDescription(en.leads.errors.name);
    expect(screen.getByLabelText(en.leads.fields.consent)).toHaveAccessibleDescription(en.leads.errors.consent);
    expect(screen.getByLabelText(/^Name/)).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a phone that is not an Egyptian mobile before sending", async () => {
    const fetchMock = mockFetch(202, { status: "received" });
    renderForm();
    const user = await fillShop();
    await user.clear(screen.getByLabelText(/^Mobile number/));
    await user.type(screen.getByLabelText(/^Mobile number/), "+14155550100");
    await user.click(screen.getByRole("button", { name: "Request an invitation" }));
    expect(screen.getByLabelText(/^Mobile number/)).toHaveFocus();
    expect(screen.getByText(en.leads.errors.phone)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends a complete form and shows the thank-you message", async () => {
    const fetchMock = mockFetch(202, { status: "received" });
    renderForm();
    const user = await fillShop();
    await user.click(screen.getByRole("button", { name: "Request an invitation" }));

    expect(await screen.findByText(en.leads.successTitle)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId("shop-lead-success")).toHaveFocus());
    expect(JSON.parse(String((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body))).toMatchObject({
      type: "shop",
      phone: "+201012345678",
      shopType: "parts_shop",
      consent: true,
    });
  });

  it("highlights the fields the API rejects", async () => {
    mockFetch(400, {
      code: "VALIDATION_FAILED",
      message: "x",
      requestId: "r",
      details: [{ path: "phone", issue: "must be an Egyptian mobile number" }],
    });
    renderForm();
    const user = await fillShop();
    await user.click(screen.getByRole("button", { name: "Request an invitation" }));
    expect(await screen.findByText(en.leads.errors.phone)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Mobile number/)).toHaveFocus();
  });

  it.each([
    ["RATE_LIMITED", 429],
    ["INTERNAL_ERROR", 500],
  ])("shows a translated message for %s and keeps the input", async (code, status) => {
    mockFetch(status, { code, message: "x", requestId: "r" });
    renderForm();
    const user = await fillShop();
    await user.click(screen.getByRole("button", { name: "Request an invitation" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(en.errors[code as keyof typeof en.errors]);
    expect(screen.getByLabelText(/^Name/)).toHaveValue("Mahmoud");
  });

  it("shows a network message when the API cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("offline"))));
    renderForm();
    const user = await fillShop();
    await user.click(screen.getByRole("button", { name: "Request an invitation" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(en.errors.NETWORK_ERROR);
  });

  it("asks riders for a vehicle, not a shop", async () => {
    renderForm("rider");
    expect(screen.queryByLabelText(/^Shop name/)).not.toBeInTheDocument();
    expect(screen.getByRole("group", { name: /Vehicle/ })).toBeInTheDocument();
  });

  it("keeps the honeypot out of reach of keyboard and screen readers", () => {
    renderForm();
    const trap = document.querySelector<HTMLInputElement>('input[name="website"]')!;
    expect(trap).toHaveAttribute("tabindex", "-1");
    expect(trap.closest('[aria-hidden="true"]')).not.toBeNull();
  });
});
