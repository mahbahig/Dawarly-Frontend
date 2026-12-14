import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "./Button";

describe("Button", () => {
  it("is a non-submitting button by default", () => {
    render(<Button>Add to cart</Button>);
    expect(screen.getByRole("button", { name: "Add to cart" })).toHaveAttribute("type", "button");
  });

  it("calls onClick when pressed with the keyboard", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Add to cart</Button>);
    screen.getByRole("button").focus();
    await userEvent.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("is disabled, busy and announces its state while loading", async () => {
    const onClick = vi.fn();
    render(
      <Button loading loadingLabel="Loading" onClick={onClick}>
        Pay
      </Button>,
    );
    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("meets the minimum touch target in every size", () => {
    render(
      <>
        <Button size="sm">S</Button>
        <Button size="md">M</Button>
        <Button size="lg">L</Button>
      </>,
    );
    for (const button of screen.getAllByRole("button")) {
      expect(button.className).toMatch(/min-h-1[12]/);
    }
  });
});
