import { getCurrentUser } from "@/lib/auth/server";
import type { Messages } from "@/lib/i18n/messages/ar";
import { BottomNav } from "./BottomNav";
import { cartCount } from "./PublicHeader";

/** The landing page's phone tab bar (app pages have the sidebar drawer instead). */
export async function SessionBottomNav({ t }: { t: Messages }) {
  const user = await getCurrentUser();
  return <BottomNav t={t.shell} signedIn={Boolean(user)} cart={user ? await cartCount() : 0} />;
}
