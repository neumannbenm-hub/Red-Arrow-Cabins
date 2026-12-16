# Red Arrow Cabins: direct booking site

A one-page, conversion-focused site for Red Arrow Cabins (five cabins in Harbor Country, MI), booked live through OwnerRez via the Book N' Gather booking worker.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The page: hero with live search, cabins, hot tub/sauna, groups, dogs, area, FAQ |
| `styles.css` | All styling |
| `main.js` | Scroll-to-booking buttons, mobile sticky "Check dates" bar, results panel |
| `assets/img/` | Photos from redarrowcabins.com, resized to WebP |
| `assets/bng-widget.js` | Local copy of the booking widget, **for preview only** (sample prices for the 5 cabins) |

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. With no `data-api` set, the widget shows a "Preview" or "Sample prices" badge.

## Go live with real OwnerRez availability

1. **Find the five OwnerRez property IDs** (numeric, from the OwnerRez URL for each property, or from the worker's `/api/properties`).
2. **Add a collection to the worker.** In Cloudflare, set the `COLLECTIONS` variable to include:
   `{"red-arrow": [ID_ACORN, ID_PINE, ID_FIREFLY, ID_DRIFTWOOD, ID_HIDEOUT]}`
3. **Allow the domain.** Add `https://redarrowcabins.com` (and `https://www.redarrowcabins.com`) to the worker's `ALLOWED_ORIGINS`.
4. **Point the page at the worker** in `index.html`:
   - add `data-api="https://<your-worker>.workers.dev"` to the `<div data-bng-booking …>`
   - change `<script src="assets/bng-widget.js">` to `<script src="https://<your-worker>.workers.dev/widget.js">`
   - delete `assets/bng-widget.js`
5. Optional: set `THANK_YOU_URL` in the worker so guests land back on the site after checkout.

## Before launch

- [ ] **Reviews:** paste 3 real guest reviews into the `#reviews` section and remove its `hidden` attribute. Once you have a rating, add `data-rating` and `data-reviews` to the widget.
- [ ] **Cancellation wording:** the current Rental Info page mixes "1 week notice / one night charged" with "50% refund 15+ days out". The FAQ follows the 15-day version; confirm it matches OwnerRez.
- [ ] **Pet fee and max dogs:** the widget allows up to 2 pets (`data-max-pets`). Change that if needed.
- [ ] **Minimum stay:** set to 2 nights (`data-min-nights`). OwnerRez rules still apply.
- [ ] **Address:** add the street address and town to the JSON-LD `address` block in `<head>` for Google.
- [ ] Turn on Google Analytics / Site Kit (the current WordPress site uses it) and track clicks on **Search**, **Reserve** and **Request all 5 cabins** as conversions.

## Hosting

It's a static site, so any static host works: Cloudflare Pages (same account as the worker), Netlify, or upload to the existing WordPress host. If it stays on WordPress, the sections can be pasted into an Elementor HTML widget along with the CSS.
