import { z } from "zod";

const envSchema = z.object({
    DATABASE_URL: z.url({ protocol: /^postgres(?:ql)?$/ }),
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
}).readonly();

let cachedEnv: z.infer<typeof envSchema> | undefined;

export function getEnv()
{
    return (cachedEnv ??= envSchema.parse(process.env));
}
