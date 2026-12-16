import { z } from "zod";
import { apiRequest } from "@/lib/api/client";
import { withSessionRefresh } from "@/lib/auth/api";
import { MEMBER_ROLES } from "@/lib/auth/schemas";

/** Contract with Backend B3 (members of a shop). */
export const MemberSchema = z.object({
  id: z.string(),
  userId: z.string(),
  role: z.enum(MEMBER_ROLES),
  roleName: z.string().nullable().optional(),
  // Staff accounts (B18) have a username instead of a phone; shown in its place.
  phone: z.string().nullable().transform((v) => v ?? ""),
  username: z.string().nullable().optional(),
  displayName: z.string().nullable(),
  createdAt: z.string(),
});
export type Member = z.infer<typeof MemberSchema>;
export type MemberRole = Member["role"];
export const MemberListSchema = z.object({ items: z.array(MemberSchema) });
const MemberResponseSchema = z.object({ member: MemberSchema });

const membersPath = (orgId: string) => `/orgs/${encodeURIComponent(orgId)}/members`;

// Browser calls; the API needs members.manage (owners) and keeps at least one owner (LAST_OWNER).

export async function addMember(orgId: string, phone: string, role: MemberRole): Promise<Member> {
  return (await withSessionRefresh(() => apiRequest({ method: "POST", path: membersPath(orgId), body: { phone, role }, schema: MemberResponseSchema }))).member;
}

export async function changeMemberRole(orgId: string, memberId: string, role: MemberRole): Promise<Member> {
  return (
    await withSessionRefresh(() =>
      apiRequest({ method: "PATCH", path: `${membersPath(orgId)}/${encodeURIComponent(memberId)}`, body: { role }, schema: MemberResponseSchema }),
    )
  ).member;
}

export async function removeMember(orgId: string, memberId: string): Promise<void> {
  await withSessionRefresh(() => apiRequest({ method: "DELETE", path: `${membersPath(orgId)}/${encodeURIComponent(memberId)}`, schema: z.undefined() }));
}
