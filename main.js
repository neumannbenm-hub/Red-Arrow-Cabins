{
  // ---- Cabins. LIVE: replace each id with the cabin's numeric OwnerRez property id. ----
  const CABINS = [
    { id: 1000, key: "acorn", name: "The Acorn", sleeps: 5, beds: "1 king, 1 full, 1 twin", img: "acorn-living", note: "Biggest living room, wood-burning stove, two open lofts joined by a catwalk.", tags: ["Wood stove", "Full-size fridge"] },
    { id: 1001, key: "pine", name: "The Pine", sleeps: 5, beds: "Private queen room + 3 twins in loft", img: "pine-exterior", note: "Wheelchair accessible, with a private bedroom downstairs and an open loft.", tags: ["Accessible", "Private bedroom"] },
    { id: 1002, key: "firefly", name: "The Firefly", sleeps: 5, beds: "Private queen room + 3 twins in loft", img: "firefly-exterior", note: "Our newest cabin, with a private queen bedroom and a bright loft.", tags: ["Brand new", "Private bedroom"] },
    { id: 1003, key: "driftwood", name: "The Driftwood", sleeps: 2, beds: "Queen in a private bedroom", img: "driftwood-exterior", note: "A couples' hideaway with a cozy living area and kitchenette.", tags: ["Couples"] },
    { id: 1004, key: "hideout", name: "The Hideout", sleeps: 2, beds: "Queen in a private bedroom", img: "hideout-exterior", note: "A romantic retreat with a table for four and a wraparound porch.", tags: ["Couples"] },
  ];
  const ALL = { key: "all", name: "All 5 cabins", sleeps: 19 };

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

    // Give search results a solid panel so they don't sit on the hero photo.
    const host = search.querySelector("[data-bng-booking]");
    const watch = () => {
      if (!host.shadowRoot) return setTimeout(watch, 100);
      const update = () => search.classList.toggle("has-results", !!host.shadowRoot.querySelector(".meta, .empty, .err, .cards"));
      new MutationObserver(update).observe(host.shadowRoot, { childList: true, subtree: true });
      update();
    };
    watch();

    const bar = $("#mbar");
    new IntersectionObserver(([en]) => bar.classList.toggle("show", !en.isIntersecting)).observe(search);
  }

  // ================= BOOK PAGE =================
  const book = $("#book");
  if (book) {
  const slot = $("#widget-slot");
  let current = null;

  // ---- Cabin list (content column) ----
  $("#cabin-list").innerHTML = CABINS.map((c) => `
    <article class="cabin" data-key="${c.key}">
      <img src="${img(c.img)}" alt="${c.name}" loading="lazy">
      <div class="cabin-b">
        <div class="cabin-t"><h3>${c.name}</h3><span class="pill">Sleeps ${c.sleeps}</span></div>
        <p class="beds">${c.beds}</p>
        <p>${c.note}</p>
        <ul class="tags">${c.tags.concat("Dogs OK").map((t) => `<li>${t}</li>`).join("")}</ul>
      </div>
      <button class="btn btn-sm sel" data-select="${c.key}">Select</button>
    </article>`).join("") + `
    <article class="cabin cabin-all" data-key="all">
      <div class="cabin-b">
        <div class="cabin-t"><h3>All 5 cabins</h3><span class="pill">Sleeps 19</span></div>
        <p>The whole property for your group: reunions, friends' weekends and small company retreats.</p>
      </div>
      <button class="btn btn-sm btn-red sel" data-select="all">Select</button>
    </article>`;

  // ---- Picker (booking column) ----
  $("#picker").innerHTML = CABINS.concat(ALL).map((c) => `
    <button role="radio" aria-checked="false" data-select="${c.key}">
      <b>${c.name.replace(/^The /, "")}</b><span>Sleeps ${c.sleeps}</span>
    </button>`).join("");

  function select(key, scroll) {
    if (current === key) { if (scroll) toBook(); return; }
    current = key;
    document.querySelectorAll("[data-select]").forEach((b) => {
      const on = b.dataset.select === key;
      if (b.getAttribute("role") === "radio") b.setAttribute("aria-checked", on);
      else b.textContent = on ? "Selected" : "Select";
    });
    document.querySelectorAll(".cabin").forEach((c) => c.classList.toggle("on", c.dataset.key === key));
    $("#mbar-name").textContent = key === "all" ? "All 5 cabins" : CABINS.find((c) => c.key === key).name;

    const isAll = key === "all";
    $("#group-panel").hidden = !isAll;
    slot.hidden = isAll;
    if (!isAll) mount(CABINS.find((c) => c.key === key));
    if (scroll) toBook();
  }

  // Mount the booking widget for one cabin, keeping any dates the guest already picked.
  function mount(cabin) {
    const old = slot.firstElementChild;
    const prev = old && old.__bng ? { ...old.__bng.s } : null;
    const el = document.createElement("div");
    el.setAttribute("data-bng-booking", "");
    for (const [k, v] of Object.entries(slot.dataset)) if (v) el.dataset[k] = v;
    el.dataset.scope = `property:${cabin.id}`;
    el.dataset.loadFonts = "false";
    slot.replaceChildren(el);
    if (window.BngBooking) window.BngBooking.mount();
    if (prev && el.__bng) {
      prev.adults = Math.min(prev.adults, cabin.sleeps);
      prev.children = Math.min(prev.children, Math.max(0, cabin.sleeps - prev.adults));
      el.__bng.s = prev;
      if (prev.arrival) el.__bng.viewMonth = prev.arrival.slice(0, 7) + "-01";
    }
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
