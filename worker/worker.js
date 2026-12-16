// Book N' Gather booking widget API
// Cloudflare Worker that sits between the website and the OwnerRez API v2.
// Your OwnerRez token lives here as a secret and never reaches the browser.

// Widget script bundled inline so this one file can be pasted into the Cloudflare dashboard.
const WIDGET_JS = "/*! Book N' Gather booking widget. Embed:\n  <div data-bng-booking data-api=\"https://bng-booking.YOURNAME.workers.dev\" data-scope=\"all\"></div>\n  <script src=\"https://bng-booking.YOURNAME.workers.dev/widget.js\" defer></script>\n*/\n(function () {\n  \"use strict\";\n  if (window.__bngBookingLoaded) return;\n  window.__bngBookingLoaded = true;\n\n  // ---------- date utils (all dates are YYYY-MM-DD strings) ----------\n  const pad = (n) => String(n).padStart(2, \"0\");\n  const ymd = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;\n  const parse = (s) => new Date(s + \"T00:00:00Z\");\n  const addDays = (s, n) => { const d = parse(s); d.setUTCDate(d.getUTCDate() + n); return ymd(d); };\n  const todayStr = () => { const n = new Date(); return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`; };\n  const nights = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);\n  const MONTHS = [\"January\",\"February\",\"March\",\"April\",\"May\",\"June\",\"July\",\"August\",\"September\",\"October\",\"November\",\"December\"];\n  const MON = MONTHS.map((m) => m.slice(0, 3));\n  const fmtShort = (s) => { const d = parse(s); return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}`; };\n  const money = (n, cents) => n == null ? \"\" : \"$\" + Number(n).toLocaleString(\"en-US\", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });\n  const esc = (s) => String(s ?? \"\").replace(/[&<>\"']/g, (c) => ({ \"&\": \"&amp;\", \"<\": \"&lt;\", \">\": \"&gt;\", '\"': \"&quot;\", \"'\": \"&#39;\" }[c]));\n\n  // ---------- styles ----------\n  const CSS = `\n  :host{all:initial;display:block;\n    --accent:#2f5d62;--accent-ink:#fff;--ink:#1d2a33;--muted:#6b7680;--line:#e6e1d8;--bg:#fff;--soft:#f7f3ec;--gold:#c49a5b;\n    --radius:16px;--font:\"DM Sans\",system-ui,-apple-system,\"Segoe UI\",sans-serif;--heading:\"DM Serif Display\",Georgia,serif;\n    font-family:var(--font);color:var(--ink);font-size:15px;line-height:1.45;-webkit-font-smoothing:antialiased}\n  *{box-sizing:border-box;margin:0;font-family:inherit}\n  button{cursor:pointer;border:0;background:none;color:inherit;font:inherit}\n  button:focus-visible,input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}\n  .wrap{position:relative}\n  /* search bar */\n  .bar{display:grid;grid-template-columns:1.6fr 1fr auto;align-items:stretch;background:var(--bg);border:1px solid var(--line);border-radius:999px;box-shadow:0 10px 30px -12px rgba(29,42,51,.25);padding:6px}\n  .field{display:flex;flex-direction:column;justify-content:center;text-align:left;padding:8px 22px;border-radius:999px;min-width:0;transition:background .15s}\n  .field:hover,.field[aria-expanded=true]{background:var(--soft)}\n  .field+.field{border-left:1px solid var(--line)}\n  .field[aria-expanded=true]+.field,.field:hover+.field{border-left-color:transparent}\n  .lbl{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ink)}\n  .val{font-size:15px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n  .val.set{color:var(--ink)}\n  .go{background:var(--accent);color:var(--accent-ink);border-radius:999px;padding:0 28px;font-weight:600;display:flex;align-items:center;gap:8px;transition:transform .1s,filter .15s}\n  .go:hover{filter:brightness(1.08)} .go:active{transform:scale(.98)}\n  .go svg{width:18px;height:18px}\n  /* popovers */\n  .pop{position:absolute;z-index:30;top:calc(100% + 10px);background:var(--bg);border:1px solid var(--line);border-radius:22px;box-shadow:0 24px 60px -20px rgba(29,42,51,.35);padding:22px;animation:in .16s ease-out}\n  @keyframes in{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}\n  .pop.dates{left:0;width:min(700px,100%)}\n  .pop.guests{right:0;width:330px}\n  .cal-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}\n  .cal-nav{width:34px;height:34px;border-radius:50%;display:grid;place-items:center}\n  .cal-nav:hover{background:var(--soft)} .cal-nav:disabled{opacity:.25;cursor:default;background:none}\n  .months{display:grid;grid-template-columns:1fr 1fr;gap:28px}\n  .mname{text-align:center;font-weight:600;margin-bottom:8px}\n  .grid{display:grid;grid-template-columns:repeat(7,1fr);row-gap:2px}\n  .dow{font-size:11px;color:var(--muted);text-align:center;padding:4px 0;font-weight:600}\n  .day{aspect-ratio:1;display:grid;place-items:center;font-size:14px;border-radius:50%;position:relative;max-height:44px}\n  .day:not(:disabled):hover{box-shadow:inset 0 0 0 1.5px var(--ink)}\n  .day:disabled{color:#c3c8cc;cursor:default}\n  .day.blocked{text-decoration:line-through}\n  .day.in{background:var(--soft);border-radius:0}\n  .day.start,.day.end{background:var(--ink);color:#fff;border-radius:50%}\n  .day.start.has-end{border-radius:50% 0 0 50%;box-shadow:none}\n  .day.end{border-radius:0 50% 50% 0}\n  .day.start.end{border-radius:50%}\n  .cal-foot{display:flex;justify-content:space-between;align-items:center;margin-top:14px;font-size:13px;color:var(--muted)}\n  .link{text-decoration:underline;font-weight:600;color:var(--ink)}\n  .row{display:flex;align-items:center;justify-content:space-between;padding:14px 0}\n  .row+.row{border-top:1px solid var(--line)}\n  .row small{display:block;color:var(--muted);font-size:13px}\n  .step{display:flex;align-items:center;gap:14px}\n  .step button{width:34px;height:34px;border-radius:50%;border:1px solid #b9c0c6;display:grid;place-items:center;font-size:18px;line-height:1}\n  .step button:disabled{opacity:.3;cursor:default}\n  .step span{min-width:16px;text-align:center;font-variant-numeric:tabular-nums}\n  /* results */\n  .meta{display:flex;justify-content:space-between;align-items:baseline;margin:28px 4px 14px;gap:12px;flex-wrap:wrap}\n  .meta h3{font-family:var(--heading);font-weight:400;font-size:26px}\n  .meta p{color:var(--muted);font-size:14px}\n  .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:22px}\n  .card{background:var(--bg);border-radius:var(--radius);overflow:hidden;border:1px solid var(--line);display:flex;flex-direction:column;transition:transform .2s,box-shadow .2s}\n  .card:hover{transform:translateY(-3px);box-shadow:0 18px 40px -20px rgba(29,42,51,.35)}\n  .photo{aspect-ratio:4/3;background:linear-gradient(135deg,#d8e3e2,#f1e7d6);background-size:cover;background-position:center;position:relative}\n  .photo .tag{position:absolute;top:12px;left:12px;background:rgba(255,255,255,.92);border-radius:999px;padding:4px 10px;font-size:12px;font-weight:600}\n  .photo .ph{position:absolute;inset:0;display:grid;place-items:center;font-family:var(--heading);font-size:22px;color:rgba(29,42,51,.35);padding:20px;text-align:center}\n  .body{padding:16px 18px 18px;display:flex;flex-direction:column;gap:4px;flex:1}\n  .name{font-family:var(--heading);font-size:21px;line-height:1.15}\n  .sub{color:var(--muted);font-size:13.5px}\n  .price{margin-top:auto;padding-top:12px;display:flex;align-items:flex-end;justify-content:space-between;gap:10px}\n  .price b{font-size:18px} .price small{display:block;color:var(--muted);font-size:12.5px}\n  .btn{background:var(--accent);color:var(--accent-ink);border-radius:999px;padding:10px 18px;font-weight:600;font-size:14px;white-space:nowrap}\n  .btn:hover{filter:brightness(1.08)}\n  .btn.block{width:100%;padding:14px;font-size:16px}\n  .btn:disabled{opacity:.5;cursor:default}\n  .ghost{border:1px solid var(--ink);border-radius:999px;padding:9px 16px;font-weight:600;font-size:14px}\n  .unavail{margin-top:18px;color:var(--muted);font-size:14px;text-align:center}\n  .skel{background:linear-gradient(90deg,#f1ede6 25%,#f8f5f0 50%,#f1ede6 75%);background-size:200% 100%;animation:sh 1.2s infinite;border-radius:var(--radius);height:340px}\n  @keyframes sh{to{background-position:-200% 0}}\n  .empty{text-align:center;padding:40px 20px;color:var(--muted)}\n  .err{background:#fdf1ee;color:#8a2f1d;border-radius:12px;padding:12px 16px;margin-top:16px;font-size:14px}\n  /* single property card */\n  .pcard{background:var(--bg);border:1px solid var(--line);border-radius:22px;box-shadow:0 16px 40px -20px rgba(29,42,51,.3);padding:24px;max-width:420px}\n  .pcard .head{display:flex;align-items:baseline;gap:6px;margin-bottom:16px}\n  .pcard .head b{font-size:24px;font-family:var(--heading);font-weight:400}\n  .pcard .head span{color:var(--muted)}\n  .box{border:1px solid #b9c0c6;border-radius:14px;overflow:hidden;margin-bottom:14px}\n  .box .two{display:grid;grid-template-columns:1fr 1fr}\n  .box .field{border-radius:0;padding:10px 14px}\n  .box .two .field+.field{border-left:1px solid #b9c0c6}\n  .box>.field{border-top:1px solid #b9c0c6;width:100%}\n  .pcard .pop.dates{right:-24px;left:auto;width:min(680px,calc(100vw - 24px))}\n  .pcard .pop.guests{left:0;right:0;width:auto}\n  .lines{margin-top:16px;display:flex;flex-direction:column;gap:10px;font-size:15px}\n  .lines div{display:flex;justify-content:space-between;gap:12px}\n  .lines .tot{border-top:1px solid var(--line);padding-top:14px;font-weight:700}\n  .note{text-align:center;color:var(--muted);font-size:13px;margin-top:10px}\n  /* drawer */\n  .scrim{position:fixed;inset:0;background:rgba(20,28,34,.45);z-index:2147483000;display:flex;justify-content:flex-end;animation:fade .2s}\n  @keyframes fade{from{opacity:0}}\n  .drawer{background:var(--bg);width:min(460px,100vw);height:100%;overflow:auto;padding:28px;animation:slide .25s ease-out;display:flex;flex-direction:column;gap:18px}\n  @keyframes slide{from{transform:translateX(40px);opacity:.6}}\n  .drawer h2{font-family:var(--heading);font-weight:400;font-size:28px;line-height:1.1}\n  .x{position:absolute;top:18px;right:18px;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-size:22px}\n  .x:hover{background:var(--soft)}\n  .sum{display:flex;gap:14px;align-items:center;background:var(--soft);border-radius:14px;padding:12px}\n  .sum .thumb{width:78px;height:62px;border-radius:10px;background:linear-gradient(135deg,#d8e3e2,#f1e7d6);background-size:cover;background-position:center;flex:none}\n  .form{display:grid;grid-template-columns:1fr 1fr;gap:12px}\n  .form label{display:flex;flex-direction:column;gap:5px;font-size:13px;font-weight:600}\n  .form label.full{grid-column:1/-1}\n  .form input{border:1px solid #b9c0c6;border-radius:10px;padding:11px 12px;font-size:15px;color:var(--ink);background:#fff;width:100%}\n  .trust{display:flex;gap:8px;align-items:flex-start;font-size:13px;color:var(--muted)}\n  .trust svg{flex:none;width:16px;height:16px;margin-top:2px;color:var(--accent)}\n  .spin{width:18px;height:18px;border:2px solid rgba(255,255,255,.4);border-top-color:#fff;border-radius:50%;animation:rot .7s linear infinite;display:inline-block;vertical-align:-3px}\n  @keyframes rot{to{transform:rotate(1turn)}}\n  .demo{display:inline-block;background:var(--gold);color:#fff;font-size:11px;font-weight:700;letter-spacing:.06em;border-radius:999px;padding:3px 10px;text-transform:uppercase}\n  .day.pr{aspect-ratio:auto;height:50px;max-height:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;border-radius:12px}\n  .day .p{font-size:10.5px;color:var(--muted);text-decoration:none}\n  .day.pr.start,.day.pr.end{border-radius:12px}.day.pr.start.has-end{border-radius:12px 0 0 12px}.day.pr.end{border-radius:0 12px 12px 0}\n  .day.start .p,.day.end .p{color:rgba(255,255,255,.8)}\n  .day:disabled .p,.day.blocked .p{visibility:hidden}\n  .trustrow{display:flex;flex-wrap:wrap;gap:8px 16px;margin-top:14px;font-size:13px;color:var(--muted)}\n  .trustrow span,.trustrow a{display:inline-flex;gap:6px;align-items:center;color:inherit;text-decoration:none}\n  .trustrow a{text-decoration:underline}\n  .trustrow svg{width:15px;height:15px;flex:none;color:var(--accent)}\n  .trustrow .star{color:var(--gold)}\n  .trustrow b{color:var(--ink);font-weight:600}\n  .alts{margin-top:16px;border-top:1px solid var(--line);padding-top:14px}\n  .alts h4{font-size:14px;margin-bottom:2px}\n  .alt{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-top:8px;text-align:left;font-size:14px;transition:border-color .15s}\n  .alt:hover{border-color:var(--ink)} .alt b{white-space:nowrap} .alt small{display:block;color:var(--muted);font-size:12.5px}\n  .chips{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:18px}\n  .chip{border:1px solid var(--line);background:var(--bg);border-radius:999px;padding:10px 16px;font-weight:600;font-size:14px;color:var(--ink)}\n  .chip:hover{border-color:var(--ink)} .chip small{font-weight:400;color:var(--muted);margin-left:6px}\n  .pcard .head{flex-wrap:wrap}\n  .pcard .head small{flex-basis:100%;color:var(--muted);font-size:13px}\n  @media (max-width:720px){\n    .bar{grid-template-columns:1fr 1fr;border-radius:22px;gap:4px}\n    .bar .field{border-radius:16px}\n    .field+.field{border-left:0}\n    .go{grid-column:1/-1;justify-content:center;padding:14px;border-radius:16px}\n    .pop.dates,.pop.guests,.pcard .pop.dates{position:fixed;left:8px;right:8px;top:auto;bottom:8px;width:auto;max-height:85vh;overflow:auto}\n    .months{grid-template-columns:1fr}\n    .months .m2{display:none}\n  }`;\n\n  const ICON_SEARCH = '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\"><circle cx=\"11\" cy=\"11\" r=\"7\"/><path d=\"m20 20-3.5-3.5\"/></svg>';\n  const ICON_LOCK = '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><rect x=\"4\" y=\"10\" width=\"16\" height=\"11\" rx=\"2\"/><path d=\"M8 10V7a4 4 0 0 1 8 0v3\"/></svg>';\n  const ICON_STAR = '<svg viewBox=\"0 0 24 24\" fill=\"currentColor\" class=\"star\"><path d=\"m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2 6.3 20.3l1.2-6.4L2.8 9.5l6.4-.8z\"/></svg>';\n  const ICON_TAG = '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><path d=\"M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z\"/><circle cx=\"7.5\" cy=\"7.5\" r=\"1.5\"/></svg>';\n  const ICON_SHIELD = '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><path d=\"M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z\"/><path d=\"m9 12 2 2 4-4\"/></svg>';\n  const ICON_PHONE = '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><path d=\"M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z\"/></svg>';\n  const ICON_CAL = '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M3 10h18M8 3v4M16 3v4\"/></svg>';\n\n  // ---------- sample data for preview mode ----------\n  const SAMPLE = [\n    [\"Swimhaven\",8],[\"Wine & Waves\",4],[\"Willow & Waves\",6],[\"Blue Horizon Lakeside\",9],[\"Silver Beach & Main\",4],\n    [\"Secluded Pool Playhouse\",12],[\"Relaxing Oasis\",12],[\"Poolside Playhouse\",10],[\"Pool & Play\",10],[\"Luxury Lakeside Stunner\",16],\n    [\"Babe's Pond\",12],[\"Classy Cabin, Sunset Retreat\",6],[\"The Penthouse, Sunset Retreat\",8],[\"Lakeview, Sunset Retreat\",4],\n    [\"Sunset Retreat\",16],[\"Duneside Escape\",12],[\"The Poolside Escape\",12],[\"Pool Vibes Retreat\",12],[\"Pool & Pond Retreat\",12],\n    [\"Family Fun House\",10],[\"Beaches & Bunkers\",6],[\"Soak & Savor\",14],[\"Gatsby Place, Sunset Retreat\",6]\n  ].map(([name, sleeps], i) => ({ id: 1000 + i, name, city: null, state: \"MI\", bedrooms: Math.max(1, Math.round(sleeps / 2.4)), bathrooms: Math.max(1, Math.round(sleeps / 4)), max_guests: sleeps, photo: null }));\n\n  function mockApi(scope) {\n    const pick = () => {\n      if (!scope || scope === \"all\") return SAMPLE;\n      const [k, v] = scope.split(\":\");\n      if (k === \"property\" || k === \"ids\") { const ids = v.split(\",\").map(Number); return SAMPLE.filter((p) => ids.includes(p.id)); }\n      return SAMPLE.filter((p) => /sunset/i.test(p.name));\n    };\n    const quote = (p, s) => {\n      const n = nights(s.arrival, s.departure);\n      const seed = (p.id * 9301 + parse(s.arrival).getUTCDate() * 49297) % 233280 / 233280;\n      if (seed < 0.18) return { available: false, reason: \"Booked for those dates\" };\n      if (n < 2) return { available: false, reason: \"2 night minimum\" };\n      const rate = Math.round(110 + p.max_guests * 28 + seed * 90);\n      const clean = 125 + p.max_guests * 10, tax = Math.round((rate * n + clean) * 0.11 * 100) / 100;\n      const charges = [{ label: `${money(rate)} x ${n} nights`, amount: rate * n }, { label: \"Cleaning fee\", amount: clean }, { label: \"Taxes\", amount: tax }];\n      return { available: true, nights: n, avg_nightly: rate, total: rate * n + clean + tax, charges };\n    };\n    const wait = (ms) => new Promise((r) => setTimeout(r, ms));\n    return {\n      properties: async () => { await wait(250); return { properties: pick() }; },\n      calendar: async () => {\n        await wait(200); const b = []; let d = addDays(todayStr(), 5);\n        for (let i = 0; i < 12; i++) { const len = 2 + (i % 4); for (let j = 0; j < len; j++) b.push(addDays(d, j)); d = addDays(d, len + 3 + (i * 7) % 9); }\n        const rates = {}; for (let i = 0; i < 300; i++) { const ds = addDays(todayStr(), i), wd = parse(ds).getUTCDay(); rates[ds] = { r: wd === 5 || wd === 6 ? 529 : 389, m: wd === 5 || wd === 6 ? 2 : 1 }; }\n        return { blocked: b, rates };\n      },\n      alternatives: async (s) => {\n        await wait(500); const n = nights(s.arrival, s.departure), out = [];\n        for (const p of pick()) { for (const sh of [1, -1, 2, 7]) { const a = addDays(s.arrival, sh); if (a < todayStr()) continue; const q = quote(p, { ...s, arrival: a, departure: addDays(a, n) }); if (q.available) { out.push({ property: p, arrival: a, departure: addDays(a, n), shift: sh, total: q.total, avg_nightly: q.avg_nightly }); break; } } if (out.length >= 6) break; }\n        return { alternatives: out };\n      },\n      search: async (s, sc) => { await wait(700); const list = sc && sc !== scope ? SAMPLE : pick(); return { stay: s, results: list.filter((p) => s.adults + s.children <= p.max_guests).map((p) => ({ property: p, ...quote(p, s) })).sort((a, b) => (b.available - a.available) || ((a.total || 1e9) - (b.total || 1e9))) }; },\n      quote: async (b) => { await wait(400); return quote(SAMPLE.find((p) => p.id === b.property_id), b); },\n      book: async () => { await wait(900); return { checkout_url: null, demo: true }; },\n    };\n  }\n\n  function realApi(base, scope) {\n    const b = base.replace(/\\/$/, \"\");\n    const get = async (path, params, sc) => {\n      const qs = new URLSearchParams({ ...params, scope: sc || scope });\n      const r = await fetch(`${b}${path}?${qs}`);\n      const d = await r.json().catch(() => ({}));\n      if (!r.ok) throw new Error(d.error || \"Something went wrong\");\n      return d;\n    };\n    const post = async (path, body) => {\n      const r = await fetch(b + path, { method: \"POST\", headers: { \"content-type\": \"application/json\" }, body: JSON.stringify({ scope, ...body }) });\n      const d = await r.json().catch(() => ({}));\n      if (!r.ok) throw new Error(d.error || \"Something went wrong\");\n      return d;\n    };\n    return {\n      properties: () => get(\"/api/properties\", {}),\n      calendar: (id) => get(\"/api/calendar\", { property_id: id }),\n      search: (s, sc) => get(\"/api/search\", s, sc),\n      alternatives: (s) => get(\"/api/alternatives\", s),\n      quote: (body) => post(\"/api/quote\", body),\n      book: (body) => post(\"/api/book\", body),\n    };\n  }\n\n  // ---------- widget ----------\n  class BngBooking {\n    constructor(host) {\n      this.host = host;\n      const ds = host.dataset;\n      this.scope = (ds.scope || \"all\").trim();\n      this.mock = ds.mock === \"true\" || !ds.api;\n      this.api = this.mock ? mockApi(this.scope) : realApi(ds.api, this.scope);\n      this.single = /^property:\\d+$/.test(this.scope);\n      this.minNights = parseInt(ds.minNights, 10) || 1;\n      this.maxPets = ds.maxPets != null ? parseInt(ds.maxPets, 10) : 2;\n      this.altScope = ds.altScope || \"all\";\n      this.trust = {\n        rating: ds.rating, reviews: ds.reviews, policy: ds.policy, phone: ds.phone,\n        direct: ds.directNote === \"false\" ? null : ds.directNote || \"No Airbnb or Vrbo service fees\",\n      };\n      this.rates = {};\n      this.alts = null;\n      const qp = new URLSearchParams(location.search);\n      this.s = {\n        arrival: qp.get(\"arrival\") || null, departure: qp.get(\"departure\") || null,\n        adults: parseInt(qp.get(\"adults\"), 10) || 2, children: parseInt(qp.get(\"children\"), 10) || 0, pets: parseInt(qp.get(\"pets\"), 10) || 0,\n      };\n      if (this.s.arrival && this.s.arrival < todayStr()) this.s.arrival = this.s.departure = null;\n      this.open = null; // \"dates\" | \"guests\"\n      this.viewMonth = (this.s.arrival || todayStr()).slice(0, 7) + \"-01\";\n      this.blocked = new Set();\n      this.properties = [];\n      this.results = null;\n      this.loading = false;\n      this.error = null;\n      this.quote = null;\n\n      this.root = host.attachShadow({ mode: \"open\" });\n      const style = document.createElement(\"style\");\n      style.textContent = CSS + this.themeCss(ds);\n      this.root.appendChild(style);\n      this.el = document.createElement(\"div\");\n      this.el.className = \"wrap\";\n      this.root.appendChild(this.el);\n      this.el.addEventListener(\"click\", (e) => this.onClick(e));\n      document.addEventListener(\"click\", (e) => { if (this.open && !e.composedPath().includes(this.host)) { this.open = null; this.render(); } });\n      document.addEventListener(\"keydown\", (e) => { if (e.key === \"Escape\" && (this.open || this.drawer)) { this.open = null; this.closeDrawer(); this.render(); } });\n      if (ds.loadFonts !== \"false\") loadFonts();\n      this.init();\n    }\n\n    themeCss(ds) {\n      const map = { accent: \"--accent\", accentInk: \"--accent-ink\", ink: \"--ink\", muted: \"--muted\", bg: \"--bg\", soft: \"--soft\", line: \"--line\", gold: \"--gold\", radius: \"--radius\", font: \"--font\", headingFont: \"--heading\" };\n      const vars = Object.entries(map).filter(([k]) => ds[k]).map(([k, v]) => `${v}:${ds[k].replace(/[;{}<>]/g, \"\")}`);\n      return vars.length ? `:host{${vars.join(\";\")}}` : \"\";\n    }\n\n    async init() {\n      this.render();\n      try {\n        const { properties } = await this.api.properties();\n        this.properties = properties || [];\n        if (this.single) {\n          this.prop = this.properties[0];\n          if (!this.prop) throw new Error(\"This home isn't available for online booking.\");\n          const cal = await this.api.calendar(this.prop.id);\n          this.blocked = new Set(cal.blocked || []);\n          this.rates = cal.rates || {};\n          if (this.s.arrival && this.s.departure) this.fetchQuote();\n        } else if (this.s.arrival && this.s.departure) this.search();\n      } catch (e) { this.error = e.message; }\n      this.render();\n    }\n\n    // ---------- actions ----------\n    onClick(e) {\n      const t = e.target.closest(\"[data-a]\");\n      if (!t || t.disabled) return;\n      const a = t.dataset.a, v = t.dataset.v;\n      if (a === \"toggle\") { this.open = this.open === v ? null : v; if (v === \"dates\") this.viewMonth = (this.s.arrival || todayStr()).slice(0, 7) + \"-01\"; }\n      else if (a === \"day\") this.pickDay(v);\n      else if (a === \"month\") { const d = parse(this.viewMonth); d.setUTCMonth(d.getUTCMonth() + Number(v)); this.viewMonth = ymd(d); }\n      else if (a === \"clear\") { this.s.arrival = this.s.departure = null; this.quote = null; }\n      else if (a === \"done\") this.open = null;\n      else if (a === \"inc\" || a === \"dec\") {\n        const d = a === \"inc\" ? 1 : -1;\n        const max = this.single && this.prop ? this.prop.max_guests || 99 : 99;\n        const total = this.s.adults + this.s.children;\n        if (d > 0 && v !== \"pets\" && total >= max) return;\n        this.s[v] = Math.max(v === \"adults\" ? 1 : 0, Math.min(v === \"pets\" ? this.maxPets : 50, this.s[v] + d));\n        if (this.single && this.s.arrival && this.s.departure) this.fetchQuote();\n      }\n      else if (a === \"search\") { this.open = null; this.single ? this.reserve() : this.search(); return; }\n      else if (a === \"reserve\") { const r = this.results.find((x) => String(x.property.id) === v); this.openDrawer(r.property, r); return; }\n      else if (a === \"close\") { this.closeDrawer(); return; }\n      else if (a === \"showAll\") this.showUnavailable = true;\n      else if (a === \"alt\") {\n        const [arr, dep] = v.split(\"|\");\n        this.s.arrival = arr; this.s.departure = dep; this.alts = null;\n        this.single ? this.fetchQuote() : this.search();\n        return;\n      }\n      this.render();\n    }\n\n    pickDay(d) {\n      const s = this.s;\n      if (!s.arrival || s.departure || d <= s.arrival) { s.arrival = d; s.departure = null; this.quote = null; }\n      else {\n        if (this.rangeHasBlocked(s.arrival, d)) { s.arrival = d; s.departure = null; return; }\n        if (nights(s.arrival, d) < this.minFor(s.arrival)) return;\n        s.departure = d;\n        this.open = null;\n        if (this.single) this.fetchQuote();\n      }\n    }\n\n    minFor(d) { return Math.max(this.minNights, (this.rates[d] && this.rates[d].m) || 1); }\n    rangeHasBlocked(a, b) { for (let d = a; d < b; d = addDays(d, 1)) if (this.blocked.has(d)) return true; return false; }\n\n    stay() { const { arrival, departure, adults, children, pets } = this.s; return { arrival, departure, adults, children, pets }; }\n\n    syncUrl() {\n      try {\n        const u = new URL(location.href);\n        for (const [k, v] of Object.entries(this.stay())) v ? u.searchParams.set(k, v) : u.searchParams.delete(k);\n        history.replaceState(null, \"\", u);\n      } catch (_) {}\n    }\n\n    async search() {\n      if (!this.s.arrival || !this.s.departure) { this.open = \"dates\"; this.render(); return; }\n      this.loading = true; this.error = null; this.showUnavailable = false; this.render();\n      this.syncUrl();\n      this.alts = null;\n      try { const r = await this.api.search(this.stay()); this.results = r.results || []; }\n      catch (e) { this.error = e.message; this.results = null; }\n      this.loading = false; this.render();\n      if (this.results && !this.results.some((r) => r.available)) this.loadAlternatives();\n    }\n\n    async fetchQuote() {\n      const token = (this._qt = (this._qt || 0) + 1);\n      this.quote = { loading: true }; this.alts = null; this.render();\n      try {\n        const q = await this.api.quote({ property_id: this.prop.id, ...this.stay() });\n        if (token === this._qt) this.quote = q;\n      } catch (e) { if (token === this._qt) this.quote = { available: false, reason: e.message }; }\n      if (token === this._qt) { this.syncUrl(); this.render(); if (this.quote && !this.quote.available) this.loadAlternatives(); }\n    }\n\n    // When the dates don't work: nearby open dates, plus (on a property page) other homes open on these dates\n    async loadAlternatives() {\n      const token = (this._at = (this._at || 0) + 1);\n      const stay = this.stay();\n      this.alts = { loading: true }; this.render();\n      try {\n        const [alt, others] = await Promise.all([\n          this.api.alternatives(stay).catch(() => ({ alternatives: [] })),\n          this.single ? this.api.search(stay, this.altScope).catch(() => ({ results: [] })) : Promise.resolve({ results: [] }),\n        ]);\n        if (token !== this._at) return;\n        this.alts = {\n          dates: alt.alternatives || [],\n          homes: (others.results || []).filter((r) => r.available && (!this.prop || r.property.id !== this.prop.id)).slice(0, 3),\n        };\n      } catch (_) { if (token === this._at) this.alts = null; }\n      if (token === this._at) this.render();\n    }\n\n    reserve() {\n      if (!this.s.arrival || !this.s.departure) { this.open = \"dates\"; this.render(); return; }\n      if (this.quote && this.quote.available) this.openDrawer(this.prop, this.quote);\n    }\n\n    // ---------- checkout drawer (rendered in the shadow root, fixed to viewport) ----------\n    openDrawer(prop, quote) {\n      this.drawer = { prop, quote };\n      this.renderDrawer();\n    }\n    closeDrawer() { this.drawer = null; if (this.drawerEl) { this.drawerEl.remove(); this.drawerEl = null; document.documentElement.style.overflow = this._ov || \"\"; } }\n\n    renderDrawer() {\n      if (!this.drawerEl) {\n        this.drawerEl = document.createElement(\"div\");\n        this.drawerEl.className = \"scrim\";\n        this.root.appendChild(this.drawerEl);\n        this._ov = document.documentElement.style.overflow;\n        document.documentElement.style.overflow = \"hidden\";\n        this.drawerEl.addEventListener(\"click\", (e) => { if (e.target === this.drawerEl || e.target.closest(\"[data-a=close]\")) this.closeDrawer(); });\n        this.drawerEl.addEventListener(\"submit\", (e) => { e.preventDefault(); this.submitBooking(new FormData(e.target)); });\n      }\n      const { prop, quote, sending, error, done } = this.drawer;\n      const s = this.s;\n      const guests = this.guestLabel();\n      this.drawerEl.innerHTML = `\n        <aside class=\"drawer\" role=\"dialog\" aria-modal=\"true\" aria-label=\"Reserve ${esc(prop.name)}\">\n          <button class=\"x\" data-a=\"close\" aria-label=\"Close\">&times;</button>\n          <div>${this.mock ? '<span class=\"demo\">Preview</span>' : \"\"}<h2 style=\"margin-top:6px\">Almost there</h2></div>\n          <div class=\"sum\">\n            <div class=\"thumb\" style=\"${prop.photo ? `background-image:url('${esc(prop.photo)}')` : \"\"}\"></div>\n            <div><div class=\"name\" style=\"font-size:18px\">${esc(prop.name)}</div>\n            <div class=\"sub\">${fmtShort(s.arrival)} to ${fmtShort(s.departure)} &middot; ${guests}</div></div>\n          </div>\n          ${this.linesHtml(quote)}\n          ${done ? `<div class=\"empty\" style=\"padding:10px 0;color:var(--ink)\"><b>Preview only.</b><br>On the live site, this step holds the dates and opens OwnerRez's secure checkout.</div>` : `\n          <form class=\"form\" novalidate>\n            <label>First name<input name=\"first_name\" autocomplete=\"given-name\" required></label>\n            <label>Last name<input name=\"last_name\" autocomplete=\"family-name\" required></label>\n            <label class=\"full\">Email<input name=\"email\" type=\"email\" autocomplete=\"email\" required></label>\n            <label class=\"full\">Phone<input name=\"phone\" type=\"tel\" autocomplete=\"tel\"></label>\n            ${error ? `<div class=\"err full\" style=\"grid-column:1/-1;margin:0\">${esc(error)}</div>` : \"\"}\n            <button class=\"btn block\" style=\"grid-column:1/-1;margin-top:6px\" ${sending ? \"disabled\" : \"\"}>${sending ? '<span class=\"spin\"></span>&nbsp; Holding your dates' : \"Continue to secure checkout\"}</button>\n          </form>\n          <div class=\"trust\">${ICON_LOCK}<span>We'll hold these dates while you finish. Payment, rental agreement and any deposit are handled on our secure OwnerRez checkout.</span></div>\n          ${this.trustHtml(true)}`}\n        </aside>`;\n      if (!sending && !done) { const f = this.drawerEl.querySelector(\"input\"); f && setTimeout(() => f.focus(), 60); }\n    }\n\n    async submitBooking(fd) {\n      const g = Object.fromEntries(fd.entries());\n      if (!g.first_name || !g.last_name || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(g.email || \"\")) {\n        this.drawer.error = \"Please add your name and a valid email.\"; this.renderDrawer(); return;\n      }\n      this.drawer.sending = true; this.drawer.error = null; this.renderDrawer();\n      try {\n        const r = await this.api.book({ property_id: this.drawer.prop.id, ...this.stay(), guest: g });\n        if (r.checkout_url) { window.location.href = r.checkout_url; return; }\n        this.drawer.done = true;\n      } catch (e) { this.drawer.error = e.message; }\n      this.drawer.sending = false; this.renderDrawer();\n    }\n\n    // ---------- rendering ----------\n    guestLabel() {\n      const s = this.s, g = s.adults + s.children;\n      let t = `${g} guest${g === 1 ? \"\" : \"s\"}`;\n      if (s.pets) t += `, ${s.pets} pet${s.pets === 1 ? \"\" : \"s\"}`;\n      return t;\n    }\n    dateLabel() {\n      const s = this.s;\n      if (s.arrival && s.departure) return `${fmtShort(s.arrival)} to ${fmtShort(s.departure)}`;\n      if (s.arrival) return `${fmtShort(s.arrival)} to ...`;\n      return \"Add dates\";\n    }\n\n    render() {\n      this.el.innerHTML = this.single ? this.propertyHtml() : this.searchHtml();\n    }\n\n    searchHtml() {\n      const s = this.s;\n      return `\n        <div style=\"position:relative\">\n          <div class=\"bar\" role=\"search\">\n            <button class=\"field\" data-a=\"toggle\" data-v=\"dates\" aria-expanded=\"${this.open === \"dates\"}\">\n              <span class=\"lbl\">Dates</span><span class=\"val ${s.arrival ? \"set\" : \"\"}\">${this.dateLabel()}</span></button>\n            <button class=\"field\" data-a=\"toggle\" data-v=\"guests\" aria-expanded=\"${this.open === \"guests\"}\">\n              <span class=\"lbl\">Guests</span><span class=\"val set\">${this.guestLabel()}</span></button>\n            <button class=\"go\" data-a=\"search\">${ICON_SEARCH}<span>Search</span></button>\n          </div>\n          ${this.open === \"dates\" ? this.calendarHtml() : \"\"}\n          ${this.open === \"guests\" ? this.guestsHtml() : \"\"}\n        </div>\n        ${this.resultsHtml()}`;\n    }\n\n    resultsHtml() {\n      if (this.error) return `<div class=\"err\">${esc(this.error)}</div>`;\n      if (this.loading) return `<div class=\"meta\"><h3>Finding your stay</h3></div><div class=\"cards\">${'<div class=\"skel\"></div>'.repeat(Math.min(6, Math.max(3, this.properties.length)))}</div>`;\n      if (!this.results) return \"\";\n      const avail = this.results.filter((r) => r.available);\n      const un = this.results.filter((r) => !r.available);\n      const n = nights(this.s.arrival, this.s.departure);\n      if (!avail.length) return `<div class=\"empty\"><h3 style=\"font-family:var(--heading);font-weight:400;font-size:24px;color:var(--ink);margin-bottom:6px\">Nothing open for those exact dates</h3>${this.dateChipsHtml()}</div>`;\n      return `\n        <div class=\"meta\"><h3>${avail.length} home${avail.length === 1 ? \"\" : \"s\"} available</h3>\n          <p>${fmtShort(this.s.arrival)} to ${fmtShort(this.s.departure)} &middot; ${n} night${n === 1 ? \"\" : \"s\"} &middot; ${this.guestLabel()}${this.mock ? ' &nbsp;<span class=\"demo\">Sample prices</span>' : \"\"}</p></div>\n        ${this.trustHtml()}\n        <div class=\"cards\" style=\"margin-top:18px\">${avail.map((r) => this.cardHtml(r)).join(\"\")}${this.showUnavailable ? un.map((r) => this.cardHtml(r)).join(\"\") : \"\"}</div>\n        ${un.length && !this.showUnavailable ? `<div class=\"unavail\">${un.length} more home${un.length === 1 ? \" isn't\" : \"s aren't\"} open for these dates. <button class=\"link\" data-a=\"showAll\">Show them</button></div>` : \"\"}`;\n    }\n\n    cardHtml(r) {\n      const p = r.property;\n      const facts = [p.bedrooms && `${p.bedrooms} bed${p.bedrooms == 1 ? \"\" : \"s\"}`, p.bathrooms && `${p.bathrooms} bath${p.bathrooms == 1 ? \"\" : \"s\"}`, p.max_guests && `Sleeps ${p.max_guests}`].filter(Boolean).join(\" &middot; \");\n      const where = p.city ? [p.city, p.state].filter(Boolean).join(\", \") : \"\";\n      return `\n        <article class=\"card\" ${r.available ? \"\" : 'style=\"opacity:.6\"'}>\n          <div class=\"photo\" style=\"${p.photo ? `background-image:url('${esc(p.photo)}')` : \"\"}\">\n            ${p.photo ? \"\" : `<div class=\"ph\">${esc(p.name)}</div>`}\n            ${where ? `<span class=\"tag\">${esc(where)}</span>` : \"\"}\n          </div>\n          <div class=\"body\">\n            <div class=\"name\">${p.url ? `<a href=\"${esc(p.url)}\" style=\"color:inherit;text-decoration:none\">${esc(p.name)}</a>` : esc(p.name)}</div>\n            <div class=\"sub\">${facts}</div>\n            <div class=\"price\">\n              ${r.available\n                ? `<div><b>${money(r.total)}</b> <small>total${r.avg_nightly ? ` &middot; ${money(r.avg_nightly)} avg/night` : \"\"}</small></div>\n                   <button class=\"btn\" data-a=\"reserve\" data-v=\"${p.id}\">Reserve</button>`\n                : `<div class=\"sub\">${esc(r.reason || \"Not available\")}</div>`}\n            </div>\n          </div>\n        </article>`;\n    }\n\n    propertyHtml() {\n      const s = this.s, q = this.quote, p = this.prop;\n      if (this.error) return `<div class=\"pcard\"><div class=\"err\" style=\"margin:0\">${esc(this.error)}</div></div>`;\n      let head = `<b>${p ? \"Book your stay\" : \"Loading\"}</b>`;\n      if (q && q.available && q.total != null) {\n        const n = nights(s.arrival, s.departure);\n        head = `<b>${money(q.total)}</b><span>total for ${n} night${n === 1 ? \"\" : \"s\"}</span>${q.avg_nightly ? `<small>About ${money(q.avg_nightly)} a night before fees and taxes</small>` : \"\"}`;\n      }\n      let cta = \"Check availability\", disabled = false;\n      if (s.arrival && s.departure) {\n        if (q && q.loading) { cta = '<span class=\"spin\"></span>'; disabled = true; }\n        else if (q && q.available) cta = \"Reserve\";\n        else { cta = \"Choose other dates\"; }\n      }\n      return `\n        <div class=\"pcard\">\n          <div class=\"head\">${head}${this.mock ? '&nbsp;<span class=\"demo\">Preview</span>' : \"\"}</div>\n          <div style=\"position:relative\">\n            <div class=\"box\">\n              <div class=\"two\">\n                <button class=\"field\" data-a=\"toggle\" data-v=\"dates\"><span class=\"lbl\">Check-in</span><span class=\"val ${s.arrival ? \"set\" : \"\"}\">${s.arrival ? fmtShort(s.arrival) : \"Add date\"}</span></button>\n                <button class=\"field\" data-a=\"toggle\" data-v=\"dates\"><span class=\"lbl\">Checkout</span><span class=\"val ${s.departure ? \"set\" : \"\"}\">${s.departure ? fmtShort(s.departure) : \"Add date\"}</span></button>\n              </div>\n              <button class=\"field\" data-a=\"toggle\" data-v=\"guests\"><span class=\"lbl\">Guests</span><span class=\"val set\">${this.guestLabel()}</span></button>\n            </div>\n            ${this.open === \"dates\" ? this.calendarHtml() : \"\"}\n            ${this.open === \"guests\" ? this.guestsHtml() : \"\"}\n          </div>\n          <button class=\"btn block\" data-a=\"${q && !q.loading && !q.available && s.departure ? \"toggle\" : \"search\"}\" data-v=\"dates\" ${disabled || !p ? \"disabled\" : \"\"}>${cta}</button>\n          ${q && !q.loading && !q.available && s.departure ? `<div class=\"note\" style=\"color:#8a2f1d\">${esc(q.reason || \"Not available for those dates\")}</div>${this.propertyAltsHtml()}` : \"\"}\n          ${q && q.available ? `<div class=\"note\">You won't be charged yet</div>${this.linesHtml(q)}` : \"\"}\n          ${this.trustHtml()}\n        </div>`;\n    }\n\n    linesHtml(q) {\n      if (!q || !q.available || !q.charges) return \"\";\n      return `<div class=\"lines\">${q.charges.map((c) => `<div><span>${esc(c.label)}</span><span>${money(c.amount, c.amount % 1 !== 0)}</span></div>`).join(\"\")}\n        <div class=\"tot\"><span>Total</span><span>${money(q.total, true)}</span></div>\n        ${q.security_deposit ? `<div class=\"sub\"><span>Refundable deposit</span><span>${money(q.security_deposit)}</span></div>` : \"\"}</div>`;\n    }\n\n    trustHtml(compact) {\n      const t = this.trust, bits = [];\n      if (t.rating && !compact) bits.push(`<span>${ICON_STAR}<b>${esc(t.rating)}</b>${t.reviews ? ` (${esc(t.reviews)} reviews)` : \"\"}</span>`);\n      if (t.direct) bits.push(`<span>${ICON_TAG}${esc(t.direct)}</span>`);\n      if (t.policy) bits.push(`<span>${ICON_SHIELD}${esc(t.policy)}</span>`);\n      if (t.phone) bits.push(`<span>${ICON_PHONE}Questions? <a href=\"tel:${esc(t.phone.replace(/[^\\d+]/g, \"\"))}\">${esc(t.phone)}</a></span>`);\n      return bits.length ? `<div class=\"trustrow\">${bits.join(\"\")}</div>` : \"\";\n    }\n\n    altLabel(a) {\n      return `${fmtShort(a.arrival)} to ${fmtShort(a.departure)}`;\n    }\n\n    propertyAltsHtml() {\n      const A = this.alts;\n      if (!A) return \"\";\n      if (A.loading) return `<div class=\"alts\"><p class=\"sub\">Checking nearby dates...</p></div>`;\n      const dates = A.dates.slice(0, 3), homes = A.homes;\n      if (!dates.length && !homes.length) return \"\";\n      return `<div class=\"alts\">\n        ${dates.length ? `<h4>Open nearby</h4>${dates.map((a) => `<button class=\"alt\" data-a=\"alt\" data-v=\"${a.arrival}|${a.departure}\"><span>${this.altLabel(a)}<small>${Math.abs(a.shift)} day${Math.abs(a.shift) === 1 ? \"\" : \"s\"} ${a.shift > 0 ? \"later\" : \"earlier\"}</small></span><b>${money(a.total)}</b></button>`).join(\"\")}` : \"\"}\n        ${homes.length ? `<h4 style=\"margin-top:14px\">Other homes open your dates</h4>${homes.map((r) => `<${r.property.url ? `a href=\"${esc(r.property.url)}${location.search}\"` : \"div\"} class=\"alt\" style=\"text-decoration:none;color:inherit\"><span>${esc(r.property.name)}<small>Sleeps ${r.property.max_guests || \"\"}</small></span><b>${money(r.total)}</b></${r.property.url ? \"a\" : \"div\"}>`).join(\"\")}` : \"\"}\n      </div>`;\n    }\n\n    dateChipsHtml() {\n      const A = this.alts;\n      if (!A || A.loading) return `<p style=\"margin-top:8px\">Checking nearby dates...</p>`;\n      const groups = {};\n      for (const a of A.dates) { const k = `${a.arrival}|${a.departure}`; (groups[k] = groups[k] || { a, n: 0, min: Infinity }); groups[k].n++; groups[k].min = Math.min(groups[k].min, a.total || Infinity); }\n      const list = Object.values(groups).sort((x, y) => Math.abs(x.a.shift) - Math.abs(y.a.shift)).slice(0, 4);\n      if (!list.length) return `<p style=\"margin-top:8px\">Try different dates, or fewer guests.</p>`;\n      return `<p style=\"margin-top:8px\">These nearby dates have openings:</p><div class=\"chips\">${list.map((g) => `<button class=\"chip\" data-a=\"alt\" data-v=\"${g.a.arrival}|${g.a.departure}\">${this.altLabel(g.a)}<small>${g.n} home${g.n === 1 ? \"\" : \"s\"}${isFinite(g.min) ? ` from ${money(g.min)}` : \"\"}</small></button>`).join(\"\")}</div>`;\n    }\n\n    calendarHtml() {\n      const m1 = this.viewMonth, d = parse(m1); d.setUTCMonth(d.getUTCMonth() + 1); const m2 = ymd(d);\n      const canBack = m1 > todayStr().slice(0, 7) + \"-01\";\n      const s = this.s;\n      const n = s.arrival && s.departure ? nights(s.arrival, s.departure) : 0;\n      return `\n        <div class=\"pop dates\" role=\"dialog\" aria-label=\"Choose dates\">\n          <div class=\"cal-head\">\n            <button class=\"cal-nav\" data-a=\"month\" data-v=\"-1\" ${canBack ? \"\" : \"disabled\"} aria-label=\"Previous month\">&#8249;</button>\n            <span class=\"sub\">${s.arrival && !s.departure ? \"Now pick your checkout date\" : \"Pick your check-in date\"}</span>\n            <button class=\"cal-nav\" data-a=\"month\" data-v=\"1\" aria-label=\"Next month\">&#8250;</button>\n          </div>\n          <div class=\"months\"><div>${this.monthHtml(m1)}</div><div class=\"m2\">${this.monthHtml(m2)}</div></div>\n          <div class=\"cal-foot\"><span>${n ? `${n} night${n === 1 ? \"\" : \"s\"}` : s.arrival && this.minFor(s.arrival) > 1 ? `${this.minFor(s.arrival)} night minimum from ${fmtShort(s.arrival)}` : this.blocked.size ? \"Crossed out dates are booked\" : \"\"}</span>\n            <span style=\"display:flex;gap:16px;align-items:center\"><button class=\"link\" data-a=\"clear\">Clear</button><button class=\"btn\" data-a=\"done\">Done</button></span></div>\n        </div>`;\n    }\n\n    monthHtml(first) {\n      const d0 = parse(first), y = d0.getUTCFullYear(), m = d0.getUTCMonth();\n      const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();\n      const lead = d0.getUTCDay();\n      const t = todayStr(), s = this.s;\n      const picking = s.arrival && !s.departure;\n      let cells = [\"S\",\"M\",\"T\",\"W\",\"T\",\"F\",\"S\"].map((x) => `<div class=\"dow\">${x}</div>`).join(\"\") + \"<div></div>\".repeat(lead);\n      for (let i = 1; i <= days; i++) {\n        const ds = `${y}-${pad(m + 1)}-${pad(i)}`;\n        const blocked = this.blocked.has(ds);\n        let disabled = ds < t;\n        if (!disabled && picking) {\n          if (ds <= s.arrival) disabled = ds < s.arrival && blocked;\n          else if (this.rangeHasBlocked(s.arrival, ds)) disabled = blocked; // past a booked stretch: can start a new check-in\n          else disabled = nights(s.arrival, ds) < this.minFor(s.arrival);\n        } else if (!disabled) disabled = blocked;\n        const cls = [\"day\"];\n        if (blocked) cls.push(\"blocked\");\n        if (s.arrival === ds) { cls.push(\"start\"); if (s.departure) cls.push(\"has-end\"); }\n        if (s.departure === ds) cls.push(\"end\");\n        if (s.arrival && s.departure && ds > s.arrival && ds < s.departure) cls.push(\"in\");\n        const rate = this.rates[ds] && this.rates[ds].r;\n        if (this.single && Object.keys(this.rates).length) cls.push(\"pr\");\n        const showRate = rate && !blocked && !(picking && ds > s.arrival);\n        cells += `<button class=\"${cls.join(\" \")}\" data-a=\"day\" data-v=\"${ds}\" ${disabled ? \"disabled\" : \"\"} aria-label=\"${MONTHS[m]} ${i}${blocked ? \", booked\" : \"\"}${rate ? `, ${money(rate)} a night` : \"\"}\">${i}${cls.includes(\"pr\") ? `<span class=\"p\">${showRate ? money(rate) : \"&nbsp;\"}</span>` : \"\"}</button>`;\n      }\n      return `<div class=\"mname\">${MONTHS[m]} ${y}</div><div class=\"grid\">${cells}</div>`;\n    }\n\n    guestsHtml() {\n      const s = this.s, max = this.single && this.prop ? this.prop.max_guests || 99 : 99, full = s.adults + s.children >= max;\n      const row = (k, label, sub, min, cap) => `\n        <div class=\"row\"><div>${label}<small>${sub}</small></div>\n          <div class=\"step\"><button data-a=\"dec\" data-v=\"${k}\" ${s[k] <= min ? \"disabled\" : \"\"} aria-label=\"Fewer ${label}\">&minus;</button>\n          <span>${s[k]}</span><button data-a=\"inc\" data-v=\"${k}\" ${cap ? \"disabled\" : \"\"} aria-label=\"More ${label}\">+</button></div></div>`;\n      return `\n        <div class=\"pop guests\" role=\"dialog\" aria-label=\"Guests\">\n          ${row(\"adults\", \"Adults\", \"Ages 13 and up\", 1, full)}\n          ${row(\"children\", \"Children\", \"Ages 2 to 12\", 0, full)}\n          ${this.maxPets > 0 ? row(\"pets\", \"Pets\", \"Where the home allows\", 0, s.pets >= this.maxPets) : \"\"}\n          ${this.single && max < 99 ? `<p class=\"sub\" style=\"margin-top:6px\">This home sleeps up to ${max}.</p>` : \"\"}\n          <div style=\"display:flex;justify-content:flex-end;margin-top:8px\"><button class=\"btn\" data-a=\"done\">Done</button></div>\n        </div>`;\n    }\n  }\n\n  function loadFonts() {\n    if (document.querySelector(\"link[data-bng-fonts]\")) return;\n    const l = document.createElement(\"link\");\n    l.rel = \"stylesheet\"; l.dataset.bngFonts = \"\";\n    l.href = \"https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,600;9..40,700&family=DM+Serif+Display&display=swap\";\n    document.head.appendChild(l);\n  }\n\n  function boot() {\n    document.querySelectorAll(\"[data-bng-booking]\").forEach((el) => { if (!el.__bng) el.__bng = new BngBooking(el); });\n  }\n  if (document.readyState === \"loading\") document.addEventListener(\"DOMContentLoaded\", boot); else boot();\n  window.BngBooking = { mount: boot };\n})();\n";

const OR_BASE = "https://api.ownerrez.com/v2";
const UA = "BNG Booking Widget/1.0";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    try {
      if (url.pathname === "/widget.js") {
        return new Response(WIDGET_JS, {
          headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "public, max-age=300", ...cors },
        });
      }
      if (url.pathname === "/api/properties" && request.method === "GET") {
        const props = await propertiesInScope(env, ctx, url.searchParams.get("scope"));
        return json({ properties: props.map(publicProperty) }, cors, 300);
      }
      if (url.pathname === "/api/calendar" && request.method === "GET") {
        const id = Number(url.searchParams.get("property_id"));
        await assertInScope(env, ctx, url.searchParams.get("scope"), id);
        const [blocked, rates] = await Promise.all([blockedNights(env, ctx, id), nightlyRates(env, ctx, id)]);
        return json({ blocked, rates }, cors, 120);
      }
      if (url.pathname === "/api/search" && request.method === "GET") {
        const stay = readStay(Object.fromEntries(url.searchParams));
        const props = await propertiesInScope(env, ctx, url.searchParams.get("scope"));
        const results = await mapLimit(props, 5, async (p) => {
          if (stay.adults + stay.children > (p.max_guests || 99)) {
            return { property: publicProperty(p), available: false, reason: `Sleeps up to ${p.max_guests}` };
          }
          const q = await priceQuote(env, p.id, stay);
          return { property: publicProperty(p), ...q };
        });
        results.sort((a, b) => (b.available - a.available) || ((a.total ?? 1e12) - (b.total ?? 1e12)));
        return json({ stay, results }, cors, 60);
      }
      if (url.pathname === "/api/alternatives" && request.method === "GET") {
        const stay = readStay(Object.fromEntries(url.searchParams));
        const props = await propertiesInScope(env, ctx, url.searchParams.get("scope"));
        return json({ alternatives: await findAlternatives(env, ctx, props, stay) }, cors, 120);
      }
      if (url.pathname === "/api/quote" && request.method === "POST") {
        const body = await request.json();
        const stay = readStay(body);
        await assertInScope(env, ctx, body.scope, Number(body.property_id));
        return json(await priceQuote(env, Number(body.property_id), stay), cors);
      }
      if (url.pathname === "/api/book" && request.method === "POST") {
        const body = await request.json();
        const stay = readStay(body);
        const propertyId = Number(body.property_id);
        await assertInScope(env, ctx, body.scope, propertyId);
        const g = body.guest || {};
        if (!g.first_name || !g.last_name || !validEmail(g.email)) throw new HttpError(400, "Please add your name and a valid email.");

        const guest = await orFetch(env, "/guests", {
          method: "POST",
          body: {
            first_name: clean(g.first_name), last_name: clean(g.last_name),
            email_addresses: [{ address: clean(g.email), is_default: true }],
            ...(g.phone ? { phones: [{ number: clean(g.phone), is_default: true }] } : {}),
          },
        });

        const quote = await orFetch(env, "/quotes", {
          method: "POST",
          body: {
            guest_id: guest.id, property_id: propertyId,
            arrival: stay.arrival, departure: stay.departure,
            adults: stay.adults, children: stay.children, pets: stay.pets,
            hold_dates: true,
            redirect_after_booking_url: env.THANK_YOU_URL || undefined,
            ...(stay.discount_code ? { discount_code: stay.discount_code } : {}),
          },
        });
        const link = quote.payment_form || quote.payment_form_url;
        if (!link) throw new HttpError(502, "OwnerRez did not return a checkout link.");
        return json({ checkout_url: link, quote_id: quote.id }, cors);
      }
      if (url.pathname === "/api/debug" && env.DEBUG === "true") {
        // Shows the raw OwnerRez answers so field names can be checked against your account.
        const id = Number(url.searchParams.get("property_id"));
        const stay = readStay(Object.fromEntries(url.searchParams));
        const property = id ? await orFetch(env, `/properties/${id}`) : null;
        let quote = null;
        if (id && stay.arrival) {
          quote = await orFetch(env, "/quotes", { method: "POST", body: testQuoteBody(env, id, stay) }).catch((e) => ({ error: e.message, details: e.details }));
        }
        const spotrates = id ? await orFetch(env, `/spotrates?property_id=${id}&start_date=${today()}&end_date=${addDays(today(), 14)}`).catch((e) => ({ error: e.message })) : null;
        return json({ property, quote, spotrates }, cors);
      }
      return json({ error: "Not found" }, cors, 0, 404);
    } catch (err) {
      const status = err instanceof HttpError ? err.status : 500;
      if (status === 500) console.error(err);
      return json({ error: err instanceof HttpError ? err.message : "Something went wrong. Please try again." }, cors, 0, status);
    }
  },
};

// ---------- OwnerRez ----------

async function orFetch(env, path, { method = "GET", body } = {}) {
  const res = await fetch(OR_BASE + path, {
    method,
    headers: {
      authorization: "Basic " + btoa(`${env.OWNERREZ_USER}:${env.OWNERREZ_TOKEN}`),
      "user-agent": UA,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
  if (!res.ok) {
    const msg = firstMessage(data) || `OwnerRez error ${res.status}`;
    const e = new HttpError(res.status === 429 ? 429 : res.status >= 500 ? 502 : 400, msg);
    e.details = data;
    throw e;
  }
  return data;
}

function firstMessage(d) {
  if (!d) return null;
  if (Array.isArray(d.messages) && d.messages.length) return String(d.messages[0]);
  if (d.message) return String(d.message);
  if (d.error) return typeof d.error === "string" ? d.error : firstMessage(d.error);
  if (d.errors) {
    const v = Array.isArray(d.errors) ? d.errors[0] : Object.values(d.errors).flat()[0];
    return v ? String(v.message || v) : null;
  }
  return null;
}

async function listAll(env, path) {
  const items = [];
  let next = path;
  for (let i = 0; next && i < 20; i++) {
    const page = await orFetch(env, next);
    items.push(...(page.items || []));
    next = page.next_page_url ? page.next_page_url.replace(/^https?:\/\/[^/]+\/v2/, "") : null;
  }
  return items;
}

async function allProperties(env, ctx) {
  const cache = caches.default;
  const key = new Request("https://cache.internal/bng/properties");
  const hit = await cache.match(key);
  if (hit) return hit.json();
  const items = (await listAll(env, "/properties?active=true&limit=100")).filter((p) => p.active !== false && !p.is_snoozed);
  const exclude = csvIds(env.EXCLUDE_PROPERTY_IDS);
  const list = items.filter((p) => !exclude.has(Number(p.id))).map(normalizeProperty);
  ctx.waitUntil(cache.put(key, new Response(JSON.stringify(list), { headers: { "cache-control": "max-age=900" } })));
  return list;
}

function normalizeProperty(p) {
  const addr = p.address || {};
  return {
    id: Number(p.id),
    name: p.public_name || p.name,
    city: addr.city || null,
    state: addr.state || addr.province || null,
    bedrooms: p.bedrooms ?? null,
    bathrooms: p.bathrooms ?? p.bathrooms_full ?? null,
    max_guests: p.max_guests ?? p.max_occupancy ?? p.sleeps ?? null,
    max_pets: p.max_pets ?? null,
    photo: p.thumbnail_url_large || p.thumbnail_url_medium || p.thumbnail_url || null,
    url: p.public_url || null,
  };
}

function publicProperty(p) {
  return p; // already trimmed to public fields
}

// Scope: "all", "property:123", "ids:1,2,3", or "collection:red-arrow"
async function propertiesInScope(env, ctx, scope = "all") {
  const all = await allProperties(env, ctx);
  const s = String(scope || "all").trim();
  if (s === "all") return all;
  const [kind, value = ""] = s.split(":");
  let ids;
  if (kind === "property" || kind === "ids") ids = csvIds(value);
  else if (kind === "collection") {
    const collections = safeJson(env.COLLECTIONS, {});
    const entry = collections[value];
    if (!entry) throw new HttpError(400, `Unknown collection "${value}"`);
    ids = csvIds((Array.isArray(entry) ? entry : entry.ids || []).join(","));
  } else throw new HttpError(400, "Unknown scope");
  return all.filter((p) => ids.has(p.id));
}

async function assertInScope(env, ctx, scope, id) {
  if (!id) throw new HttpError(400, "Missing property");
  const list = await propertiesInScope(env, ctx, scope);
  if (!list.some((p) => p.id === id)) throw new HttpError(403, "That property is not bookable here.");
}

function testQuoteBody(env, propertyId, stay) {
  return {
    guest_id: Number(env.SHOPPER_GUEST_ID) || undefined,
    property_id: propertyId,
    arrival: stay.arrival, departure: stay.departure,
    adults: stay.adults, children: stay.children, pets: stay.pets,
    test: true, // prices and validates without saving anything
    ...(stay.discount_code ? { discount_code: stay.discount_code } : {}),
  };
}

async function priceQuote(env, propertyId, stay) {
  try {
    const q = await orFetch(env, "/quotes", { method: "POST", body: testQuoteBody(env, propertyId, stay) });
    return { available: true, ...normalizeQuote(q, stay) };
  } catch (e) {
    if (e instanceof HttpError && e.status === 400) return { available: false, reason: friendlyReason(e.message) };
    throw e;
  }
}

function normalizeQuote(q, stay) {
  const charges = (q.charges || q.line_items || []).map((c) => ({
    label: c.description || c.name || c.type || "Charge",
    amount: num(c.amount ?? c.total ?? c.value),
    type: (c.type || "").toLowerCase(),
  })).filter((c) => c.amount !== null && c.amount !== 0);

  let total = num(q.total ?? q.total_amount ?? q.total_owed ?? q.grand_total);
  if (total === null && charges.length) total = round2(charges.reduce((s, c) => s + c.amount, 0));
  const nights = nightsBetween(stay.arrival, stay.departure);
  const rent = charges.filter((c) => /rent|nightly|accommodation/.test(c.type + " " + c.label.toLowerCase()));
  const rentTotal = rent.length ? rent.reduce((s, c) => s + c.amount, 0) : null;
  return {
    total,
    nights,
    avg_nightly: rentTotal !== null && nights ? round2(rentTotal / nights) : total !== null && nights ? round2(total / nights) : null,
    charges,
    security_deposit: num(q.security_deposit_amount ?? q.security_deposit),
  };
}

function friendlyReason(msg = "") {
  const m = msg.toLowerCase();
  if (/minimum|min(imum)? (stay|night)/.test(m)) return msg;
  if (/not available|unavailable|booked|blocked|conflict|overlap/.test(m)) return "Booked for those dates";
  if (/max|occupancy|guests/.test(m)) return msg;
  if (/pet/.test(m)) return "Pets not allowed";
  return msg || "Not available";
}

// Booked and blocked nights for the next 18 months, for the date picker.
async function blockedNights(env, ctx, propertyId) {
  return cached(ctx, `blocked/${propertyId}`, 120, async () => {
    const from = addDays(today(), -60);
    const to = addDays(today(), 540);
    const items = await listAll(env, `/bookings?property_ids=${propertyId}&from=${from}&to=${to}&status=active&limit=100`);
    const nights = new Set();
    for (const b of items) {
      if (/cancel/i.test(b.status || "")) continue;
      if (!b.arrival || !b.departure) continue;
      for (let d = b.arrival; d < b.departure; d = addDays(d, 1)) nights.add(d);
    }
    return [...nights].sort();
  });
}

// Nightly rate and minimum stay per date, from OwnerRez spot rates. Returns {} if unavailable.
// Shape returned to the widget: { "2027-06-10": { r: 289, m: 2 }, ... }
async function nightlyRates(env, ctx, propertyId) {
  return cached(ctx, `rates/${propertyId}`, 900, async () => {
    try {
      const data = await orFetch(env, `/spotrates?property_id=${propertyId}&start_date=${today()}&end_date=${addDays(today(), 365)}`);
      const list = Array.isArray(data) ? data : data.items || data.rates || [];
      const out = {};
      for (const x of list) {
        const date = String(x.date || x.start_date || "").slice(0, 10);
        if (!isDate(date)) continue;
        const r = num(x.amount ?? x.rate ?? x.nightly_rate);
        const m = num(x.min_nights ?? x.minimum_nights ?? x.min_stay);
        const end = String(x.end_date || date).slice(0, 10);
        for (let d = date; d <= end && d <= addDays(today(), 365); d = addDays(d, 1)) out[d] = { ...(r ? { r: Math.round(r) } : {}), ...(m ? { m } : {}) };
      }
      return out;
    } catch (e) {
      console.warn("spot rates unavailable", e.message);
      return {};
    }
  });
}

// When the requested dates don't work, find the closest stays of the same length that do.
async function findAlternatives(env, ctx, props, stay) {
  const n = nightsBetween(stay.arrival, stay.departure);
  const shifts = [1, -1, 2, -2, 3, -3, 7, -7, 4, -4, 5, -5, 6, -6, 14, -14];
  const fits = (p) => stay.adults + stay.children <= (p.max_guests || 99);
  const candidates = [];
  await mapLimit(props.filter(fits), 5, async (p) => {
    const blocked = new Set(await blockedNights(env, ctx, p.id));
    for (const s of shifts) {
      const a = addDays(stay.arrival, s);
      if (a < today()) continue;
      let free = true;
      for (let k = 0; k < n; k++) if (blocked.has(addDays(a, k))) { free = false; break; }
      if (free) { candidates.push({ p, a, s }); break; } // nearest open window per home
    }
  });
  candidates.sort((x, y) => Math.abs(x.s) - Math.abs(y.s) || x.s - y.s);
  const out = [];
  for (const c of candidates.slice(0, 8)) {
    if (out.length >= 6) break;
    const alt = { ...stay, arrival: c.a, departure: addDays(c.a, n) };
    const q = await priceQuote(env, c.p.id, alt);
    if (q.available) out.push({ property: c.p, arrival: alt.arrival, departure: alt.departure, shift: c.s, total: q.total, avg_nightly: q.avg_nightly });
  }
  return out;
}

async function cached(ctx, name, seconds, fn) {
  const cache = caches.default;
  const key = new Request(`https://cache.internal/bng/${name}`);
  const hit = await cache.match(key);
  if (hit) return hit.json();
  const value = await fn();
  ctx.waitUntil(cache.put(key, new Response(JSON.stringify(value), { headers: { "cache-control": `max-age=${seconds}` } })));
  return value;
}

// ---------- helpers ----------

class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }

function readStay(src) {
  const arrival = String(src.arrival || "");
  const departure = String(src.departure || "");
  if (!isDate(arrival) || !isDate(departure) || departure <= arrival) throw new HttpError(400, "Pick a check-in and check-out date.");
  if (arrival < today()) throw new HttpError(400, "Check-in can't be in the past.");
  const int = (v, max) => Math.max(0, Math.min(max, parseInt(v, 10) || 0));
  return {
    arrival, departure,
    adults: Math.max(1, int(src.adults ?? 2, 50)),
    children: int(src.children, 50),
    pets: int(src.pets, 10),
    discount_code: src.discount_code ? clean(src.discount_code).slice(0, 40) : undefined,
  };
}

function corsHeaders(request, env) {
  const origin = request.headers.get("origin") || "";
  const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const ok = allowed.includes("*") || allowed.includes(origin);
  return {
    ...(ok ? { "access-control-allow-origin": origin } : {}),
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "content-type",
    vary: "origin",
  };
}

function json(data, cors, maxAge = 0, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": maxAge ? `public, max-age=${maxAge}` : "no-store", ...cors },
  });
}

async function mapLimit(list, limit, fn) {
  const out = new Array(list.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(limit, list.length) }, async () => {
    while (i < list.length) { const n = i++; out[n] = await fn(list[n]); }
  }));
  return out;
}

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const today = () => new Date().toISOString().slice(0, 10);
const addDays = (s, n) => { const d = new Date(s + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const nightsBetween = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);
const num = (v) => (v === null || v === undefined || v === "" || isNaN(Number(v)) ? null : Number(v));
const round2 = (n) => Math.round(n * 100) / 100;
const clean = (s) => String(s || "").trim().slice(0, 200);
const validEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || ""));
const csvIds = (s) => new Set(String(s || "").split(",").map((x) => Number(x.trim())).filter(Boolean));
const safeJson = (s, d) => { try { return s ? JSON.parse(s) : d; } catch { return d; } };
