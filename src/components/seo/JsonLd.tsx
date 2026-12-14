/**
 * Structured data for search engines
 * (node_modules/next/dist/docs/app/guides/json-ld.md). The only place
 * `dangerouslySetInnerHTML` is allowed (test/conventions.test.ts): the JSON is
 * escaped so no value can close the script tag or start HTML.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
