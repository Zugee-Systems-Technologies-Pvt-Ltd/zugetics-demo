# Zugetics demo

Interactive demo of **Zugetics: Transport Management Software by ZUGEE**, served at
https://zugetics.getzugee.com (Netlify, deployed from this repository's `main` branch).

- `publish/zugetics.html` is the whole demo: one HTML file with sample data. Edit this file.
- `publish/_redirects` serves it at `/`; `publish/_headers` keeps the demo out of search engines.
- `netlify.toml` tells Netlify to publish only the `publish/` folder.

## Rules for the sample data

- The company in the demo, **Sri Murugan Logistics**, is made up. Never put a real client's GSTIN,
  bank account, phone number, email or address in this repository.
- Features that are only simulated (GPS, WhatsApp sending, FASTag, Tally export, customer portal)
  stay marked **Planned**.

The "WhatsApp us" button goes to ZUGEE's business number.

## Visit counter

- The demo sends anonymous events to `/api/hit` (`netlify/functions/hit.mjs`): visits, screens opened,
  tour started / finished and WhatsApp clicks. Stored in Netlify Blobs; no cookies, IPs or names.
- `/stats.html` is the private stats page. It asks for the `STATS_KEY` password, a secret environment
  variable set in Netlify for Production only. Never put the password in this repository.
- Logic and tests: `netlify/lib/stats-core.mjs`, `tests/stats-core.test.mjs` (`npm test`).
- Share links with a source tag to see where visitors come from, for example
  `https://zugetics.getzugee.com/?utm_source=whatsapp` or `?utm_source=linkedin`.
