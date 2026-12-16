import "server-only";
import { getMyOrganizations } from "@/lib/auth/server";

/**
 * Which of this person's shops a resource belongs to. Notification links to a
 * shop's order or dispute carry no shop id (B16); each shop is asked in turn,
 * and the API only answers for its own rows. Null when none has it.
 */
export async function findShopOf(has: (orgId: string) => Promise<unknown>): Promise<string | null> {
  for (const shop of await getMyOrganizations()) {
    try {
      if (await has(shop.id)) return shop.id;
    } catch {
      // Not readable in this shop (no permission or not found): try the next.
    }
  }
  return null;
}
