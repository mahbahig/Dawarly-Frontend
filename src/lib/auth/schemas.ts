import { z } from "zod";

/** `user` from the API (Backend spec B02). */
export const UserSchema = z.object({
  id: z.string(),
  phone: z.string(),
  displayName: z.string().nullable(),
  locale: z.string(),
  createdAt: z.string(),
});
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

export const MEMBER_ROLES = ["owner", "manager", "staff"] as const;
export const VERIFICATION_STATUSES = ["pending", "verified", "rejected", "suspended"] as const;

/** `GET /v1/me/organizations` (Backend spec B03). */
export const MyOrganizationSchema = z.object({
  id: z.string(),
  type: z.string(),
  name: z.string(),
  phone: z.string(),
  verificationStatus: z.enum(VERIFICATION_STATUSES),
  createdAt: z.string(),
  role: z.enum(MEMBER_ROLES),
  permissions: z.array(z.string()),
});
export type MyOrganization = z.infer<typeof MyOrganizationSchema>;
export const MyOrganizationsResponseSchema = z.object({ items: z.array(MyOrganizationSchema) });
