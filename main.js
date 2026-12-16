// Small page behaviors: smooth jump to the booking card, sticky mobile bar, footer year.
(function () {
  const book = document.getElementById("book");

  document.querySelectorAll("[data-book]").forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      book.scrollIntoView({ behavior: "smooth", block: "center" });
      book.classList.remove("pulse");
      void book.offsetWidth; // restart the highlight animation
      book.classList.add("pulse");
    })
  );

  // Show the mobile bar only once the booking card has scrolled out of view.
  const bar = document.querySelector(".mbar");
  if (bar && "IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      const show = !entry.isIntersecting && entry.boundingClientRect.top < 0;
      bar.classList.toggle("show", show);
      bar.setAttribute("aria-hidden", String(!show));
      bar.querySelector("a").tabIndex = show ? 0 : -1;
    }).observe(book);
  }

  // When search results appear, give them a solid panel so they don't sit on the hero photo.
  const host = book && book.querySelector("[data-bng-booking]");
  const watch = () => {
    if (!host.shadowRoot) return setTimeout(watch, 100);
    const update = () => book.classList.toggle("has-results", !!host.shadowRoot.querySelector(".meta, .empty, .err, .cards"));
    new MutationObserver(update).observe(host.shadowRoot, { childList: true, subtree: true });
    update();
  };
  if (host) watch();

  document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
})();
