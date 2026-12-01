# Bill Splitter

A simple Next.js app for splitting a bill, tax and tip between people. No login, no backend — everything runs in your browser. Includes light and dark themes (follows your system setting; the toggle remembers your choice).

## Run it locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Features

- **Split evenly** — enter the subtotal, tax and tip; everyone pays the same.
- **Split by item** — add items and tick who shared each one. Tax and tip are shared in proportion to what each person ordered.
- Tip presets (0/15/18/20/25%) or a custom percent, calculated before or after tax.
- Amounts are computed in cents, so the per-person shares always add up to the exact total.
