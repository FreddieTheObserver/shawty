import { describe, expect, it } from "vitest";
import { ConfigError, loadConfig } from "./config.js";

const valid = {
  BASE_URL: "http://localhost:3000",
  REDIS_URL: "redis://localhost:6379",
  DATABASE_URL: "postgres://localhost:5432/shawty",
};

describe("loadConfig", () => {
  it("applies defaults for optional values", () => {
    expect(loadConfig(valid)).toEqual({
      port: 3000,
      baseUrl: "http://localhost:3000",
      redisUrl: "redis://localhost:6379",
      databaseUrl: "postgres://localhost:5432/shawty",
      nodeEnv: "development",
      trustProxy: 0,
    });
  });

  it("strips trailing slashes from BASE_URL", () => {
    expect(loadConfig({ ...valid, BASE_URL: "https://sho.rt//" }).baseUrl).toBe("https://sho.rt");
  });

  it("reads explicit values", () => {
    const config = loadConfig({ ...valid, PORT: "8080", NODE_ENV: "production", TRUST_PROXY: "1" });
    expect(config).toMatchObject({ port: 8080, nodeEnv: "production", trustProxy: 1 });
  });

  it("reports every problem at once", () => {
    try {
      loadConfig({ PORT: "abc", NODE_ENV: "staging" });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ConfigError);
      const { problems } = error as ConfigError;
      expect(problems).toHaveLength(5);
    }
  });

  it("rejects non-http BASE_URL", () => {
    expect(() => loadConfig({ ...valid, BASE_URL: "ftp://sho.rt" })).toThrow(/http or https/);
  });

  it("rejects an invalid BASE_URL", () => {
    expect(() => loadConfig({ ...valid, BASE_URL: "not a url" })).toThrow(/valid URL/);
  });

  it("rejects out-of-range ports", () => {
    expect(() => loadConfig({ ...valid, PORT: "70000" })).toThrow(/PORT/);
  });
});
