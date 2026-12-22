# letterboxd-worker

Tiny proxy that turns your Letterboxd RSS feed into JSON with CORS enabled,
so the site can show recent film entries in the browser.

## Deploy

```sh
cd letterboxd-worker
npm install
npx wrangler deploy
```

This deploys to `https://letterboxd.<your-subdomain>.workers.dev`. If the
worker name is taken, change `name` in `wrangler.jsonc` and update
`LETTERBOXD_URL` in `static/letterboxd.js` to match.

The Letterboxd username lives in `vars.LETTERBOXD_USER` in `wrangler.jsonc`.

## Develop

```sh
npm run dev
npm test
```
