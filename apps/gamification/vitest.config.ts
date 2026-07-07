import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    testTimeout: 60_000,
    hookTimeout: 120_000,
    fileParallelism: false,
    // Threads pool deadlocks with Testcontainers here — same issue and fix
    // as apps/core/vitest.config.ts.
    pool: "forks",
  },
});
