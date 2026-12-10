This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

Copy `.env.example` to `.env` if you do not already have one. For an existing `.env`, add the auth variables from the example. Set `DATABASE_URL` to your PostgreSQL database and set `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` to the origin that serves the app. Each portal requires a distinct signing secret. Generate fresh secrets for deployment.

```bash
bun install
bun run db:migrate
bun run db:seed
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) to browse creator storefronts. Students register at `/signup`, sign in at `/login`, and access their library and wallet at `/student/learning`. Set both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` to offer Google sign-in.

Creators use `/creator/signup` and `/creator/login`. The creator dashboard at `/creator/dashboard` requires an active organisation membership. Creators without one are directed to `/creator/onboarding` to submit or review their application.

Use the `SEED_ADMIN_*` values to provision the initial admin account with `bun run db:seed`. Open `/admin/login` directly to sign in. Repeat runs preserve the admin’s existing password. When two-factor authentication is enabled for the account, sign-in prompts for an authenticator code.

Run `bun test` for the PostgreSQL integration tests. To use a separate migrated database, set `TEST_DATABASE_URL`.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
