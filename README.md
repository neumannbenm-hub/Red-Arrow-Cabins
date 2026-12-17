# Red Arrow Cabins: direct booking site

A conversion-focused site, built to be found and used by AI assistants and agents, for Red Arrow Cabins (five cabins in Harbor Country, MI), booked live through OwnerRez's own booking widgets.

## Files

| File## Files

| File | What it is |
| --- | --- |
| `index.html` | Landing page: full-screen hero with a cabin chooser, reviews, cabin showcase, the stay, groups, book-direct pitch, location |
| `book.html` | Booking page: photo mosaic, booking card with cabin picker and the OwnerRez booking form, cabins, amenities, location, reviews, policies. `book.html#pine` (or `#acorn`, `#all`, ...) opens with that cabin selected |
| `agents.html` | **Generated.** Page for AI assistants and agents: facts, cabins, policies, FAQ, booking links and rules for agents |
| `llms.txt`, `sitemap.xml`, `robots.txt` | **Generated.** Markdown summary for LLMs, sitemap, and robots rules that allow all AI crawlers |
| `tools/site_data.py` | Single source of truth for property facts, cabins, FAQ and reviews |
| `tools/build_seo.py` | Regenerates everything marked *Generated* plus the JSON-LD and review cards in each page |
| `styles.css` | All styling |
| `main.js` | Cabin data with each cabin's OwnerRez widget codes (`CABINS`, `ALL`), cabin picker that loads the OwnerRez widget, photo viewer, mobile sticky bar |
| `assets/img/` | Photos, resized to WebP |

## Booking: OwnerRez widgets

The booking card loads OwnerRez's own **Booking/Inquiry widget** for the cabin the guest picks, the same widgets the old WordPress site used. No extra service or API key is involved: dates, prices, booking and payment all run in OwnerRez.

| Cabin | OwnerRez widget ID | Property key |
| --- | --- | --- |
| The Acorn | `4429562dccf74b68a5e67076a71eeffa` | `b6417fd2771a4efeaecdb84625dfa98e` |
| The Pine | `b5224c08f73e43ad95491420591774fb` | `d7c3cbabf7a3422e9feb595d91a6464f` |
| The Firefly | `f3eaef2a7f5a43788eae5d7557601ab8` | `534547af50a14917b6685ab0748df0f2` |
| The Driftwood | `ae4dc7b9150f4988912ab0a9d3918a8a` | `8a0e8f080f814bea8d0d888a7a564fa2` |
| The Hideout | `ad322ab71a184d1d81f308135b1d526a` | `64739340f6f64d84bf0fbe6f0e3908b9` |
| All 5 cabins ("Harbor Country Cabin Collection", up to 19 guests) | `4720acc6322f4d8d865938f8f090cbec` | `0b7c4ccaace84e89acdd25d3594e43fb` |

To change a widget, edit `CABINS` / `ALL` in `main.js`.

**OwnerRez only serves these widgets to redarrowcabins.com.** On any other address (local preview, a staging site) the booking form shows as blank, with a fallback link under it. That's expected.

### Restyling the date picker

The widget is drawn inside an iframe from app.ownerrez.com, so this site's CSS can't reach it. Its look comes from each widget's settings in OwnerRez (**Settings > Widgets**, open the Booking/Inquiry widget and look for its color options; the exact labels may differ). The colors it uses now, and site-matching replacements:
- Booked/blocked dates: currently gold `#E0C240`. Site palette suggestion: light grey `#E4E7E5` or pine tint `#DDE7E1`.
- Today: currently pale yellow `#ffffcc`. Suggestion: `#F3F5F2`.
- Holidays: currently light blue `#DEEBF6`.
- Button / accent color, if offered: pine `#17352A` or red `#C8372D`.
- Fields: the cabin widgets ask for name, email, phone and comments up front, and only the All 5 widget asks about pets. If your widget settings allow it, add **Pets** to the cabin widgets too.

Apply the same settings to all six widgets so the forms match.

discoverability

Edit facts in `tools/site_data.py` (or the agent page layout in `tools/agents.template.html`), then run:

```bash
python3 tools/build_seo.py
```

That rewrites `agents.html`, `llms.txt`, `sitemap.xml`, `robots.txt`, and the JSON-LD and review cards between the `JSONLD:` / `REVIEWS:` markers in each page.

What it gives AI systems:
- Schema.org graph on every page: `LodgingBusiness`, one `Accommodation` per cabin, and Book N' Gather as the managing `Organization`. `agents.html` also has `FAQPage`.
- Cabin list, picker and facts are plain HTML, so crawlers that don't run JavaScript see them.
- `agents.html` and `llms.txt` give the facts in a form assistants quote well, plus deep links (`book.html#pine`) to send travelers to.
- The agent page tells agents to send travelers to the right cabin's booking link and never quote prices from memory.

After launch, submit `https://redarrowcabins.com/sitemap.xml` in Google Search Console and Bing Webmaster Tools (Bing feeds ChatGPT and Copilot search).

## Before launch

- [x] **Reviews:** 4 Google reviews live in `REVIEWS` in `tools/site_data.py` (landing page shows the first 3, booking page all). Add more there and rebuild.
- [ ] **Cancellation wording:** the current Rental Info page mixes "1 week notice / one night charged" with "50% refund 15+ days out". The FAQ follows the 15-day version; confirm it matches OwnerRez.
- [ ] **Widget look:** apply the date-picker colors above in OwnerRez.
- [x] **Address:** 6264 Elm Dr, Sawyer, MI 49125 (matches Google, Yelp and Facebook listings). Edit in `tools/site_data.py`.
- [ ] **"Highest rated" claim:** add it to `tools/site_data.py` only with a checkable source, such as Book N' Gather's Google rating and review count. Set it in `tools/site_data.py` and rebuild.
- [ ] Turn on Google Analytics / Site Kit (the current WordPress site uses it) and track bookings as conversions. OwnerRez widgets pass Google Analytics IDs through automatically.

## Hosting

It's a static site, so any static host works: Cloudflare Pages, Netlify, or upload to the existing WordPress host. If it stays on WordPress, the sections can be pasted into an Elementor HTML widget along with the CSS.
