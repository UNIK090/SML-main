# jewellery-billing-system-design

This is a [Next.js](https://nextjs.org) project bootstrapped with [v0](https://v0.app).

## Built with v0

This repository is linked to a [v0](https://v0.app) project. You can continue developing by visiting the link below -- start new chats to make changes, and v0 will push commits directly to this repo. Every merge to `main` will automatically deploy.

[Continue working on v0 →](https://v0.app/chat/projects/prj_Q71Cz1zw9i5RlIYlPAcZuzGsqJZQ)

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

## Google admin sign-in

Google sign-in uses Firebase Authentication and only grants an app admin session
to the verified Google account matching `ADMIN_EMAIL`.

1. In Firebase Console, enable **Authentication → Sign-in method → Google**.
2. Add `localhost` and the production host `sml-main.vercel.app` under **Authentication → Settings → Authorized domains**.
3. Add the Firebase web app values to `.env.local` for local development and to Vercel's Production environment:
   `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`,
   `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, and `NEXT_PUBLIC_FIREBASE_APP_ID`.
4. Keep `ADMIN_EMAIL` and `SESSION_SECRET` configured on the server. The Google account must be verified and match `ADMIN_EMAIL` (case-insensitive).

## Google Maps preview

The storefront footer previews the store location using Google Maps. Set the
store address or Maps link in Admin → Profile; no Maps API key is required.

## Learn More

To learn more, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.
- [v0 Documentation](https://v0.app/docs) - learn about v0 and how to use it.
# SML
# SML
