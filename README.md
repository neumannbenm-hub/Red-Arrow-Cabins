# Red Arrow Cabins: direct booking site

A conversion-focused site, built to be found and used by AI assistants and agents, for Red Arrow Cabins (five cabins in Harbor Country, MI), booked live through OwnerRez via the Book N' Gather booking worker.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Landing page: full-screen hero with live search across all 5 cabins, cabin showcase, the stay, groups, book-direct pitch, location |
| `book.html` | Booking page: photo mosaic, sticky booking card with cabin picker, cabins, amenities, location, policies. `book.html#pine` (or `#acorn`, `#all`, ...) opens with that cabin selected |
| `agents.html` | **Generated.** Page for AI assistants and agents: facts, cabins, policies, FAQ, booking API and rules for agents |
| `llms.txt`, `openapi.json`, `sitemap.xml`, `robots.txt` | **Generated.** Markdown summary for LLMs, OpenAPI spec of the booking API, sitemap, and robots rules that allow all AI crawlers |
| `tools/site_data.py` | Single source of truth for property facts, cabins and FAQ |
| `tools/build_seo.py` | Regenerates everything marked *Generated* plus the JSON-LD in each page's `<head>` |
| `worker/worker.js` | The Book N' Gather booking service (Cloudflare Worker) that connects the widget to OwnerRez. See SETUP.md |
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

**Start with [SETUP.md](SETUP.md)**: step-by-step setup of the booking service (`worker/worker.js`) on Cloudflare with your OwnerRez token. The steps below are the website side.

The booking card has a cabin picker. Choosing a cabin mounts the widget for that cabin (`property:<id>`), keeping the dates the guest already picked. "All 5 cabins" works the same way, with one price and one checkout, because it books a whole-property listing.

**Set up the whole-property listing in OwnerRez first.** An OwnerRez booking holds one property, so the whole property needs its own listing:
- Create a property such as "Red Arrow Cabins: All 5 Cabins" (sleeps 19) with its own rates, fees and minimum stay. The cabins' rates added together is a simple starting point, or offer a group discount.
- Link it to the five cabins with OwnerRez linked properties, so a booking on the whole property blocks every cabin and a booking on any cabin blocks the whole property.
- Use the 30-day multi-cabin cancellation terms on its rental agreement.
- Put its numeric id in `ALL.id` in `main.js` (now `1005`) and add it to the `red-arrow` collection, so the landing page search offers it to large groups.

1. **Put the real OwnerRez property IDs in `main.js`**: the `id` field of each entry in `CABINS` (they're `1000`–`1004` placeholders now) and `ALL.id` for the whole-property listing (`1005`). These are the numeric IDs, not the hashed widget IDs in the old site's embed code.
2. **Allow the domain** in the worker: add `https://redarrowcabins.com` and `https://www.redarrowcabins.com` to `ALLOWED_ORIGINS`.
3. **Point both pages at the worker:**
   - `book.html`: set `data-api="https://<your-worker>.workers.dev"` on `#widget-slot`
   - `index.html`: add the same `data-api` to the hero search widget, and define `"red-arrow": [the five cabin ids, plus the whole-property id]` in the worker's `COLLECTIONS`
   - in both pages, change `<script src="assets/bng-widget.js">` to `<script src="https://<your-worker>.workers.dev/widget.js">`
   - delete `assets/bng-widget.js`
4. Optional: set `THANK_YOU_URL` in the worker so guests land back on the site after checkout.

## AI and agent discoverability

Edit facts in `tools/site_data.py` (or the agent page layout in `tools/agents.template.html`), then run:

```bash
python3 tools/build_seo.py
```

That rewrites `agents.html`, `llms.txt`, `openapi.json`, `sitemap.xml`, `robots.txt` and the JSON-LD between the `JSONLD:START` / `JSONLD:END` markers in each page.

What it gives AI systems:
- Schema.org graph on every page: `LodgingBusiness`, one `Accommodation` per cabin, and Book N' Gather as the managing `Organization`. `agents.html` also has `FAQPage`.
- Cabin list, picker and facts are plain HTML, so crawlers that don't run JavaScript see them.
- `agents.html` and `llms.txt` give the facts in a form assistants quote well, plus deep links (`book.html#pine`) to send travelers to.
- `openapi.json` lets agents check live availability and prices and create a checkout link, which the traveler opens to pay. The agent page tells agents to book only with the traveler's explicit consent.

**For the API to work for agents**, add a custom domain `api.redarrowcabins.com` to the Book N' Gather worker in Cloudflare (Workers > the worker > Settings > Domains & Routes). Or change `API` in `tools/site_data.py` to the worker's URL and rebuild. Agents call it server-side, so `ALLOWED_ORIGINS` doesn't block them.

After launch, submit `https://redarrowcabins.com/sitemap.xml` in Google Search Console and Bing Webmaster Tools (Bing feeds ChatGPT and Copilot search).

## Before launch

- [x] **Reviews:** 4 Google reviews live in `REVIEWS` in `tools/site_data.py` (landing page shows the first 3, booking page all). Add more there and rebuild. Once you know the overall Google rating and count, add `data-rating` and `data-reviews` to the widget.
- [ ] **Cancellation wording:** the current Rental Info page mixes "1 week notice / one night charged" with "50% refund 15+ days out". The FAQ follows the 15-day version; confirm it matches OwnerRez.
- [ ] **Pet fee and max dogs:** the widget allows up to 2 pets (`data-max-pets`). Change that if needed.
- [ ] **Minimum stay:** set to 2 nights (`data-min-nights`). OwnerRez rules still apply.
- [x] **Address:** 6264 Elm Dr, Sawyer, MI 49125 (matches Google, Yelp and Facebook listings). Edit in `tools/site_data.py`.
- [ ] **"Highest rated" claim:** add it to `tools/site_data.py` only with a checkable source, such as Book N' Gather's Google rating and review count. Set it in `tools/site_data.py` and rebuild.
- [ ] Turn on Google Analytics / Site Kit (the current WordPress site uses it) and track clicks on **Search**, **Reserve** and **Request all 5 cabins** as conversions.

## Hosting

It's a static site, so any static host works: Cloudflare Pages (same account as the worker), Netlify, or upload to the existing WordPress host. If it stays on WordPress, the sections can be pasted into an Elementor HTML widget along with the CSS.
