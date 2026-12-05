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
