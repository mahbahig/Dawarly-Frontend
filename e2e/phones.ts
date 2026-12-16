import { test } from "@playwright/test";

/**
 * Mobile numbers that no two tests share, even across parallel workers: the
 * prefix, this worker's digit, a counter, then the role suffix the mock API
 * reads (1111 shop owner, 3333 rider, 9999 admin, 8888 super admin; 2222 for
 * a plain buyer). The counter is seeded from the clock so a reused mock
 * server from an earlier run is unlikely to know the number.
 */
let counter = 0;
const seed = Math.floor(Date.now() / 1000);

export function testPhone(suffix = "2222", prefix = "010"): string {
  const free = 11 - prefix.length - suffix.length - 1;
  if (free < 1) throw new Error("suffix too long");
  const worker = String(test.info().parallelIndex % 10);
  const n = String((seed + ++counter) % 10 ** free).padStart(free, "0");
  return `${prefix}${worker}${n}${suffix}`;
}

/** The API's form of a local number (+20…). */
export const intl = (local: string) => `+20${local.slice(1)}`;
