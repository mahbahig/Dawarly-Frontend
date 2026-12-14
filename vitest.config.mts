import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";

// Unit and component tests (node_modules/next/dist/docs/app/guides/testing/vitest.md).
// Browser journeys live in e2e/ and run with Playwright.
export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}", "test/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/lib/**", "src/components/**"],
    },
  },
});
