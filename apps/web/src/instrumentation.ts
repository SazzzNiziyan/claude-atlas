/**
 * Runs once when the Next.js server starts (not during `next build`).
 * In production, refuse to start with missing or placeholder configuration.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  if (process.env.SKIP_ENV_CHECK === "1") return; // escape hatch for local production smoke tests

  const { checkProductionEnv } = await import("@/lib/env-check");
  const problems = checkProductionEnv();
  if (problems.length > 0) {
    const detail = problems.map((p) => `  - ${p.variable} ${p.problem}`).join("\n");
    // Values are never printed, only variable names. Exit (rather than throw) so the
    // process stops instead of serving HTTP 500s; Render then marks the deploy failed.
    console.error(`[startup] Refusing to start: invalid production configuration\n${detail}`);
    process.exit(1);
  }
}
