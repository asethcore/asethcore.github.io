(() => {
  const root = document.querySelector(".shelf-experience");
  if (!root) return;

  const shelf = root.querySelector(".bookshelf");
  const items = Array.from(root.querySelectorAll(".book-item"));
  const entries = items
    .map((item) => {
      const spine = item.querySelector(".book-spine");
      const card = spine ? document.getElementById(spine.getAttribute("aria-controls")) : null;
      return { item, spine, card };
    })
    .filter((entry) => entry.spine && entry.card);

  const trigger = document.querySelector("#filter-trigger");
  const panel = document.querySelector("#filter-panel");
  const options = Array.from(root.querySelectorAll(".filter-option"));
  const status = root.querySelector("#shelf-status");
  const backdrop = root.querySelector("#shelf-backdrop");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const desktop = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 721px)");

  let active = null;
  let pinned = false;
  let closeTimer = null;
  let suppressFocusOpen = false;
  let layoutFrame = 0;

  const makeLabel = (filter) => (filter === "all" ? "all books" : filter.replace(/-/g, " "));

  function columnCount() {
    if (!shelf) return 5;
    const raw = getComputedStyle(shelf).getPropertyValue("--columns");
    const count = parseInt(raw, 10);
    return count > 0 ? count : 5;
  }

  function layoutShelf() {
    if (!shelf) return;
    const columns = columnCount();
    const visible = entries.map((entry) => entry.item).filter((item) => !item.hidden);

    entries.forEach(({ item }) => {
      item.classList.remove("is-row-start", "is-row-end", "is-last");
    });

    const total = visible.length;
    if (!total) return;

    visible.forEach((item, index) => {
      if (index % columns === 0) item.classList.add("is-row-start");
      if (index % columns === columns - 1) item.classList.add("is-row-end");
      if (index === total - 1) item.classList.add("is-last");
    });
  }

  function scheduleLayout() {
    if (layoutFrame) return;
    layoutFrame = window.requestAnimationFrame(() => {
      layoutFrame = 0;
      layoutShelf();
    });
  }

  function cancelClose() {
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
  }

  function focusWithin(entry) {
    return (
      entry.item.contains(document.activeElement) ||
      entry.card.contains(document.activeElement)
    );
  }

  function positionCard(entry) {
    if (window.innerWidth <= 720) return;
    const { item, card } = entry;
    const rect = item.getBoundingClientRect();
    const cardW = card.offsetWidth || 264;
    const cardH = card.offsetHeight || 320;
    const gap = 16;
    const edge = 12;

    let left = rect.right + gap;
    if (left + cardW > window.innerWidth - edge) {
      left = rect.left - cardW - gap;
    }
    if (left < edge) {
      left = Math.max(edge, Math.min(window.innerWidth - cardW - edge, rect.left + rect.width / 2 - cardW / 2));
    }

    let top = rect.top + rect.height * 0.32 - cardH * 0.5;
    top = Math.max(edge, Math.min(window.innerHeight - cardH - edge, top));

    card.style.setProperty("--card-left", `${Math.round(left)}px`);
    card.style.setProperty("--card-top", `${Math.round(top)}px`);
  }

  function openEntry(entry, pin) {
    cancelClose();
    if (active && active !== entry) {
      active.item.classList.remove("is-open");
      active.card.classList.remove("is-open");
      active.spine.setAttribute("aria-expanded", "false");
    }
    active = entry;
    pinned = pin;
    entry.item.classList.add("is-open");
    entry.card.classList.add("is-open");
    root.classList.add("has-open");
    entry.spine.setAttribute("aria-expanded", "true");
    entry.card.scrollTop = 0;
    positionCard(entry);
  }

  function closeEntry({ keepFocus = false } = {}) {
    cancelClose();
    if (!active) return;
    const entry = active;
    const hadFocus = focusWithin(entry);
    entry.item.classList.remove("is-open");
    entry.card.classList.remove("is-open");
    entry.spine.setAttribute("aria-expanded", "false");
    active = null;
    pinned = false;
    root.classList.remove("has-open");
    if (keepFocus && hadFocus) {
      suppressFocusOpen = true;
      entry.spine.focus({ preventScroll: true });
      suppressFocusOpen = false;
    }
  }

  function scheduleClose() {
    if (pinned) return;
    cancelClose();
    closeTimer = setTimeout(() => {
      if (active && !pinned && !focusWithin(active)) closeEntry();
    }, 140);
  }

  entries.forEach((entry) => {
    const { item, spine, card } = entry;

    spine.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse" || !desktop.matches) return;
      if (active !== entry) openEntry(entry, false);
      else positionCard(entry);
    });

    item.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse") return;
      scheduleClose();
    });

    item.addEventListener("pointerenter", cancelClose);
    card.addEventListener("pointerenter", cancelClose);
    card.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse") scheduleClose();
    });

    spine.addEventListener("focus", () => {
      if (suppressFocusOpen) return;
      if (active !== entry) openEntry(entry, false);
    });

    spine.addEventListener("blur", () => {
      window.setTimeout(() => {
        if (active === entry && !pinned && !focusWithin(entry)) closeEntry();
      }, 0);
    });

    spine.addEventListener("click", (e) => {
      e.preventDefault();
      if (active === entry && pinned) closeEntry();
      else openEntry(entry, true);
    });

    const closeButton = card.querySelector(".card-close");
    if (closeButton) {
      closeButton.addEventListener("click", (e) => {
        e.stopPropagation();
        closeEntry({ keepFocus: true });
      });
    }

    item.addEventListener("focusout", () => {
      window.setTimeout(() => {
        if (active === entry && !pinned && !focusWithin(entry)) closeEntry();
      }, 0);
    });
  });

  window.addEventListener("resize", () => {
    scheduleLayout();
    if (active) positionCard(active);
  });

  window.addEventListener("scroll", () => {
    if (active) positionCard(active);
  }, { passive: true });

  document.addEventListener("pointerdown", (e) => {
    if (!active) return;
    if (
      !e.target.closest(".book-item") &&
      !e.target.closest(".shelf-card") &&
      !e.target.closest("#filter-panel") &&
      !e.target.closest("#filter-trigger")
    ) {
      closeEntry();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (active) {
        closeEntry({ keepFocus: true });
        return;
      }
      if (panel && !panel.hidden) {
        panel.hidden = true;
        trigger.setAttribute("aria-expanded", "false");
        trigger.focus();
      }
    }

    if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && document.activeElement && document.activeElement.classList.contains("book-spine")) {
      const spines = entries.filter((entry) => !entry.item.hidden).map((entry) => entry.spine);
      const idx = spines.indexOf(document.activeElement);
      if (idx === -1) return;
      const next = spines[idx + (e.key === "ArrowRight" ? 1 : -1)];
      if (next) {
        e.preventDefault();
        next.focus();
        next.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduceMotion.matches ? "auto" : "smooth" });
      }
    }
  });

  if (backdrop) {
    backdrop.addEventListener("pointerdown", () => closeEntry());
  }

  function applyFilter(filter) {
    const known = ["all"].concat(options.map((o) => o.dataset.filter));
    const value = known.includes(filter) ? filter : "all";
    let visibleCount = 0;

    entries.forEach(({ item }) => {
      const show = value === "all" || item.dataset.genre === value;
      item.hidden = !show;
      if (show) visibleCount += 1;
    });

    options.forEach((opt) => {
      const isActive = opt.dataset.filter === value;
      opt.classList.toggle("is-active", isActive);
      opt.setAttribute("aria-pressed", isActive ? "true" : "false");
    });

    const text = makeLabel(value);
    if (trigger) {
      trigger.classList.toggle("has-filter", value !== "all");
      trigger.setAttribute("aria-label", value === "all" ? "filter books by genre" : `filter books by genre — ${text}`);
    }
    if (status) {
      const genreText = value === "all" ? "" : ` in ${text}`;
      status.textContent = `${visibleCount} ${visibleCount === 1 ? "book" : "books"}${genreText} on the shelf`;
    }

    closeEntry();
    layoutShelf();

    const url = new URL(window.location.href);
    if (value === "all") url.searchParams.delete("genre");
    else url.searchParams.set("genre", value);
    window.history.replaceState(null, "", url.toString());
  }

  if (trigger && panel) {
    trigger.addEventListener("click", () => {
      const open = panel.hidden;
      panel.hidden = !open;
      trigger.setAttribute("aria-expanded", open ? "true" : "false");
      if (open && options.length) {
        const current = options.find((o) => o.classList.contains("is-active")) || options[0];
        current.focus();
      }
    });

    document.addEventListener("pointerdown", (e) => {
      if (!panel.hidden && !e.target.closest("#filter-panel") && !e.target.closest("#filter-trigger")) {
        panel.hidden = true;
        trigger.setAttribute("aria-expanded", "false");
      }
    });

    options.forEach((opt) => {
      opt.addEventListener("click", () => {
        applyFilter(opt.dataset.filter);
        panel.hidden = true;
        trigger.setAttribute("aria-expanded", "false");
        trigger.focus();
      });
    });
  }

  if (status && entries.length) {
    status.textContent = `${entries.length} ${entries.length === 1 ? "book" : "books"} on the shelf`;
  }

  layoutShelf();
  if (shelf && typeof ResizeObserver !== "undefined") {
    new ResizeObserver(scheduleLayout).observe(shelf);
  }

  const initial = new URL(window.location.href).searchParams.get("genre");
  if (initial) applyFilter(initial);
})();
