import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Input } from "./Input";

describe("Input", () => {
  it("is labelled", () => {
    render(<Input label="رقم الموبايل" />);
    expect(screen.getByLabelText(/رقم الموبايل/)).toBeInTheDocument();
  });

  it("links the hint to the input", () => {
    render(<Input label="Mobile number" hint="Example: 01012345678" />);
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription("Example: 01012345678");
  });

  it("marks the input invalid and describes the error", () => {
    render(<Input label="Mobile number" hint="11 digits" error="Not valid" />);
    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("11 digits Not valid");
  });

  it("is not marked invalid without an error", () => {
    render(<Input label="Part name" />);
    expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-invalid");
  });

  it("marks required fields", () => {
    render(<Input label="Part name" required />);
    expect(screen.getByRole("textbox")).toBeRequired();
  });
});
