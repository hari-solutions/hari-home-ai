import { backendEnvSchema, type BackendEnv } from "@hari-home-ai/validation";

export function loadEnv(source: NodeJS.ProcessEnv = process.env): BackendEnv {
  const parsed = backendEnvSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid backend environment configuration: ${issues}`);
  }
  return parsed.data;
}

