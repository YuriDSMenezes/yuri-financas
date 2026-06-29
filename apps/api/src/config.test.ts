import { describe, expect, it } from "vitest";
import { loadConfig, parseOrigins } from "./config.js";

describe("loadConfig", () => {
  it("loads config from env with a default port", () => {
    const config = loadConfig({ SUPABASE_JWT_SECRET: "secret" });
    expect(config.supabaseJwtSecret).toBe("secret");
    expect(config.port).toBe(3000);
  });

  it("honours a provided PORT", () => {
    const config = loadConfig({ SUPABASE_JWT_SECRET: "secret", PORT: "8080" });
    expect(config.port).toBe(8080);
  });

  it("throws when SUPABASE_JWT_SECRET is missing", () => {
    expect(() => loadConfig({})).toThrow(/SUPABASE_JWT_SECRET is required/);
  });

  it("throws when SUPABASE_JWT_SECRET is empty", () => {
    expect(() => loadConfig({ SUPABASE_JWT_SECRET: "" })).toThrow(
      /SUPABASE_JWT_SECRET is required/,
    );
  });

  it("parses ALLOWED_ORIGINS into a trimmed list", () => {
    const config = loadConfig({
      SUPABASE_JWT_SECRET: "secret",
      ALLOWED_ORIGINS: "https://a.com, https://b.com ",
    });
    expect(config.allowedOrigins).toEqual(["https://a.com", "https://b.com"]);
  });

  it("defaults allowedOrigins to an empty list", () => {
    expect(loadConfig({ SUPABASE_JWT_SECRET: "secret" }).allowedOrigins).toEqual(
      [],
    );
  });
});

describe("parseOrigins", () => {
  it("returns an empty list for undefined or blank input", () => {
    expect(parseOrigins(undefined)).toEqual([]);
    expect(parseOrigins("  ,  ")).toEqual([]);
  });
});
