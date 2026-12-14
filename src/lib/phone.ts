/**
 * Egyptian mobile numbers, same rules as the API (Backend
 * src/modules/auth/utils/phone.util.ts): 01 + 0/1/2/5 + 8 digits, stored as
 * E.164 (+201XXXXXXXXX). Arabic-Indic digits, spaces and dashes are accepted.
 */
const EGYPT_MOBILE_E164 = /^\+201[0125]\d{8}$/;

export function toAsciiDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

export function normalizeEgyptianMobile(input: string): string | null {
  if (input.length > 32) return null;
  const compact = toAsciiDigits(input).replace(/[\s\-().‎‏]/g, "");
  if (!/^\+?\d+$/.test(compact)) return null;

  let national: string;
  if (compact.startsWith("+20")) national = compact.slice(3);
  else if (compact.startsWith("0020")) national = compact.slice(4);
  else if (compact.startsWith("20") && compact.length === 12) national = compact.slice(2);
  else if (compact.startsWith("0")) national = compact.slice(1);
  else if (compact.startsWith("+")) return null;
  else national = compact;

  const e164 = `+20${national}`;
  return EGYPT_MOBILE_E164.test(e164) ? e164 : null;
}
