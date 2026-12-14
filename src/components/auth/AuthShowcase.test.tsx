import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AuthShowcase } from "./AuthShowcase";

describe("AuthShowcase", () => {
  it("is decorative and leaves the gradient in place when WebGL is not available", async () => {
    const { container, unmount } = render(<AuthShowcase className="absolute inset-0" />);
    const host = container.firstElementChild!;
    expect(host).toHaveAttribute("aria-hidden", "true");
    expect(host).toHaveClass("absolute");
    // jsdom has no WebGL: Three.js loads, the renderer fails, nothing is added and nothing throws.
    await vi.waitFor(async () => {
      await import("three");
    });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(host.querySelector("canvas")).toBeNull();
    unmount();
  });
});
