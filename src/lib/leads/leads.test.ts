import { afterEach, describe, expect, it, vi } from "vitest";
import { fieldsFromApiIssues, submitLead, validateLead, type LeadFormValues } from "./leads";

const shop: LeadFormValues = {
  name: "Mahmoud",
  phone: "010 1234 5678",
  area: "Smouha",
  shopName: "El Nour",
  shopType: "parts_shop",
  consent: true,
  website: "",
};

describe("validateLead", () => {
  it("accepts a complete shop form", () => {
    expect(validateLead("shop", shop)).toEqual([]);
  });

  it("lists every bad field in form order", () => {
    expect(
      validateLead("shop", { ...shop, name: " ", phone: "123", area: "Paris", shopType: "", consent: false }),
    ).toEqual(["name", "phone", "area", "shopType", "consent"]);
  });

  it("checks rider fields, not shop fields, for riders", () => {
    expect(validateLead("rider", { ...shop, shopName: "", vehicleType: "bicycle" })).toEqual(["vehicleType"]);
    expect(validateLead("rider", { ...shop, vehicleType: "motorcycle" })).toEqual([]);
  });
});

describe("submitLead", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("posts a normalised body for the right kind", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.test");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ status: "received" }), { status: 202 }));
    vi.stubGlobal("fetch", fetchMock);
    await submitLead("shop", { ...shop, vehicleType: "car" }, "en");

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.test/v1/leads");
    expect(JSON.parse(String(init.body))).toEqual({
      type: "shop",
      name: "Mahmoud",
      phone: "+201012345678",
      area: "Smouha",
      locale: "en",
      consent: true,
      shopName: "El Nour",
      shopType: "parts_shop",
    });
  });

  it("passes the honeypot through so the API can drop bots", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.test");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ status: "received" }), { status: 202 }));
    vi.stubGlobal("fetch", fetchMock);
    await submitLead("rider", { ...shop, vehicleType: "car", website: "spam" }, "ar");
    const body = JSON.parse(String((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(body).toMatchObject({ type: "rider", vehicleType: "car", website: "spam" });
    expect(body).not.toHaveProperty("shopName");
  });
});

describe("fieldsFromApiIssues", () => {
  it("keeps only fields the form has", () => {
    expect(fieldsFromApiIssues({ consent: "x", phone: "y", "": "root", type: "z" })).toEqual(["phone", "consent"]);
  });
});
