/**
 * Production configuration checks, run once at server start (src/instrumentation.ts).
 * A misconfigured deploy fails to start (and Render marks the deploy failed) instead
 * of serving requests with missing or placeholder secrets.
 */
const PLACEHOLDER_PATTERNS = [/replace_with/i, /change_me/i, /changeme/i, /your[_-]?(token|secret|key)/i, /^x+$/i];

function isPlaceholder(value: string): boolean {
  return PLACEHOLDER_PATTERNS.some((p) => p.test(value));
}

export interface EnvProblem {
  variable: string;
  problem: string;
}

export function checkProductionEnv(env: NodeJS.ProcessEnv = process.env): EnvProblem[] {
  const problems: EnvProblem[] = [];
  const db = env.DATABASE_URL?.trim() ?? "";
  if (!db) {
    problems.push({ variable: "DATABASE_URL", problem: "is not set" });
  } else if (!/^postgres(ql)?:\/\//.test(db)) {
    problems.push({ variable: "DATABASE_URL", problem: "must be a postgres:// or postgresql:// URL" });
  } else if (isPlaceholder(db)) {
    problems.push({ variable: "DATABASE_URL", problem: "contains a placeholder password" });
  }

  const secret = env.AUTH_SECRET?.trim() ?? "";
  if (secret.length < 32) {
    problems.push({ variable: "AUTH_SECRET", problem: "must be at least 32 characters (openssl rand -base64 32)" });
  } else if (isPlaceholder(secret)) {
    problems.push({ variable: "AUTH_SECRET", problem: "is a placeholder value" });
  }

  const token = env.INTERNAL_SERVICE_TOKEN?.trim();
  if (token && (token.length < 16 || isPlaceholder(token))) {
    problems.push({
      variable: "INTERNAL_SERVICE_TOKEN",
      problem: "is set but too short or a placeholder (unset it if GenAI is not deployed)",
    });
  }
  return problems;
}
