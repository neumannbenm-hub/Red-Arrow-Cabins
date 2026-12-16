# Red Arrow Cabins: direct booking site

A one-page, conversion-focused site for Red Arrow Cabins (five cabins in Harbor Country, MI), booked live through OwnerRez via the Book N' Gather booking worker.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Landing page: full-screen hero with live search across all 5 cabins, cabin showcase, the stay, groups, book-direct pitch, location |
| `book.html` | Booking page: photo mosaic, sticky booking card with cabin picker, cabins, amenities, location, policies. `book.html#pine` (or `#acorn`, `#all`, ...) opens with that cabin selected |
| `styles.css` | All styling |
| `main.js` | Cabin data (`CABINS`), cabin picker that mounts the booking widget, photo viewer, mobile sticky bar |
| `assets/img/` | Photos from redarrowcabins.com, resized to WebP |
| `assets/bng-widget.js` | Local copy of the booking widget, **for preview only** (sample prices for the 5 cabins) |

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. With no `data-api` set, the widget shows a "Preview" or "Sample prices" badge.

## Go live with real OwnerRez availability

The booking card has a cabin picker. Choosing a cabin mounts the widget for that cabin (`property:<id>`), keeping the dates the guest already picked. "All 5 cabins" shows the whole-property request form instead.

1. **Put the real OwnerRez property IDs in `main.js`**: the `id` field of each entry in `CABINS` (they're `1000`–`1004` placeholders now). These are the numeric IDs, not the hashed widget IDs in the old site's embed code.
2. **Allow the domain** in the worker: add `https://redarrowcabins.com` and `https://www.redarrowcabins.com` to `ALLOWED_ORIGINS`.
3. **Point both pages at the worker:**
   - `book.html`: set `data-api="https://<your-worker>.workers.dev"` on `#widget-slot`
   - `index.html`: add the same `data-api` to the hero search widget, and define `"red-arrow": [the five ids]` in the worker's `COLLECTIONS`
   - in both pages, change `<script src="assets/bng-widget.js">` to `<script src="https://<your-worker>.workers.dev/widget.js">`
   - delete `assets/bng-widget.js`
4. Optional: set `THANK_YOU_URL` in the worker so guests land back on the site after checkout.

## Before launch

- [ ] **Reviews:** paste 3 real guest reviews into the `#reviews` section and remove its `hidden` attribute. Once you have a rating, add `data-rating` and `data-reviews` to the widget.
- [ ] **Cancellation wording:** the current Rental Info page mixes "1 week notice / one night charged" with "50% refund 15+ days out". The FAQ follows the 15-day version; confirm it matches OwnerRez.
- [ ] **Pet fee and max dogs:** the widget allows up to 2 pets (`data-max-pets`). Change that if needed.
- [ ] **Minimum stay:** set to 2 nights (`data-min-nights`). OwnerRez rules still apply.
- [ ] **Address:** add the street address and town to the JSON-LD `address` block in `<head>` for Google.
- [ ] Turn on Google Analytics / Site Kit (the current WordPress site uses it) and track clicks on **Search**, **Reserve** and **Request all 5 cabins** as conversions.

## Hosting

It's a static site, so any static host works: Cloudflare Pages (same account as the worker), Netlify, or upload to the existing WordPress host. If it stays on WordPress, the sections can be pasted into an Elementor HTML widget along with the CSS.
