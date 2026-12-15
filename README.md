# Pixel-Perfect Screenshot

Implement exactly the screenshot and nothing else

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/2fbecba4-f9ea-45a8-bf95-33244a5fdb7d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Registration status emails

Registration status changes are saved even when email delivery is unavailable. To send
status notifications, configure both `RESEND_API_KEY` and `REGISTRATION_FROM_EMAIL`.

- Create an API key in Resend and verify the sender domain used by the app.
- For local development, copy `.dev.vars.example` to `.dev.vars` and replace both
  placeholder values with the Resend API key and a sender on the verified domain.
- For production, add both variables in the Vercel project's **Settings → Environment
  Variables** for the Production environment, then redeploy. Add them to Preview too
  if you want email delivery from preview deployments.

Use a sender value such as `IT JATRAA <registrations@your-verified-domain.com>`.
Never commit the real API key or `.dev.vars`.
