import { z } from "zod";

/**
 * `user` from the API (Backend spec B02). Staff accounts a shop created
 * (B18, for the Dawarly ERP) have a username and no phone: `phone` then holds
 * the username so every place that shows who is signed in still has a label.
 */
export const UserSchema = z
  .object({
    id: z.string(),
    phone: z.string().nullable(),
    username: z.string().nullable().optional(),
    displayName: z.string().nullable(),
    locale: z.string(),
    mustChangePassword: z.boolean().optional(),
    createdAt: z.string(),
  })
  .transform((user) => ({ ...user, phone: user.phone ?? user.username ?? "", username: user.username ?? null }));
export type User = z.infer<typeof UserSchema>;

export const OtpRequestResponseSchema = z.object({
  expiresInSeconds: z.number().int().positive(),
  resendAfterSeconds: z.number().int().nonnegative(),
});
export type OtpRequestResponse = z.infer<typeof OtpRequestResponseSchema>;

export const SignInResponseSchema = z.object({ user: UserSchema, isNewUser: z.boolean() });
/** What a sign-in answers: signed in, or (platform admins) the second step is due; no session exists yet then. */
export const SignInAnswerSchema = z.union([SignInResponseSchema, z.object({ twoFactor: z.object({ setup: z.boolean() }) })]);
export type SignInAnswer = z.infer<typeof SignInAnswerSchema>;
export const UserResponseSchema = z.object({ user: UserSchema });

/** `custom`: one of the shop's own roles (B18); its name is in `roleName`. */
export const MEMBER_ROLES = ["owner", "manager", "staff", "custom"] as const;
export const VERIFICATION_STATUSES = ["pending", "verified", "rejected", "suspended"] as const;

/** `GET /v1/me/organizations` (Backend spec B03). */
export const MyOrganizationSchema = z.object({
  id: z.string(),
  type: z.string(),
  name: z.string(),
  phone: z.string().nullable(),
  verificationStatus: z.enum(VERIFICATION_STATUSES),
  createdAt: z.string(),
  role: z.enum(MEMBER_ROLES),
  roleName: z.string().nullable().optional(),
  permissions: z.array(z.string()),
});
export type MyOrganization = z.infer<typeof MyOrganizationSchema>;
export const MyOrganizationsResponseSchema = z.object({ items: z.array(MyOrganizationSchema) });
