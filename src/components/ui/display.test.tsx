import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ar } from "@/lib/i18n/messages/ar";
import { en } from "@/lib/i18n/messages/en";
import { Alert } from "./Alert";
import { ConditionBadge } from "./ConditionBadge";
import { EmptyState } from "./EmptyState";
import { Money } from "./Money";

describe("ConditionBadge", () => {
  it.each([
    ["new", ar.condition.new],
    ["used", ar.condition.used],
    ["refurbished", en.condition.refurbished],
  ] as const)("labels %s with words, not colour alone", (condition, text) => {
    render(<ConditionBadge condition={condition} label={text} />);
    expect(screen.getByText(text)).toBeInTheDocument();
  });
});

describe("Money", () => {
  it("keeps amounts left-to-right inside Arabic text", () => {
    render(<Money piastres={45000} locale="ar" />);
    const amount = screen.getByText(/450/);
    expect(amount.tagName).toBe("BDI");
    expect(amount).toHaveAttribute("dir", "ltr");
  });
});

describe("Alert", () => {
  it("interrupts screen readers only for danger", () => {
    const { rerender } = render(<Alert title="Saved" />);
    expect(screen.getByRole("status")).toHaveTextContent("Saved");
    rerender(<Alert tone="danger" title="Failed" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Failed");
  });
});

describe("EmptyState", () => {
  it("shows the title, description and action", () => {
    render(<EmptyState title="No results" description="Try another name" action={<button>Request</button>} />);
    expect(screen.getByText("No results")).toBeInTheDocument();
    expect(screen.getByText("Try another name")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Request" })).toBeInTheDocument();
  });
});
