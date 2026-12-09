import { z } from "zod";

const envSchema = z.object({
    DATABASE_URL: z.url({ protocol: /^postgres(?:ql)?$/ }),
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    SEED_ADMIN_EMAIL: z.email(),
    SEED_ADMIN_NAME: z.string(),
    SEED_ADMIN_PASSWORD: z.string()
}).readonly();

let cachedEnv: z.infer<typeof envSchema> | undefined;

export function getEnv()
{
    return (cachedEnv ??= envSchema.parse(process.env));
}
