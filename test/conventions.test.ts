/**
 * Enforces ui-context.md and code-standards.md rules that a linter does not:
 * tokens only (no raw colours outside globals.css), logical properties only
 * (RTL), and no tokens in browser storage.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "..", "src");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(tsx?|css)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

/** Comments may mention "right-to-left" or a colour; only code counts. */
function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
}

const files = sourceFiles(SRC).map((path) => ({
  path: relative(SRC, path),
  text: stripComments(readFileSync(path, "utf8")),
}));

function offenders(pattern: RegExp, skip: (path: string) => boolean = () => false): string[] {
  return files.filter((f) => !skip(f.path) && pattern.test(f.text)).map((f) => f.path);
}

describe("conventions", () => {
  it("finds the source files", () => {
    expect(files.length).toBeGreaterThan(5);
  });

  it("has no raw colours outside globals.css (use tokens)", () => {
    // app/layout.tsx carries the browser theme colour, which cannot be a CSS variable.
    const raw = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/;
    expect(offenders(raw, (p) => p === "app/globals.css" || p === "app/[locale]/layout.tsx")).toEqual([]);
  });

  it("uses no physical direction utilities (use ms/me/ps/pe/start/end)", () => {
    const physical =
      /["'`\s](-?(ml|mr|pl|pr|left|right|border-l|border-r|rounded-l|rounded-r|rounded-tl|rounded-tr|rounded-bl|rounded-br|scroll-ml|scroll-mr)-[\w[\]./-]+|text-left|text-right|float-left|float-right)\b/;
    expect(offenders(physical, (p) => p.endsWith(".css"))).toEqual([]);
  });

  it("never touches localStorage or sessionStorage", () => {
    expect(offenders(/\b(localStorage|sessionStorage)\b/)).toEqual([]);
  });

  it("does not use dangerouslySetInnerHTML (except the escaping JSON-LD component)", () => {
    expect(offenders(/dangerouslySetInnerHTML/).filter((f) => f !== "components/seo/JsonLd.tsx")).toEqual([]);
  });
});
