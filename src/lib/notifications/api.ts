import { z } from "zod";
import { apiRequest } from "@/lib/api/client";
import { withSessionRefresh } from "@/lib/auth/api";

/** Contract with Backend B16: the signed-in user's feed, rendered by the API in the requested language. */
export const NotificationSchema = z.object({
  id: z.string(),
  template: z.string(),
  title: z.string(),
  body: z.string(),
  link: z.string().nullable(),
  createdAt: z.string(),
  readAt: z.string().nullable(),
});
export type Notification = z.infer<typeof NotificationSchema>;
export const NotificationFeedSchema = z.object({ items: z.array(NotificationSchema), nextCursor: z.string().nullable(), unreadCount: z.number().int() });
export type NotificationFeed = z.infer<typeof NotificationFeedSchema>;

export function getMyNotifications(locale: "ar" | "en", limit = 8): Promise<NotificationFeed> {
  return withSessionRefresh(() => apiRequest({ path: "/me/notifications", query: { limit, locale }, schema: NotificationFeedSchema }));
}

export async function markAllNotificationsRead(): Promise<void> {
  await withSessionRefresh(() => apiRequest({ method: "POST", path: "/me/notifications/read", schema: z.undefined() }));
}

export async function markNotificationRead(id: string): Promise<void> {
  await withSessionRefresh(() => apiRequest({ method: "POST", path: `/me/notifications/${encodeURIComponent(id)}/read`, schema: z.undefined() }));
}
