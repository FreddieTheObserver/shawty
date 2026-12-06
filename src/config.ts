export type NodeEnv = "development" | "production" | "test";

export interface Config {
  port: number;
  baseUrl: string;
  redisUrl: string;
  databaseUrl: string;
  nodeEnv: NodeEnv;
  // Number of reverse proxies in front of the app, as Express expects it.
  // Wrong values let clients spoof their IP and bypass per-IP rate limits.
  trustProxy: number;
}

export class ConfigError extends Error {
  constructor(readonly problems: string[]) {
    super(`Invalid configuration:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
    this.name = "ConfigError";
  }
}

type Env = Record<string, string | undefined>;

const NODE_ENVS: readonly NodeEnv[] = ["development", "production", "test"];

export function loadConfig(env: Env = process.env): Config {
  const problems: string[] = [];

  const required = (name: string): string => {
    const value = env[name]?.trim();
    if (!value) {
      problems.push(`${name} is required`);
      return "";
    }
    return value;
  };

  const integer = (name: string, fallback: number, min: number, max: number): number => {
    const raw = env[name]?.trim();
    if (!raw) return fallback;
    const value = Number(raw);
    if (!Number.isInteger(value) || value < min || value > max) {
      problems.push(`${name} must be an integer between ${min} and ${max}`);
      return fallback;
    }
    return value;
  };

  const port = integer("PORT", 3000, 1, 65535);
  const trustProxy = integer("TRUST_PROXY", 0, 0, 10);

  const rawNodeEnv = env["NODE_ENV"]?.trim() || "development";
  let nodeEnv: NodeEnv = "development";
  if (NODE_ENVS.includes(rawNodeEnv as NodeEnv)) {
    nodeEnv = rawNodeEnv as NodeEnv;
  } else {
    problems.push(`NODE_ENV must be one of: ${NODE_ENVS.join(", ")}`);
  }

  let baseUrl = required("BASE_URL");
  if (baseUrl) {
    try {
      const parsed = new URL(baseUrl);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        problems.push("BASE_URL must use http or https");
      }
      baseUrl = baseUrl.replace(/\/+$/, "");
    } catch {
      problems.push("BASE_URL must be a valid URL");
    }
  }

  const redisUrl = required("REDIS_URL");
  const databaseUrl = required("DATABASE_URL");

  if (problems.length > 0) throw new ConfigError(problems);

  return { port, baseUrl, redisUrl, databaseUrl, nodeEnv, trustProxy };
}
