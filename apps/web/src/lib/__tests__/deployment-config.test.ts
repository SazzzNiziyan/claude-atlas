import { describe, expect, it } from "vitest";
import {
  cleanConnectionUrl,
  connectionOptions,
  preparedStatements,
  usesTransactionPooler,
} from "@/db/connection-options";
import { checkProductionEnv } from "@/lib/env-check";

describe("provider-agnostic database connection options", () => {
  it.each([
    ["postgresql://u:p@aws-0-eu.pooler.supabase.com:6543/postgres", true], // Supabase transaction pooler
    ["postgresql://u:p@ep-x-pooler.eu-central-1.aws.neon.tech/db?sslmode=require", true], // Neon pooled
    ["postgresql://u:p@host:5432/db?pgbouncer=true", true],
    ["postgresql://u:p@db.abc.supabase.co:5432/postgres", false], // direct
    ["postgresql://u:p@ep-x.eu-central-1.aws.neon.tech/db?sslmode=require", false], // Neon direct
    ["postgresql://u:p@dpg-abc-a.oregon-postgres.render.com/db", false], // Render
  ])("detects transaction poolers: %s", (url, pooled) => {
    expect(usesTransactionPooler(url)).toBe(pooled);
    expect(preparedStatements(url)).toBe(!pooled);
  });

  it("lets DB_PREPARE override detection and strips the pgbouncer flag", () => {
    process.env.DB_PREPARE = "false";
    expect(preparedStatements("postgresql://u:p@h:5432/d")).toBe(false);
    delete process.env.DB_PREPARE;
    expect(cleanConnectionUrl("postgresql://u:p@h:5432/d?pgbouncer=true&sslmode=require")).toBe(
      "postgresql://u:p@h:5432/d?sslmode=require",
    );
  });

  it("uses small, bounded pools by default and clamps env overrides", () => {
    expect(connectionOptions("postgresql://h/d").max).toBe(5);
    process.env.DB_POOL_MAX = "9999";
    expect(connectionOptions("postgresql://h/d").max).toBe(50);
    delete process.env.DB_POOL_MAX;
  });
});

describe("production startup configuration check", () => {
  const good = {
    DATABASE_URL: "postgresql://atlas:Sx9-real-password@db.example.com:5432/atlas?sslmode=require",
    AUTH_SECRET: "k".repeat(16) + "Zq81mP0vNw3rT6yB",
  } as unknown as NodeJS.ProcessEnv;

  it("accepts a complete configuration", () => {
    expect(checkProductionEnv(good)).toEqual([]);
  });

  it("rejects missing, placeholder or weak values without echoing them", () => {
    const problems = checkProductionEnv({
      DATABASE_URL: "postgresql://claude_atlas:change_me_in_production@localhost:5432/claude_atlas",
      AUTH_SECRET: "replace_with_32_byte_random_base64_secret",
      INTERNAL_SERVICE_TOKEN: "replace_with_internal_hmac_or_bearer_token",
    } as unknown as NodeJS.ProcessEnv);
    expect(problems.map((p) => p.variable).sort()).toEqual(["AUTH_SECRET", "DATABASE_URL", "INTERNAL_SERVICE_TOKEN"]);
    expect(JSON.stringify(problems)).not.toContain("change_me_in_production");
    expect(checkProductionEnv({} as unknown as NodeJS.ProcessEnv).map((p) => p.variable)).toEqual(["DATABASE_URL", "AUTH_SECRET"]);
    expect(checkProductionEnv({ ...good, DATABASE_URL: "mysql://x" }).map((p) => p.variable)).toEqual(["DATABASE_URL"]);
  });
});
