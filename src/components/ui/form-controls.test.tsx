import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Checkbox } from "./Checkbox";
import { RadioGroup } from "./RadioGroup";
import { Select } from "./Select";

describe("Select", () => {
  it("is labelled, has a placeholder and links its error", () => {
    render(
      <Select
        label="Area"
        placeholder="Choose"
        options={[{ value: "Smouha", label: "سموحة" }]}
        error="Choose your area."
      />,
    );
    const select = screen.getByRole("combobox", { name: "Area" });
    expect(select).toHaveAttribute("aria-invalid", "true");
    expect(select).toHaveAccessibleDescription("Choose your area.");
    expect(screen.getByRole("option", { name: "Choose" })).toHaveValue("");
  });
});

describe("Checkbox", () => {
  it("toggles by clicking its label text", async () => {
    render(<Checkbox label="I agree" name="consent" />);
    await userEvent.click(screen.getByText("I agree"));
    expect(screen.getByRole("checkbox", { name: "I agree" })).toBeChecked();
  });

  it("describes its error", () => {
    render(<Checkbox label="I agree" error="Please agree." />);
    expect(screen.getByRole("checkbox")).toHaveAccessibleDescription("Please agree.");
  });
});

describe("RadioGroup", () => {
  it("groups options under a legend and picks one at a time", async () => {
    render(
      <RadioGroup
        legend="Vehicle"
        name="vehicleType"
        options={[
          { value: "motorcycle", label: "Motorcycle" },
          { value: "car", label: "Car" },
        ]}
      />,
    );
    expect(screen.getByRole("group", { name: "Vehicle" })).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText("Car"));
    await userEvent.click(screen.getByLabelText("Motorcycle"));
    expect(screen.getByLabelText("Motorcycle")).toBeChecked();
    expect(screen.getByLabelText("Car")).not.toBeChecked();
  });
});
