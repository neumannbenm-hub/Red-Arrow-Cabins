/*! Book N' Gather booking widget. Embed:
  <div data-bng-booking data-api="https://bng-booking.YOURNAME.workers.dev" data-scope="all"></div>
  <script src="https://bng-booking.YOURNAME.workers.dev/widget.js" defer></script>
*/
(function () {
  "use strict";
  if (window.__bngBookingLoaded) return;
  window.__bngBookingLoaded = true;

  // ---------- date utils (all dates are YYYY-MM-DD strings) ----------
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  const parse = (s) => new Date(s + "T00:00:00Z");
  const addDays = (s, n) => { const d = parse(s); d.setUTCDate(d.getUTCDate() + n); return ymd(d); };
  const todayStr = () => { const n = new Date(); return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`; };
  const nights = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
  const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const MON = MONTHS.map((m) => m.slice(0, 3));
  const fmtShort = (s) => { const d = parse(s); return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}`; };
  const money = (n, cents) => n == null ? "" : "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- styles ----------
  const CSS = `
  :host{all:initial;display:block;
    --accent:#2f5d62;--accent-ink:#fff;--ink:#1d2a33;--muted:#6b7680;--line:#e6e1d8;--bg:#fff;--soft:#f7f3ec;--gold:#c49a5b;
    --radius:16px;--font:"DM Sans",system-ui,-apple-system,"Segoe UI",sans-serif;--heading:"DM Serif Display",Georgia,serif;
    font-family:var(--font);color:var(--ink);font-size:15px;line-height:1.45;-webkit-font-smoothing:antialiased}
  *{box-sizing:border-box;margin:0;font-family:inherit}
  button{cursor:pointer;border:0;background:none;color:inherit;font:inherit}
  button:focus-visible,input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
  .wrap{position:relative}
  /* search bar */
  .bar{display:grid;grid-template-columns:1.6fr 1fr auto;align-items:stretch;background:var(--bg);border:1px solid var(--line);border-radius:999px;box-shadow:0 10px 30px -12px rgba(29,42,51,.25);padding:6px}
  .field{display:flex;flex-direction:column;justify-content:center;text-align:left;padding:8px 22px;border-radius:999px;min-width:0;transition:background .15s}
  .field:hover,.field[aria-expanded=true]{background:var(--soft)}
  .field+.field{border-left:1px solid var(--line)}
  .field[aria-expanded=true]+.field,.field:hover+.field{border-left-color:transparent}
  .lbl{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ink)}
  .val{font-size:15px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .val.set{color:var(--ink)}
  .go{background:var(--accent);color:var(--accent-ink);border-radius:999px;padding:0 28px;font-weight:600;display:flex;align-items:center;gap:8px;transition:transform .1s,filter .15s}
  .go:hover{filter:brightness(1.08)} .go:active{transform:scale(.98)}
  .go svg{width:18px;height:18px}
  /* popovers */
  .pop{position:absolute;z-index:30;top:calc(100% + 10px);background:var(--bg);border:1px solid var(--line);border-radius:22px;box-shadow:0 24px 60px -20px rgba(29,42,51,.35);padding:22px;animation:in .16s ease-out}
  @keyframes in{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
  .pop.dates{left:0;width:min(700px,100%)}
  .pop.guests{right:0;width:330px}
  .cal-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
  .cal-nav{width:34px;height:34px;border-radius:50%;display:grid;place-items:center}
  .cal-nav:hover{background:var(--soft)} .cal-nav:disabled{opacity:.25;cursor:default;background:none}
  .months{display:grid;grid-template-columns:1fr 1fr;gap:28px}
  .mname{text-align:center;font-weight:600;margin-bottom:8px}
  .grid{display:grid;grid-template-columns:repeat(7,1fr);row-gap:2px}
  .dow{font-size:11px;color:var(--muted);text-align:center;padding:4px 0;font-weight:600}
  .day{aspect-ratio:1;display:grid;place-items:center;font-size:14px;border-radius:50%;position:relative;max-height:44px}
  .day:not(:disabled):hover{box-shadow:inset 0 0 0 1.5px var(--ink)}
  .day:disabled{color:#c3c8cc;cursor:default}
  .day.blocked{text-decoration:line-through}
  .day.in{background:var(--soft);border-radius:0}
  .day.start,.day.end{background:var(--ink);color:#fff;border-radius:50%}
  .day.start.has-end{border-radius:50% 0 0 50%;box-shadow:none}
  .day.end{border-radius:0 50% 50% 0}
  .day.start.end{border-radius:50%}
  .cal-foot{display:flex;justify-content:space-between;align-items:center;margin-top:14px;font-size:13px;color:var(--muted)}
  .link{text-decoration:underline;font-weight:600;color:var(--ink)}
  .row{display:flex;align-items:center;justify-content:space-between;padding:14px 0}
  .row+.row{border-top:1px solid var(--line)}
  .row small{display:block;color:var(--muted);font-size:13px}
  .step{display:flex;align-items:center;gap:14px}
  .step button{width:34px;height:34px;border-radius:50%;border:1px solid #b9c0c6;display:grid;place-items:center;font-size:18px;line-height:1}
  .step button:disabled{opacity:.3;cursor:default}
  .step span{min-width:16px;text-align:center;font-variant-numeric:tabular-nums}
  /* results */
  .meta{display:flex;justify-content:space-between;align-items:baseline;margin:28px 4px 14px;gap:12px;flex-wrap:wrap}
  .meta h3{font-family:var(--heading);font-weight:400;font-size:26px}
  .meta p{color:var(--muted);font-size:14px}
  .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:22px}
  .card{background:var(--bg);border-radius:var(--radius);overflow:hidden;border:1px solid var(--line);display:flex;flex-direction:column;transition:transform .2s,box-shadow .2s}
  .card:hover{transform:translateY(-3px);box-shadow:0 18px 40px -20px rgba(29,42,51,.35)}
  .photo{aspect-ratio:4/3;background:linear-gradient(135deg,#d8e3e2,#f1e7d6);background-size:cover;background-position:center;position:relative}
  .photo .tag{position:absolute;top:12px;left:12px;background:rgba(255,255,255,.92);border-radius:999px;padding:4px 10px;font-size:12px;font-weight:600}
  .photo .ph{position:absolute;inset:0;display:grid;place-items:center;font-family:var(--heading);font-size:22px;color:rgba(29,42,51,.35);padding:20px;text-align:center}
  .body{padding:16px 18px 18px;display:flex;flex-direction:column;gap:4px;flex:1}
  .name{font-family:var(--heading);font-size:21px;line-height:1.15}
  .sub{color:var(--muted);font-size:13.5px}
  .price{margin-top:auto;padding-top:12px;display:flex;align-items:flex-end;justify-content:space-between;gap:10px}
  .price b{font-size:18px} .price small{display:block;color:var(--muted);font-size:12.5px}
  .btn{background:var(--accent);color:var(--accent-ink);border-radius:999px;padding:10px 18px;font-weight:600;font-size:14px;white-space:nowrap}
  .btn:hover{filter:brightness(1.08)}
  .btn.block{width:100%;padding:14px;font-size:16px}
  .btn:disabled{opacity:.5;cursor:default}
  .ghost{border:1px solid var(--ink);border-radius:999px;padding:9px 16px;font-weight:600;font-size:14px}
  .unavail{margin-top:18px;color:var(--muted);font-size:14px;text-align:center}
  .skel{background:linear-gradient(90deg,#f1ede6 25%,#f8f5f0 50%,#f1ede6 75%);background-size:200% 100%;animation:sh 1.2s infinite;border-radius:var(--radius);height:340px}
  @keyframes sh{to{background-position:-200% 0}}
  .empty{text-align:center;padding:40px 20px;color:var(--muted)}
  .err{background:#fdf1ee;color:#8a2f1d;border-radius:12px;padding:12px 16px;margin-top:16px;font-size:14px}
  /* single property card */
  .pcard{background:var(--bg);border:1px solid var(--line);border-radius:22px;box-shadow:0 16px 40px -20px rgba(29,42,51,.3);padding:24px;max-width:420px}
  .pcard .head{display:flex;align-items:baseline;gap:6px;margin-bottom:16px}
  .pcard .head b{font-size:24px;font-family:var(--heading);font-weight:400}
  .pcard .head span{color:var(--muted)}
  .box{border:1px solid #b9c0c6;border-radius:14px;overflow:hidden;margin-bottom:14px}
  .box .two{display:grid;grid-template-columns:1fr 1fr}
  .box .field{border-radius:0;padding:10px 14px}
  .box .two .field+.field{border-left:1px solid #b9c0c6}
  .box>.field{border-top:1px solid #b9c0c6;width:100%}
  .pcard .pop.dates{right:-24px;left:auto;width:min(680px,calc(100vw - 24px))}
  .pcard .pop.guests{left:0;right:0;width:auto}
  .lines{margin-top:16px;display:flex;flex-direction:column;gap:10px;font-size:15px}
  .lines div{display:flex;justify-content:space-between;gap:12px}
  .lines .tot{border-top:1px solid var(--line);padding-top:14px;font-weight:700}
  .note{text-align:center;color:var(--muted);font-size:13px;margin-top:10px}
  /* drawer */
  .scrim{position:fixed;inset:0;background:rgba(20,28,34,.45);z-index:2147483000;display:flex;justify-content:flex-end;animation:fade .2s}
  @keyframes fade{from{opacity:0}}
  .drawer{background:var(--bg);width:min(460px,100vw);height:100%;overflow:auto;padding:28px;animation:slide .25s ease-out;display:flex;flex-direction:column;gap:18px}
  @keyframes slide{from{transform:translateX(40px);opacity:.6}}
  .drawer h2{font-family:var(--heading);font-weight:400;font-size:28px;line-height:1.1}
  .x{position:absolute;top:18px;right:18px;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-size:22px}
  .x:hover{background:var(--soft)}
  .sum{display:flex;gap:14px;align-items:center;background:var(--soft);border-radius:14px;padding:12px}
  .sum .thumb{width:78px;height:62px;border-radius:10px;background:linear-gradient(135deg,#d8e3e2,#f1e7d6);background-size:cover;background-position:center;flex:none}
  .form{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .form label{display:flex;flex-direction:column;gap:5px;font-size:13px;font-weight:600}
  .form label.full{grid-column:1/-1}
  .form input{border:1px solid #b9c0c6;border-radius:10px;padding:11px 12px;font-size:15px;color:var(--ink);background:#fff;width:100%}
  .trust{display:flex;gap:8px;align-items:flex-start;font-size:13px;color:var(--muted)}
  .trust svg{flex:none;width:16px;height:16px;margin-top:2px;color:var(--accent)}
  .spin{width:18px;height:18px;border:2px solid rgba(255,255,255,.4);border-top-color:#fff;border-radius:50%;animation:rot .7s linear infinite;display:inline-block;vertical-align:-3px}
  @keyframes rot{to{transform:rotate(1turn)}}
  .demo{display:inline-block;background:var(--gold);color:#fff;font-size:11px;font-weight:700;letter-spacing:.06em;border-radius:999px;padding:3px 10px;text-transform:uppercase}
  .day.pr{aspect-ratio:auto;height:50px;max-height:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;border-radius:12px}
  .day .p{font-size:10.5px;color:var(--muted);text-decoration:none}
  .day.pr.start,.day.pr.end{border-radius:12px}.day.pr.start.has-end{border-radius:12px 0 0 12px}.day.pr.end{border-radius:0 12px 12px 0}
  .day.start .p,.day.end .p{color:rgba(255,255,255,.8)}
  .day:disabled .p,.day.blocked .p{visibility:hidden}
  .trustrow{display:flex;flex-wrap:wrap;gap:8px 16px;margin-top:14px;font-size:13px;color:var(--muted)}
  .trustrow span,.trustrow a{display:inline-flex;gap:6px;align-items:center;color:inherit;text-decoration:none}
  .trustrow a{text-decoration:underline}
  .trustrow svg{width:15px;height:15px;flex:none;color:var(--accent)}
  .trustrow .star{color:var(--gold)}
  .trustrow b{color:var(--ink);font-weight:600}
  .alts{margin-top:16px;border-top:1px solid var(--line);padding-top:14px}
  .alts h4{font-size:14px;margin-bottom:2px}
  .alt{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-top:8px;text-align:left;font-size:14px;transition:border-color .15s}
  .alt:hover{border-color:var(--ink)} .alt b{white-space:nowrap} .alt small{display:block;color:var(--muted);font-size:12.5px}
  .chips{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:18px}
  .chip{border:1px solid var(--line);background:var(--bg);border-radius:999px;padding:10px 16px;font-weight:600;font-size:14px;color:var(--ink)}
  .chip:hover{border-color:var(--ink)} .chip small{font-weight:400;color:var(--muted);margin-left:6px}
  .pcard .head{flex-wrap:wrap}
  .pcard .head small{flex-basis:100%;color:var(--muted);font-size:13px}
  @media (max-width:720px){
    .bar{grid-template-columns:1fr 1fr;border-radius:22px;gap:4px}
    .bar .field{border-radius:16px}
    .field+.field{border-left:0}
    .go{grid-column:1/-1;justify-content:center;padding:14px;border-radius:16px}
    .pop.dates,.pop.guests,.pcard .pop.dates{position:fixed;left:8px;right:8px;top:auto;bottom:8px;width:auto;max-height:85vh;overflow:auto}
    .months{grid-template-columns:1fr}
    .months .m2{display:none}
  }`;

  const ICON_SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
  const ICON_LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';
  const ICON_STAR = '<svg viewBox="0 0 24 24" fill="currentColor" class="star"><path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2 6.3 20.3l1.2-6.4L2.8 9.5l6.4-.8z"/></svg>';
  const ICON_TAG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>';
  const ICON_SHIELD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/></svg>';
  const ICON_PHONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>';
  const ICON_CAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';

  // ---------- sample data for preview mode ----------
  // PREVIEW DATA ONLY (local copy for Red Arrow Cabins). The live widget.js served by the worker uses real OwnerRez data.
  const SAMPLE = [
    ["The Acorn Cabin",5,2,"assets/img/acorn-living.webp"],["The Pine Cabin",5,2,"assets/img/pine-exterior.webp"],
    ["The Firefly",5,2,"assets/img/firefly-exterior.webp"],["The Driftwood Cabin",2,1,"assets/img/driftwood-exterior.webp"],
    ["The Hideout Cabin",2,1,"assets/img/hideout-exterior.webp"]
  ].map(([name, sleeps, beds, photo], i) => ({ id: 1000 + i, name, city: "Harbor Country", state: "MI", bedrooms: beds, bathrooms: 1, max_guests: sleeps, photo }));
  // Whole-property listing (linked to the five cabins in OwnerRez): available only when every cabin is, priced as their sum.
  SAMPLE.push({ id: 1005, name: "All 5 Cabins (Whole Property)", city: "Harbor Country", state: "MI", bedrooms: 8, bathrooms: 5, max_guests: 19, max_pets: 4, photo: "assets/img/hero-aerial.webp", whole: true });

  function mockApi(scope) {
    const pick = () => {
      if (!scope || scope === "all") return SAMPLE;
      const [k, v] = scope.split(":");
      if (k === "property" || k === "ids") { const ids = v.split(",").map(Number); return SAMPLE.filter((p) => ids.includes(p.id)); }
      return SAMPLE;
    };
    const quote = (p, s) => {
      if (p.whole) {
        const parts = SAMPLE.filter((c) => !c.whole).map((c) => quote(c, { ...s, adults: 1, children: 0 }));
        const bad = parts.find((q) => !q.available);
        if (bad) return { available: false, reason: bad.reason === "Booked for those dates" ? "One or more cabins are booked for those dates" : bad.reason };
        const n = parts[0].nights, sum = (k) => parts.reduce((t, q) => t + q.charges[k].amount, 0);
        const rate = Math.round(sum(0) / n), clean = sum(1), tax = Math.round(sum(2) * 100) / 100;
        return { available: true, nights: n, avg_nightly: rate, total: rate * n + clean + tax, charges: [{ label: `${money(rate)} x ${n} nights`, amount: rate * n }, { label: "Cleaning fee (5 cabins)", amount: clean }, { label: "Taxes", amount: tax }] };
      }
      const n = nights(s.arrival, s.departure);
      const seed = (p.id * 9301 + parse(s.arrival).getUTCDate() * 49297) % 233280 / 233280;
      if (seed < 0.18) return { available: false, reason: "Booked for those dates" };
      if (n < 2) return { available: false, reason: "2 night minimum" };
      const rate = Math.round(110 + p.max_guests * 28 + seed * 90);
      const clean = 125 + p.max_guests * 10, tax = Math.round((rate * n + clean) * 0.11 * 100) / 100;
      const charges = [{ label: `${money(rate)} x ${n} nights`, amount: rate * n }, { label: "Cleaning fee", amount: clean }, { label: "Taxes", amount: tax }];
      return { available: true, nights: n, avg_nightly: rate, total: rate * n + clean + tax, charges };
    };
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    return {
      properties: async () => { await wait(250); return { properties: pick() }; },
      calendar: async () => {
        await wait(200); const b = []; let d = addDays(todayStr(), 5);
        for (let i = 0; i < 12; i++) { const len = 2 + (i % 4); for (let j = 0; j < len; j++) b.push(addDays(d, j)); d = addDays(d, len + 3 + (i * 7) % 9); }
        const rates = {}; for (let i = 0; i < 300; i++) { const ds = addDays(todayStr(), i), wd = parse(ds).getUTCDay(); rates[ds] = { r: wd === 5 || wd === 6 ? 529 : 389, m: wd === 5 || wd === 6 ? 2 : 1 }; }
        return { blocked: b, rates };
      },
      alternatives: async (s) => {
        await wait(500); const n = nights(s.arrival, s.departure), out = [];
        for (const p of pick()) { for (const sh of [1, -1, 2, 7]) { const a = addDays(s.arrival, sh); if (a < todayStr()) continue; const q = quote(p, { ...s, arrival: a, departure: addDays(a, n) }); if (q.available) { out.push({ property: p, arrival: a, departure: addDays(a, n), shift: sh, total: q.total, avg_nightly: q.avg_nightly }); break; } } if (out.length >= 6) break; }
        return { alternatives: out };
      },
      search: async (s, sc) => { await wait(700); const list = sc && sc !== scope ? SAMPLE : pick(); return { stay: s, results: list.filter((p) => s.adults + s.children <= p.max_guests).map((p) => ({ property: p, ...quote(p, s) })).sort((a, b) => (b.available - a.available) || ((a.total || 1e9) - (b.total || 1e9))) }; },
      quote: async (b) => { await wait(400); return quote(SAMPLE.find((p) => p.id === b.property_id), b); },
      book: async () => { await wait(900); return { checkout_url: null, demo: true }; },
    };
  }

  function realApi(base, scope) {
    const b = base.replace(/\/$/, "");
    const get = async (path, params, sc) => {
      const qs = new URLSearchParams({ ...params, scope: sc || scope });
      const r = await fetch(`${b}${path}?${qs}`);
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Something went wrong");
      return d;
    };
    const post = async (path, body) => {
      const r = await fetch(b + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scope, ...body }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Something went wrong");
      return d;
    };
    return {
      properties: () => get("/api/properties", {}),
      calendar: (id) => get("/api/calendar", { property_id: id }),
      search: (s, sc) => get("/api/search", s, sc),
      alternatives: (s) => get("/api/alternatives", s),
      quote: (body) => post("/api/quote", body),
      book: (body) => post("/api/book", body),
    };
  }

  // ---------- widget ----------
  class BngBooking {
    constructor(host) {
      this.host = host;
      const ds = host.dataset;
      this.scope = (ds.scope || "all").trim();
      this.mock = ds.mock === "true" || !ds.api;
      this.api = this.mock ? mockApi(this.scope) : realApi(ds.api, this.scope);
      this.single = /^property:\d+$/.test(this.scope);
      this.minNights = parseInt(ds.minNights, 10) || 1;
      this.maxPets = ds.maxPets != null ? parseInt(ds.maxPets, 10) : 2;
      this.altScope = ds.altScope || "all";
      this.trust = {
        rating: ds.rating, reviews: ds.reviews, policy: ds.policy, phone: ds.phone,
        direct: ds.directNote === "false" ? null : ds.directNote || "No Airbnb or Vrbo service fees",
      };
      this.rates = {};
      this.alts = null;
      const qp = new URLSearchParams(location.search);
      this.s = {
        arrival: qp.get("arrival") || null, departure: qp.get("departure") || null,
        adults: parseInt(qp.get("adults"), 10) || 2, children: parseInt(qp.get("children"), 10) || 0, pets: parseInt(qp.get("pets"), 10) || 0,
      };
      if (this.s.arrival && this.s.arrival < todayStr()) this.s.arrival = this.s.departure = null;
      this.open = null; // "dates" | "guests"
      this.viewMonth = (this.s.arrival || todayStr()).slice(0, 7) + "-01";
      this.blocked = new Set();
      this.properties = [];
      this.results = null;
      this.loading = false;
      this.error = null;
      this.quote = null;

      this.root = host.attachShadow({ mode: "open" });
      const style = document.createElement("style");
      style.textContent = CSS + this.themeCss(ds);
      this.root.appendChild(style);
      this.el = document.createElement("div");
      this.el.className = "wrap";
      this.root.appendChild(this.el);
      this.el.addEventListener("click", (e) => this.onClick(e));
      document.addEventListener("click", (e) => { if (this.open && !e.composedPath().includes(this.host)) { this.open = null; this.render(); } });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && (this.open || this.drawer)) { this.open = null; this.closeDrawer(); this.render(); } });
      if (ds.loadFonts !== "false") loadFonts();
      this.init();
    }

    themeCss(ds) {
      const map = { accent: "--accent", accentInk: "--accent-ink", ink: "--ink", muted: "--muted", bg: "--bg", soft: "--soft", line: "--line", gold: "--gold", radius: "--radius", font: "--font", headingFont: "--heading" };
      const vars = Object.entries(map).filter(([k]) => ds[k]).map(([k, v]) => `${v}:${ds[k].replace(/[;{}<>]/g, "")}`);
      return vars.length ? `:host{${vars.join(";")}}` : "";
    }

    async init() {
      this.render();
      try {
        const { properties } = await this.api.properties();
        this.properties = properties || [];
        if (this.single) {
          this.prop = this.properties[0];
          if (!this.prop) throw new Error("This home isn't available for online booking.");
          const cal = await this.api.calendar(this.prop.id);
          this.blocked = new Set(cal.blocked || []);
          this.rates = cal.rates || {};
          if (this.s.arrival && this.s.departure) this.fetchQuote();
        } else if (this.s.arrival && this.s.departure) this.search();
      } catch (e) { this.error = e.message; }
      this.render();
    }

    // ---------- actions ----------
    onClick(e) {
      const t = e.target.closest("[data-a]");
      if (!t || t.disabled) return;
      const a = t.dataset.a, v = t.dataset.v;
      if (a === "toggle") { this.open = this.open === v ? null : v; if (v === "dates") this.viewMonth = (this.s.arrival || todayStr()).slice(0, 7) + "-01"; }
      else if (a === "day") this.pickDay(v);
      else if (a === "month") { const d = parse(this.viewMonth); d.setUTCMonth(d.getUTCMonth() + Number(v)); this.viewMonth = ymd(d); }
      else if (a === "clear") { this.s.arrival = this.s.departure = null; this.quote = null; }
      else if (a === "done") this.open = null;
      else if (a === "inc" || a === "dec") {
        const d = a === "inc" ? 1 : -1;
        const max = this.single && this.prop ? this.prop.max_guests || 99 : 99;
        const total = this.s.adults + this.s.children;
        if (d > 0 && v !== "pets" && total >= max) return;
        this.s[v] = Math.max(v === "adults" ? 1 : 0, Math.min(v === "pets" ? this.maxPets : 50, this.s[v] + d));
        if (this.single && this.s.arrival && this.s.departure) this.fetchQuote();
      }
      else if (a === "search") { this.open = null; this.single ? this.reserve() : this.search(); return; }
      else if (a === "reserve") { const r = this.results.find((x) => String(x.property.id) === v); this.openDrawer(r.property, r); return; }
      else if (a === "close") { this.closeDrawer(); return; }
      else if (a === "showAll") this.showUnavailable = true;
      else if (a === "alt") {
        const [arr, dep] = v.split("|");
        this.s.arrival = arr; this.s.departure = dep; this.alts = null;
        this.single ? this.fetchQuote() : this.search();
        return;
      }
      this.render();
    }

    pickDay(d) {
      const s = this.s;
      if (!s.arrival || s.departure || d <= s.arrival) { s.arrival = d; s.departure = null; this.quote = null; }
      else {
        if (this.rangeHasBlocked(s.arrival, d)) { s.arrival = d; s.departure = null; return; }
        if (nights(s.arrival, d) < this.minFor(s.arrival)) return;
        s.departure = d;
        this.open = null;
        if (this.single) this.fetchQuote();
      }
    }

    minFor(d) { return Math.max(this.minNights, (this.rates[d] && this.rates[d].m) || 1); }
    rangeHasBlocked(a, b) { for (let d = a; d < b; d = addDays(d, 1)) if (this.blocked.has(d)) return true; return false; }

    stay() { const { arrival, departure, adults, children, pets } = this.s; return { arrival, departure, adults, children, pets }; }

    syncUrl() {
      try {
        const u = new URL(location.href);
        for (const [k, v] of Object.entries(this.stay())) v ? u.searchParams.set(k, v) : u.searchParams.delete(k);
        history.replaceState(null, "", u);
      } catch (_) {}
    }

    async search() {
      if (!this.s.arrival || !this.s.departure) { this.open = "dates"; this.render(); return; }
      this.loading = true; this.error = null; this.showUnavailable = false; this.render();
      this.syncUrl();
      this.alts = null;
      try { const r = await this.api.search(this.stay()); this.results = r.results || []; }
      catch (e) { this.error = e.message; this.results = null; }
      this.loading = false; this.render();
      if (this.results && !this.results.some((r) => r.available)) this.loadAlternatives();
    }

    async fetchQuote() {
      const token = (this._qt = (this._qt || 0) + 1);
      this.quote = { loading: true }; this.alts = null; this.render();
      try {
        const q = await this.api.quote({ property_id: this.prop.id, ...this.stay() });
        if (token === this._qt) this.quote = q;
      } catch (e) { if (token === this._qt) this.quote = { available: false, reason: e.message }; }
      if (token === this._qt) { this.syncUrl(); this.render(); if (this.quote && !this.quote.available) this.loadAlternatives(); }
    }

    // When the dates don't work: nearby open dates, plus (on a property page) other homes open on these dates
    async loadAlternatives() {
      const token = (this._at = (this._at || 0) + 1);
      const stay = this.stay();
      this.alts = { loading: true }; this.render();
      try {
        const [alt, others] = await Promise.all([
          this.api.alternatives(stay).catch(() => ({ alternatives: [] })),
          this.single ? this.api.search(stay, this.altScope).catch(() => ({ results: [] })) : Promise.resolve({ results: [] }),
        ]);
        if (token !== this._at) return;
        this.alts = {
          dates: alt.alternatives || [],
          homes: (others.results || []).filter((r) => r.available && (!this.prop || r.property.id !== this.prop.id)).slice(0, 3),
        };
      } catch (_) { if (token === this._at) this.alts = null; }
      if (token === this._at) this.render();
    }

    reserve() {
      if (!this.s.arrival || !this.s.departure) { this.open = "dates"; this.render(); return; }
      if (this.quote && this.quote.available) this.openDrawer(this.prop, this.quote);
    }

    // ---------- checkout drawer (rendered in the shadow root, fixed to viewport) ----------
    openDrawer(prop, quote) {
      this.drawer = { prop, quote };
      this.renderDrawer();
    }
    closeDrawer() { this.drawer = null; if (this.drawerEl) { this.drawerEl.remove(); this.drawerEl = null; document.documentElement.style.overflow = this._ov || ""; } }

    renderDrawer() {
      if (!this.drawerEl) {
        this.drawerEl = document.createElement("div");
        this.drawerEl.className = "scrim";
        this.root.appendChild(this.drawerEl);
        this._ov = document.documentElement.style.overflow;
        document.documentElement.style.overflow = "hidden";
        this.drawerEl.addEventListener("click", (e) => { if (e.target === this.drawerEl || e.target.closest("[data-a=close]")) this.closeDrawer(); });
        this.drawerEl.addEventListener("submit", (e) => { e.preventDefault(); this.submitBooking(new FormData(e.target)); });
      }
      const { prop, quote, sending, error, done } = this.drawer;
      const s = this.s;
      const guests = this.guestLabel();
      this.drawerEl.innerHTML = `
        <aside class="drawer" role="dialog" aria-modal="true" aria-label="Reserve ${esc(prop.name)}">
          <button class="x" data-a="close" aria-label="Close">&times;</button>
          <div>${this.mock ? '<span class="demo">Preview</span>' : ""}<h2 style="margin-top:6px">Almost there</h2></div>
          <div class="sum">
            <div class="thumb" style="${prop.photo ? `background-image:url('${esc(prop.photo)}')` : ""}"></div>
            <div><div class="name" style="font-size:18px">${esc(prop.name)}</div>
            <div class="sub">${fmtShort(s.arrival)} to ${fmtShort(s.departure)} &middot; ${guests}</div></div>
          </div>
          ${this.linesHtml(quote)}
          ${done ? `<div class="empty" style="padding:10px 0;color:var(--ink)"><b>Preview only.</b><br>On the live site, this step holds the dates and opens OwnerRez's secure checkout.</div>` : `
          <form class="form" novalidate>
            <label>First name<input name="first_name" autocomplete="given-name" required></label>
            <label>Last name<input name="last_name" autocomplete="family-name" required></label>
            <label class="full">Email<input name="email" type="email" autocomplete="email" required></label>
            <label class="full">Phone<input name="phone" type="tel" autocomplete="tel"></label>
            ${error ? `<div class="err full" style="grid-column:1/-1;margin:0">${esc(error)}</div>` : ""}
            <button class="btn block" style="grid-column:1/-1;margin-top:6px" ${sending ? "disabled" : ""}>${sending ? '<span class="spin"></span>&nbsp; Holding your dates' : "Continue to secure checkout"}</button>
          </form>
          <div class="trust">${ICON_LOCK}<span>We'll hold these dates while you finish. Payment, rental agreement and any deposit are handled on our secure OwnerRez checkout.</span></div>
          ${this.trustHtml(true)}`}
        </aside>`;
      if (!sending && !done) { const f = this.drawerEl.querySelector("input"); f && setTimeout(() => f.focus(), 60); }
    }

    async submitBooking(fd) {
      const g = Object.fromEntries(fd.entries());
      if (!g.first_name || !g.last_name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(g.email || "")) {
        this.drawer.error = "Please add your name and a valid email."; this.renderDrawer(); return;
      }
      this.drawer.sending = true; this.drawer.error = null; this.renderDrawer();
      try {
        const r = await this.api.book({ property_id: this.drawer.prop.id, ...this.stay(), guest: g });
        if (r.checkout_url) { window.location.href = r.checkout_url; return; }
        this.drawer.done = true;
      } catch (e) { this.drawer.error = e.message; }
      this.drawer.sending = false; this.renderDrawer();
    }

    // ---------- rendering ----------
    guestLabel() {
      const s = this.s, g = s.adults + s.children;
      let t = `${g} guest${g === 1 ? "" : "s"}`;
      if (s.pets) t += `, ${s.pets} pet${s.pets === 1 ? "" : "s"}`;
      return t;
    }
    dateLabel() {
      const s = this.s;
      if (s.arrival && s.departure) return `${fmtShort(s.arrival)} to ${fmtShort(s.departure)}`;
      if (s.arrival) return `${fmtShort(s.arrival)} to ...`;
      return "Add dates";
    }

    render() {
      this.el.innerHTML = this.single ? this.propertyHtml() : this.searchHtml();
    }

    searchHtml() {
      const s = this.s;
      return `
        <div style="position:relative">
          <div class="bar" role="search">
            <button class="field" data-a="toggle" data-v="dates" aria-expanded="${this.open === "dates"}">
              <span class="lbl">Dates</span><span class="val ${s.arrival ? "set" : ""}">${this.dateLabel()}</span></button>
            <button class="field" data-a="toggle" data-v="guests" aria-expanded="${this.open === "guests"}">
              <span class="lbl">Guests</span><span class="val set">${this.guestLabel()}</span></button>
            <button class="go" data-a="search">${ICON_SEARCH}<span>Search</span></button>
          </div>
          ${this.open === "dates" ? this.calendarHtml() : ""}
          ${this.open === "guests" ? this.guestsHtml() : ""}
        </div>
        ${this.resultsHtml()}`;
    }

    resultsHtml() {
      if (this.error) return `<div class="err">${esc(this.error)}</div>`;
      if (this.loading) return `<div class="meta"><h3>Finding your stay</h3></div><div class="cards">${'<div class="skel"></div>'.repeat(Math.min(6, Math.max(3, this.properties.length)))}</div>`;
      if (!this.results) return "";
      const avail = this.results.filter((r) => r.available);
      const un = this.results.filter((r) => !r.available);
      const n = nights(this.s.arrival, this.s.departure);
      if (!avail.length) return `<div class="empty"><h3 style="font-family:var(--heading);font-weight:400;font-size:24px;color:var(--ink);margin-bottom:6px">Nothing open for those exact dates</h3>${this.dateChipsHtml()}</div>`;
      return `
        <div class="meta"><h3>${avail.length} home${avail.length === 1 ? "" : "s"} available</h3>
          <p>${fmtShort(this.s.arrival)} to ${fmtShort(this.s.departure)} &middot; ${n} night${n === 1 ? "" : "s"} &middot; ${this.guestLabel()}${this.mock ? ' &nbsp;<span class="demo">Sample prices</span>' : ""}</p></div>
        ${this.trustHtml()}
        <div class="cards" style="margin-top:18px">${avail.map((r) => this.cardHtml(r)).join("")}${this.showUnavailable ? un.map((r) => this.cardHtml(r)).join("") : ""}</div>
        ${un.length && !this.showUnavailable ? `<div class="unavail">${un.length} more home${un.length === 1 ? " isn't" : "s aren't"} open for these dates. <button class="link" data-a="showAll">Show them</button></div>` : ""}`;
    }

    cardHtml(r) {
      const p = r.property;
      const facts = [p.bedrooms && `${p.bedrooms} bed${p.bedrooms == 1 ? "" : "s"}`, p.bathrooms && `${p.bathrooms} bath${p.bathrooms == 1 ? "" : "s"}`, p.max_guests && `Sleeps ${p.max_guests}`].filter(Boolean).join(" &middot; ");
      const where = p.city ? [p.city, p.state].filter(Boolean).join(", ") : "";
      return `
        <article class="card" ${r.available ? "" : 'style="opacity:.6"'}>
          <div class="photo" style="${p.photo ? `background-image:url('${esc(p.photo)}')` : ""}">
            ${p.photo ? "" : `<div class="ph">${esc(p.name)}</div>`}
            ${where ? `<span class="tag">${esc(where)}</span>` : ""}
          </div>
          <div class="body">
            <div class="name">${p.url ? `<a href="${esc(p.url)}" style="color:inherit;text-decoration:none">${esc(p.name)}</a>` : esc(p.name)}</div>
            <div class="sub">${facts}</div>
            <div class="price">
              ${r.available
                ? `<div><b>${money(r.total)}</b> <small>total${r.avg_nightly ? ` &middot; ${money(r.avg_nightly)} avg/night` : ""}</small></div>
                   <button class="btn" data-a="reserve" data-v="${p.id}">Reserve</button>`
                : `<div class="sub">${esc(r.reason || "Not available")}</div>`}
            </div>
          </div>
        </article>`;
    }

    propertyHtml() {
      const s = this.s, q = this.quote, p = this.prop;
      if (this.error) return `<div class="pcard"><div class="err" style="margin:0">${esc(this.error)}</div></div>`;
      let head = `<b>${p ? "Book your stay" : "Loading"}</b>`;
      if (q && q.available && q.total != null) {
        const n = nights(s.arrival, s.departure);
        head = `<b>${money(q.total)}</b><span>total for ${n} night${n === 1 ? "" : "s"}</span>${q.avg_nightly ? `<small>About ${money(q.avg_nightly)} a night before fees and taxes</small>` : ""}`;
      }
      let cta = "Check availability", disabled = false;
      if (s.arrival && s.departure) {
        if (q && q.loading) { cta = '<span class="spin"></span>'; disabled = true; }
        else if (q && q.available) cta = "Reserve";
        else { cta = "Choose other dates"; }
      }
      return `
        <div class="pcard">
          <div class="head">${head}${this.mock ? '&nbsp;<span class="demo">Preview</span>' : ""}</div>
          <div style="position:relative">
            <div class="box">
              <div class="two">
                <button class="field" data-a="toggle" data-v="dates"><span class="lbl">Check-in</span><span class="val ${s.arrival ? "set" : ""}">${s.arrival ? fmtShort(s.arrival) : "Add date"}</span></button>
                <button class="field" data-a="toggle" data-v="dates"><span class="lbl">Checkout</span><span class="val ${s.departure ? "set" : ""}">${s.departure ? fmtShort(s.departure) : "Add date"}</span></button>
              </div>
              <button class="field" data-a="toggle" data-v="guests"><span class="lbl">Guests</span><span class="val set">${this.guestLabel()}</span></button>
            </div>
            ${this.open === "dates" ? this.calendarHtml() : ""}
            ${this.open === "guests" ? this.guestsHtml() : ""}
          </div>
          <button class="btn block" data-a="${q && !q.loading && !q.available && s.departure ? "toggle" : "search"}" data-v="dates" ${disabled || !p ? "disabled" : ""}>${cta}</button>
          ${q && !q.loading && !q.available && s.departure ? `<div class="note" style="color:#8a2f1d">${esc(q.reason || "Not available for those dates")}</div>${this.propertyAltsHtml()}` : ""}
          ${q && q.available ? `<div class="note">You won't be charged yet</div>${this.linesHtml(q)}` : ""}
          ${this.trustHtml()}
        </div>`;
    }

    linesHtml(q) {
      if (!q || !q.available || !q.charges) return "";
      return `<div class="lines">${q.charges.map((c) => `<div><span>${esc(c.label)}</span><span>${money(c.amount, c.amount % 1 !== 0)}</span></div>`).join("")}
        <div class="tot"><span>Total</span><span>${money(q.total, true)}</span></div>
        ${q.security_deposit ? `<div class="sub"><span>Refundable deposit</span><span>${money(q.security_deposit)}</span></div>` : ""}</div>`;
    }

    trustHtml(compact) {
      const t = this.trust, bits = [];
      if (t.rating && !compact) bits.push(`<span>${ICON_STAR}<b>${esc(t.rating)}</b>${t.reviews ? ` (${esc(t.reviews)} reviews)` : ""}</span>`);
      if (t.direct) bits.push(`<span>${ICON_TAG}${esc(t.direct)}</span>`);
      if (t.policy) bits.push(`<span>${ICON_SHIELD}${esc(t.policy)}</span>`);
      if (t.phone) bits.push(`<span>${ICON_PHONE}Questions? <a href="tel:${esc(t.phone.replace(/[^\d+]/g, ""))}">${esc(t.phone)}</a></span>`);
      return bits.length ? `<div class="trustrow">${bits.join("")}</div>` : "";
    }

    altLabel(a) {
      return `${fmtShort(a.arrival)} to ${fmtShort(a.departure)}`;
    }

    propertyAltsHtml() {
      const A = this.alts;
      if (!A) return "";
      if (A.loading) return `<div class="alts"><p class="sub">Checking nearby dates...</p></div>`;
      const dates = A.dates.slice(0, 3), homes = A.homes;
      if (!dates.length && !homes.length) return "";
      return `<div class="alts">
        ${dates.length ? `<h4>Open nearby</h4>${dates.map((a) => `<button class="alt" data-a="alt" data-v="${a.arrival}|${a.departure}"><span>${this.altLabel(a)}<small>${Math.abs(a.shift)} day${Math.abs(a.shift) === 1 ? "" : "s"} ${a.shift > 0 ? "later" : "earlier"}</small></span><b>${money(a.total)}</b></button>`).join("")}` : ""}
        ${homes.length ? `<h4 style="margin-top:14px">Other homes open your dates</h4>${homes.map((r) => `<${r.property.url ? `a href="${esc(r.property.url)}${location.search}"` : "div"} class="alt" style="text-decoration:none;color:inherit"><span>${esc(r.property.name)}<small>Sleeps ${r.property.max_guests || ""}</small></span><b>${money(r.total)}</b></${r.property.url ? "a" : "div"}>`).join("")}` : ""}
      </div>`;
    }

    dateChipsHtml() {
      const A = this.alts;
      if (!A || A.loading) return `<p style="margin-top:8px">Checking nearby dates...</p>`;
      const groups = {};
      for (const a of A.dates) { const k = `${a.arrival}|${a.departure}`; (groups[k] = groups[k] || { a, n: 0, min: Infinity }); groups[k].n++; groups[k].min = Math.min(groups[k].min, a.total || Infinity); }
      const list = Object.values(groups).sort((x, y) => Math.abs(x.a.shift) - Math.abs(y.a.shift)).slice(0, 4);
      if (!list.length) return `<p style="margin-top:8px">Try different dates, or fewer guests.</p>`;
      return `<p style="margin-top:8px">These nearby dates have openings:</p><div class="chips">${list.map((g) => `<button class="chip" data-a="alt" data-v="${g.a.arrival}|${g.a.departure}">${this.altLabel(g.a)}<small>${g.n} home${g.n === 1 ? "" : "s"}${isFinite(g.min) ? ` from ${money(g.min)}` : ""}</small></button>`).join("")}</div>`;
    }

    calendarHtml() {
      const m1 = this.viewMonth, d = parse(m1); d.setUTCMonth(d.getUTCMonth() + 1); const m2 = ymd(d);
      const canBack = m1 > todayStr().slice(0, 7) + "-01";
      const s = this.s;
      const n = s.arrival && s.departure ? nights(s.arrival, s.departure) : 0;
      return `
        <div class="pop dates" role="dialog" aria-label="Choose dates">
          <div class="cal-head">
            <button class="cal-nav" data-a="month" data-v="-1" ${canBack ? "" : "disabled"} aria-label="Previous month">&#8249;</button>
            <span class="sub">${s.arrival && !s.departure ? "Now pick your checkout date" : "Pick your check-in date"}</span>
            <button class="cal-nav" data-a="month" data-v="1" aria-label="Next month">&#8250;</button>
          </div>
          <div class="months"><div>${this.monthHtml(m1)}</div><div class="m2">${this.monthHtml(m2)}</div></div>
          <div class="cal-foot"><span>${n ? `${n} night${n === 1 ? "" : "s"}` : s.arrival && this.minFor(s.arrival) > 1 ? `${this.minFor(s.arrival)} night minimum from ${fmtShort(s.arrival)}` : this.blocked.size ? "Crossed out dates are booked" : ""}</span>
            <span style="display:flex;gap:16px;align-items:center"><button class="link" data-a="clear">Clear</button><button class="btn" data-a="done">Done</button></span></div>
        </div>`;
    }

    monthHtml(first) {
      const d0 = parse(first), y = d0.getUTCFullYear(), m = d0.getUTCMonth();
      const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      const lead = d0.getUTCDay();
      const t = todayStr(), s = this.s;
      const picking = s.arrival && !s.departure;
      let cells = ["S","M","T","W","T","F","S"].map((x) => `<div class="dow">${x}</div>`).join("") + "<div></div>".repeat(lead);
      for (let i = 1; i <= days; i++) {
        const ds = `${y}-${pad(m + 1)}-${pad(i)}`;
        const blocked = this.blocked.has(ds);
        let disabled = ds < t;
        if (!disabled && picking) {
          if (ds <= s.arrival) disabled = ds < s.arrival && blocked;
          else if (this.rangeHasBlocked(s.arrival, ds)) disabled = blocked; // past a booked stretch: can start a new check-in
          else disabled = nights(s.arrival, ds) < this.minFor(s.arrival);
        } else if (!disabled) disabled = blocked;
        const cls = ["day"];
        if (blocked) cls.push("blocked");
        if (s.arrival === ds) { cls.push("start"); if (s.departure) cls.push("has-end"); }
        if (s.departure === ds) cls.push("end");
        if (s.arrival && s.departure && ds > s.arrival && ds < s.departure) cls.push("in");
        const rate = this.rates[ds] && this.rates[ds].r;
        if (this.single && Object.keys(this.rates).length) cls.push("pr");
        const showRate = rate && !blocked && !(picking && ds > s.arrival);
        cells += `<button class="${cls.join(" ")}" data-a="day" data-v="${ds}" ${disabled ? "disabled" : ""} aria-label="${MONTHS[m]} ${i}${blocked ? ", booked" : ""}${rate ? `, ${money(rate)} a night` : ""}">${i}${cls.includes("pr") ? `<span class="p">${showRate ? money(rate) : "&nbsp;"}</span>` : ""}</button>`;
      }
      return `<div class="mname">${MONTHS[m]} ${y}</div><div class="grid">${cells}</div>`;
    }

    guestsHtml() {
      const s = this.s, max = this.single && this.prop ? this.prop.max_guests || 99 : 99, full = s.adults + s.children >= max;
      const row = (k, label, sub, min, cap) => `
        <div class="row"><div>${label}<small>${sub}</small></div>
          <div class="step"><button data-a="dec" data-v="${k}" ${s[k] <= min ? "disabled" : ""} aria-label="Fewer ${label}">&minus;</button>
          <span>${s[k]}</span><button data-a="inc" data-v="${k}" ${cap ? "disabled" : ""} aria-label="More ${label}">+</button></div></div>`;
      return `
        <div class="pop guests" role="dialog" aria-label="Guests">
          ${row("adults", "Adults", "Ages 13 and up", 1, full)}
          ${row("children", "Children", "Ages 2 to 12", 0, full)}
          ${this.maxPets > 0 ? row("pets", "Pets", "Where the home allows", 0, s.pets >= this.maxPets) : ""}
          ${this.single && max < 99 ? `<p class="sub" style="margin-top:6px">This home sleeps up to ${max}.</p>` : ""}
          <div style="display:flex;justify-content:flex-end;margin-top:8px"><button class="btn" data-a="done">Done</button></div>
        </div>`;
    }
  }

  function loadFonts() {
    if (document.querySelector("link[data-bng-fonts]")) return;
    const l = document.createElement("link");
    l.rel = "stylesheet"; l.dataset.bngFonts = "";
    l.href = "https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,600;9..40,700&family=DM+Serif+Display&display=swap";
    document.head.appendChild(l);
  }

  function boot() {
    document.querySelectorAll("[data-bng-booking]").forEach((el) => { if (!el.__bng) el.__bng = new BngBooking(el); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  window.BngBooking = { mount: boot };
})();
