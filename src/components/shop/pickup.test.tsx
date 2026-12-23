import { fireEvent, render as rtlRender, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { ToastProvider } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api/errors";
import { en } from "@/lib/i18n/messages/en";
import type { ShopSubOrder } from "@/lib/shop/orders";
import { SubOrderActions } from "./SubOrderActions";

const render = (ui: ReactElement) =>
  rtlRender(
    <LocaleProvider locale="en">
      <ToastProvider dismissLabel="Dismiss">{ui}</ToastProvider>
    </LocaleProvider>,
  );

const router = { push: vi.fn(), refresh: vi.fn() };
vi.mock("next/navigation", () => ({ useParams: () => ({ locale: "en" }), useRouter: () => router }));
const api = vi.hoisted(() => ({ confirmSubOrder: vi.fn(), markReady: vi.fn(), collectSubOrder: vi.fn(), closeSubOrder: vi.fn(), receiveReturn: vi.fn() }));
vi.mock("@/lib/shop/orders", async (original) => ({ ...(await original<typeof import("@/lib/shop/orders")>()), ...api }));

const sub = (status: ShopSubOrder["status"]): ShopSubOrder => ({
  id: "s1",
  orderId: "o1",
  branch: { id: "b1", area: "Smouha" },
  status,
  fulfilment: "pickup",
  customer: { name: "Hassan", phone: "+201012345678" },
  totals: { itemsPiastres: 85000, commissionPiastres: 0 },
  closed: null,
  lines: [],
  createdAt: "2026-12-23T10:00:00Z",
  confirmedAt: null,
  readyAt: null,
  collectedAt: null,
});

beforeEach(() => vi.clearAllMocks());

describe("SubOrderActions, pickup (B22)", () => {
  it("a new pickup order is confirmed for preparing", async () => {
    api.confirmSubOrder.mockResolvedValue(sub("confirmed"));
    render(<SubOrderActions t={en} orgId="org" subOrder={sub("pending_shop")} />);
    expect(screen.getByText(en.shopOrders.confirmHintPickup)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: en.shopOrders.confirmPickup }));
    expect(api.confirmSubOrder).toHaveBeenCalledWith("org", "s1");
    expect(router.refresh).toHaveBeenCalled();
  });

  it("a confirmed pickup order can be marked ready", async () => {
    api.markReady.mockResolvedValue(sub("ready_for_pickup"));
    render(<SubOrderActions t={en} orgId="org" subOrder={sub("confirmed")} />);
    await userEvent.click(screen.getByRole("button", { name: en.shopOrders.markReady }));
    expect(api.markReady).toHaveBeenCalledWith("org", "s1");
  });

  it("hands over only with a 6-digit code, and says how many tries are left after a wrong one", async () => {
    api.collectSubOrder.mockRejectedValueOnce(new ApiError(422, "HANDOVER_CODE_INVALID", "r", [{ path: "code", issue: "wrong code", attemptsLeft: 3 }]));
    api.collectSubOrder.mockResolvedValueOnce(sub("collected"));
    render(<SubOrderActions t={en} orgId="org" subOrder={sub("ready_for_pickup")} />);
    const form = screen.getByRole("form", { name: en.shopOrders.handOverTitle });
    const input = screen.getByLabelText(new RegExp(en.shopOrders.codeLabel.replace(/[()]/g, "\\$&")));

    await userEvent.type(input, "123");
    fireEvent.submit(form);
    expect(await screen.findByText(en.shopOrders.codeFormat)).toBeInTheDocument();
    expect(api.collectSubOrder).not.toHaveBeenCalled();

    await userEvent.clear(input);
    await userEvent.type(input, "111 111");
    fireEvent.submit(form);
    expect(await screen.findByText("Wrong code. 3 tries left.")).toBeInTheDocument();
    expect(api.collectSubOrder).toHaveBeenCalledWith("org", "s1", "111111");

    await userEvent.clear(input);
    await userEvent.type(input, "482913");
    fireEvent.submit(form);
    await waitFor(() => expect(api.collectSubOrder).toHaveBeenLastCalledWith("org", "s1", "482913"));
    expect(await screen.findByText(en.shopOrders.collectedDone)).toBeInTheDocument();
  });

  it("cancelling a ready order offers 'the buyer did not come' first", async () => {
    api.closeSubOrder.mockResolvedValue(sub("cancelled"));
    render(<SubOrderActions t={en} orgId="org" subOrder={sub("ready_for_pickup")} />);
    await userEvent.click(screen.getByRole("button", { name: en.shopOrders.cancel }));
    expect(screen.getByLabelText(en.shopOrders.reasons.not_collected)).toBeChecked();
    fireEvent.submit(screen.getByRole("form", { name: en.shopOrders.cancelTitle }));
    await waitFor(() => expect(api.closeSubOrder).toHaveBeenCalledWith("org", "s1", "cancel", "not_collected", null));
  });
});
