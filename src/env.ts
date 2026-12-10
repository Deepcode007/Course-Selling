import { z } from "zod";

const envSchema = z.object({
    DATABASE_URL: z.url({ protocol: /^postgres(?:ql)?$/ }),
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
}).readonly();

const authEnvSchema = z.object({
    BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }).transform((url) => new URL(url).origin),
    STUDENT_AUTH_SECRET: z.string().min(32),
    CREATOR_AUTH_SECRET: z.string().min(32),
    ADMIN_AUTH_SECRET: z.string().min(32),
    GOOGLE_CLIENT_ID: z.string().trim().optional(),
    GOOGLE_CLIENT_SECRET: z.string().trim().optional(),
}).refine(
    ({ STUDENT_AUTH_SECRET, CREATOR_AUTH_SECRET, ADMIN_AUTH_SECRET }) =>
        new Set([STUDENT_AUTH_SECRET, CREATOR_AUTH_SECRET, ADMIN_AUTH_SECRET]).size === 3,
    "Each portal must have a distinct authentication secret",
).readonly();

let cachedEnv: z.infer<typeof envSchema> | undefined;
let cachedAuthEnv: z.infer<typeof authEnvSchema> | undefined;

export function getEnv()
{
    return (cachedEnv ??= envSchema.parse(process.env));
}

export function getAuthEnv()
{
    return (cachedAuthEnv ??= authEnvSchema.parse(process.env));
}

export type AuthEnv = ReturnType<typeof getAuthEnv>;
