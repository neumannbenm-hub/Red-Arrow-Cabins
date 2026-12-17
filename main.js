{
  // ---- Cabins. `property` and `widget` are the OwnerRez Booking/Inquiry widget codes (OwnerRez > Settings > Widgets). ----
  const CABINS = [
    { key: "acorn", property: "b6417fd2771a4efeaecdb84625dfa98e", widget: "4429562dccf74b68a5e67076a71eeffa", name: "The Acorn", sleeps: 5, beds: "1 king, 1 full, 1 twin", img: "acorn-living", note: "Biggest living room, wood-burning stove, two open lofts joined by a catwalk.", tags: ["Wood stove", "Full-size fridge"] },
    { key: "pine", property: "d7c3cbabf7a3422e9feb595d91a6464f", widget: "b5224c08f73e43ad95491420591774fb", name: "The Pine", sleeps: 5, beds: "Private queen room + 3 twins in loft", img: "pine-exterior", note: "Wheelchair accessible, with a private bedroom downstairs and an open loft.", tags: ["Accessible", "Private bedroom"] },
    { key: "firefly", property: "534547af50a14917b6685ab0748df0f2", widget: "f3eaef2a7f5a43788eae5d7557601ab8", name: "The Firefly", sleeps: 5, beds: "Private queen room + 3 twins in loft", img: "firefly-exterior", note: "A private queen bedroom plus a bright loft with three twins.", tags: ["Private bedroom", "Bright loft"] },
    { key: "driftwood", property: "8a0e8f080f814bea8d0d888a7a564fa2", widget: "ae4dc7b9150f4988912ab0a9d3918a8a", name: "The Driftwood", sleeps: 2, beds: "Queen in a private bedroom", img: "driftwood-exterior", note: "A couples' hideaway with a cozy living area and kitchenette.", tags: ["Couples"] },
    { key: "hideout", property: "64739340f6f64d84bf0fbe6f0e3908b9", widget: "ad322ab71a184d1d81f308135b1d526a", name: "The Hideout", sleeps: 2, beds: "Queen in a private bedroom", img: "hideout-exterior", note: "A romantic retreat with a table for four and a wraparound porch.", tags: ["Couples"] },
  ];
  // "Harbor Country Cabin Collection": the OwnerRez listing for all five cabins together (up to 19 guests).
  const ALL = { key: "all", name: "All 5 cabins", sleeps: 19, property: "0b7c4ccaace84e89acdd25d3594e43fb", widget: "4720acc6322f4d8d865938f8f090cbec" };

  const PHOTOS = [
    ["hero-aerial", "The cabins from above"],
    ["hot-tub-sauna", "Barrel sauna and hot tub"],
    ["sauna-interior", "Cedar sauna"],
    ["hot-tub", "Hot tub"],
    ["clearing", "The shared clearing"],
    ["cornhole", "Lawn games between the cabins"],
    ["aerial-lake", "The woods, with Lake Michigan beyond"],
    ["acorn-exterior", "The Acorn"],
    ["acorn-living", "The Acorn: living room"],
    ["acorn-dining", "The Acorn: dining table and wood stove"],
    ["acorn-stove", "The Acorn: wood-burning stove"],
    ["acorn-loft", "The Acorn: lofts and catwalk"],
    ["acorn-bedroom", "The Acorn: loft bedroom"],
    ["acorn-kitchen", "The Acorn: kitchenette"],
    ["acorn-bath", "The Acorn: bathroom"],
    ["acorn-porch", "The Acorn: porch"],
    ["pine-exterior", "The Pine"],
    ["pine-living", "The Pine: living room"],
    ["pine-interior", "The Pine: bedroom door and loft stairs"],
    ["pine-bedroom", "The Pine: private queen bedroom"],
    ["pine-loft", "The Pine: loft with three twins"],
    ["pine-bath", "The Pine: bathroom"],
    ["pine-porch", "The Pine: porch"],
    ["firefly-exterior", "The Firefly"],
    ["firefly-living", "The Firefly: living area"],
    ["firefly-bedroom", "The Firefly: private queen bedroom"],
    ["firefly-loft", "The Firefly: loft with three twins"],
    ["firefly-bath", "The Firefly: bathroom"],
    ["firefly-porch", "The Firefly: porch"],
    ["driftwood-exterior", "The Driftwood"],
    ["driftwood-living", "The Driftwood: living area"],
    ["driftwood-kitchen", "The Driftwood: kitchenette"],
    ["driftwood-bedroom", "The Driftwood: queen bedroom"],
    ["driftwood-porch", "The Driftwood: porch"],
    ["hideout-exterior", "The Hideout"],
    ["hideout-living", "The Hideout: living room"],
    ["hideout-kitchen", "The Hideout: kitchenette and loft ladder"],
    ["hideout-bedroom", "The Hideout: queen bedroom"],
    ["hideout-porch", "The Hideout: porch"],
    ["aerial-cabins", "The cabins and clearing"],
  ];

  const $ = (s) => document.querySelector(s);
  const img = (n) => `assets/img/${n}.webp`;
  document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  // ================= HOME PAGE =================
  const search = $("#search");
  if (search) {
    const go = () => {
      search.scrollIntoView({ behavior: "smooth", block: "center" });
      search.classList.remove("pulse"); void search.offsetWidth; search.classList.add("pulse");
    };
    document.addEventListener("click", (e) => { if (e.target.closest("[data-search]")) { e.preventDefault(); go(); } });

    const bar = $("#mbar");
    new IntersectionObserver(([en]) => bar.classList.toggle("show", !en.isIntersecting)).observe(search);
  }

  // ================= BOOK PAGE =================
  const book = $("#book");
  if (book) {
  const slot = $("#widget-slot");
  let current = null;

  // Cabin list and picker markup live in book.html (so crawlers and AI agents can read them).

  function select(key, scroll) {
    if (current === key) { if (scroll) toBook(); return; }
    current = key;
    document.querySelectorAll("[data-select]").forEach((b) => {
      const on = b.dataset.select === key;
      if (b.getAttribute("role") === "radio") b.setAttribute("aria-checked", on);
      else b.textContent = on ? "Selected" : "Select";
    });
    document.querySelectorAll(".cabin").forEach((c) => c.classList.toggle("on", c.dataset.key === key));
    const cabin = key === "all" ? ALL : CABINS.find((c) => c.key === key);
    $("#mbar-name").textContent = cabin.name;
    $("#all-note").hidden = key !== "all";
    mount(cabin);
    if (scroll) toBook();
  }

  // Load the OwnerRez booking widget for one cabin (it draws its own form in an iframe).
  function mount(cabin) {
    const el = document.createElement("div");
    el.className = "ownerrez-widget";
    el.setAttribute("data-propertyId", cabin.property);
    el.setAttribute("data-widgetId", cabin.widget);
    el.setAttribute("data-widget-type", "Booking/Inquiry");
    slot.replaceChildren(el);
    $("#or-direct").href = `https://app.ownerrez.com/widgets/${cabin.widget}`;
    const load = (tries = 0) => {
      if (window.OwnerRez && window.OwnerRez.loadWidgets) window.OwnerRez.loadWidgets("ownerrez-widget");
      else if (tries < 50) setTimeout(() => load(tries + 1), 100);
    };
    load();
  }

  function toBook() {
    book.scrollIntoView({ behavior: "smooth", block: "start" });
    book.classList.remove("pulse"); void book.offsetWidth; book.classList.add("pulse");
  }

  document.addEventListener("click", (e) => {
    const s = e.target.closest("[data-select]");
    if (s) { select(s.dataset.select, !s.closest("#picker")); return; }
    const b = e.target.closest("[data-book]");
    if (b) { e.preventDefault(); toBook(); }
  });

  // Arrow keys inside the picker radiogroup
  $("#picker").addEventListener("keydown", (e) => {
    if (!["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(e.key)) return;
    const btns = [...$("#picker").children];
    const i = btns.findIndex((b) => b.dataset.select === current);
    const n = btns[(i + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1) + btns.length) % btns.length];
    n.focus(); select(n.dataset.select, false); e.preventDefault();
  });

  const fromHash = () => {
    const k = location.hash.slice(1);
    if (k === "all" || CABINS.some((c) => c.key === k)) { select(k, false); return true; }
    return false;
  };
  if (!fromHash()) select("acorn", false);
  else requestAnimationFrame(() => book.scrollIntoView({ block: "start" }));
  window.addEventListener("hashchange", () => { if (fromHash()) toBook(); });

  // ---- Mobile sticky bar: show once the booking card is off screen ----
  const bar = $("#mbar");
  new IntersectionObserver(([en]) => bar.classList.toggle("show", !en.isIntersecting)).observe(book);

  // ---- Photo viewer ----
  const viewer = $("#viewer"), track = $("#track");
  track.innerHTML = PHOTOS.map(([n, alt], i) => `<figure><img src="${img(n)}" alt="${alt}" loading="lazy"><figcaption>${alt} &middot; ${i + 1} / ${PHOTOS.length}</figcaption></figure>`).join("");
  const go = (i) => { const f = track.children[Math.max(0, Math.min(PHOTOS.length - 1, i))]; f.scrollIntoView({ block: "nearest", inline: "start" }); };
  const idx = () => Math.round(track.scrollLeft / track.clientWidth);
  document.querySelectorAll("[data-photo]").forEach((b) => b.addEventListener("click", () => {
    viewer.showModal(); requestAnimationFrame(() => go(+b.dataset.photo));
  }));
  $("#viewer-close").addEventListener("click", () => viewer.close());
  $("#prev").addEventListener("click", () => go(idx() - 1));
  $("#next").addEventListener("click", () => go(idx() + 1));
  viewer.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { go(idx() + 1); e.preventDefault(); }
    if (e.key === "ArrowLeft") { go(idx() - 1); e.preventDefault(); }
  });
  $("#viewer-count").textContent = `${PHOTOS.length} photos`;
  }
}
