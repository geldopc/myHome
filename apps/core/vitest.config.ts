import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    testTimeout: 60_000,
    hookTimeout: 120_000,
    // A single Postgres/NATS testcontainer pair is shared across the whole
    // suite (see tests/routers.integration.test.ts) — running files in
    // parallel workers would each try to spin up their own containers and
    // fight over env vars set at module-load time.
    fileParallelism: false,
    // Vitest's default "threads" pool runs tests in worker_threads, which
    // deadlocked indefinitely when combined with Testcontainers here (a
    // plain `tsx` run of the same setup code succeeded in seconds). "forks"
    // uses real child processes instead and is the pool Testcontainers'
    // own docs recommend for exactly this reason.
    pool: "forks",
  },
});
