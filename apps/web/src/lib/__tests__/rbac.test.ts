import { describe, expect, it } from "vitest";
import { hasAnyRole, hasPermission } from "../rbac";
import { slugify } from "../utils";

describe("RBAC & Utilities", () => {
  it("enforces granular permissions and role checks", () => {
    expect(hasPermission(["tool:submit", "discovery:approve"], "discovery:approve")).toBe(true);
    expect(hasPermission(["tool:submit"], "discovery:approve")).toBe(false);
    expect(hasPermission(undefined, "tool:submit")).toBe(false);

    expect(hasAnyRole(["member", "moderator"], ["admin", "moderator"])).toBe(true);
    expect(hasAnyRole(["member"], ["admin", "moderator"])).toBe(false);
  });

  it("slugifies titles deterministically", () => {
    expect(slugify("PostgreSQL Read-Only MCP Server!")).toBe("postgresql-read-only-mcp-server");
  });
});
