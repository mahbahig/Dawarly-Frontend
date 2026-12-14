import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { JsonLd, serializeJsonLd } from "./JsonLd";

describe("JsonLd", () => {
  it("cannot be broken out of with a closing script tag", () => {
    const evil = { name: "</script><script>alert(1)</script>", other: "a & b > c" };
    const out = serializeJsonLd(evil);
    for (const char of ["<", ">", "&"]) expect(out).not.toContain(char);
    expect(JSON.parse(out)).toEqual(evil);
  });

  it("renders one JSON-LD script", () => {
    const { container } = render(<JsonLd data={{ "@type": "Organization", name: "Dawarly" }} />);
    const scripts = container.querySelectorAll('script[type="application/ld+json"]');
    expect(scripts).toHaveLength(1);
    expect(JSON.parse(scripts[0].textContent ?? "")).toEqual({ "@type": "Organization", name: "Dawarly" });
  });
});
