/** The sidebar's model, built from the session on the server and drawn on the client. */
export type NavIcon = "home" | "controlPlane" | "admins" | "tickets" | "support" | "search" | "garage" | "cart" | "orders" | "overview" | "shopOrders" | "disputes" | "adminShops" | "riders" | "deliveries" | "money" | "leads" | "audit" | "shopDisputes" | "offers" | "imports" | "exports" | "staff" | "shops" | "profile" | "security";

export interface NavShop {
  id: string;
  name: string;
  role: "owner" | "manager" | "staff" | "custom";
  permissions: string[];
  verificationStatus: "pending" | "verified" | "rejected" | "suspended";
}

/** Whether a nav link is the current page: exact, or any page under it. */
export function isActive(pathname: string, href: string, match: "exact" | "prefix"): boolean {
  return match === "exact" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

/** The shop the person is looking at: the one in the URL, else their first. */
export function activeShop(pathname: string, shops: NavShop[]): NavShop | null {
  return shops.find((shop) => isActive(pathname, `/shop/${shop.id}`, "prefix")) ?? shops[0] ?? null;
}

/** A platform admin's system role (GET /v1/admin/me), for showing links only. */
export type AdminRole = "admin" | "super_admin";
