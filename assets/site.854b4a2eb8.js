/* Alesraa Fruits site behaviour. Progressive enhancement: every link and spec works without this file. */
(() => {
  "use strict";
  const doc = document.documentElement;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fill = (tpl, map) => tpl.replace(/\{(\w+)\}/g, (m, k) => (k in map ? map[k] : m));
  const i18nEl = $("#i18n");
  const T = i18nEl ? JSON.parse(i18nEl.textContent) : null;
  /* An old home link to a product (/#oranges, /de/#oranges: cold emails, bookmarks, earlier menus) goes on to the
     product's panel on its category page in the same language. Without JavaScript it lands on the home page next to
     that product's link in the range grid. */
  const toCategoryPage = () => {
    const id = location.hash.slice(1);
    const to = T && T.where && Object.hasOwn(T.where, id) && T.where[id];
    if (!to) return false;
    // no page transition for a page the visitor never meant to see (Chromium aborts it and logs an error)
    window.addEventListener("pageswap", (e) => { if (e.viewTransition) e.viewTransition.skipTransition(); }, { once: true });
    location.replace(new URL(`${to}#${id}`, location.href));
    return true;
  };
  if (toCategoryPage()) return;
  window.addEventListener("hashchange", toCategoryPage);
  const now = new Date();
  const month = now.getMonth();

  const mailHref = (subject, body) =>
    `mailto:${T.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const waHref = (text) => `https://wa.me/${T.wa}?text=${encodeURIComponent(text)}`;
  const MAILTO_LIMIT = 2000; // Outlook and some webmail clients refuse or cut longer mailto URLs

  /* Spec sheets: the print button exists only where printing can run */
  $$("[data-print]").forEach((btn) => { btn.hidden = false; btn.addEventListener("click", () => window.print()); });

  /* Header: solid once the page leaves the top or a menu is open */
  const hd = $("[data-hd]");
  const megaBtn = $("[data-mega-btn]");
  const mega = $("[data-mega]");
  const menuBtn = $("[data-menu-btn]");
  const drawer = $("[data-drawer]");
  const langBtn = $("[data-lang-btn]");
  const langList = $("[data-lang-list]");
  const search = $("[data-search]");
  const searchBtn = $("[data-search-btn]");
  const menusOpen = () => (mega && !mega.hidden) || (drawer && !drawer.hidden) || (search && !search.hidden);
  const setSolid = () => hd && hd.classList.toggle("is-solid", window.scrollY > 40 || menusOpen());
  let ticking = false;
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(() => { setSolid(); ticking = false; }); }
  }, { passive: true });
  requestAnimationFrame(setSolid); // reading scrollY during start-up would force the first layout inside this task

  // The menu's thumbnails wait (loading="lazy" in a hidden panel never loads them in time) until the visitor heads
  // for the menu: a pointer over the button, focus on it or the first open.
  let megaImgsWanted = false;
  const loadMegaImgs = () => {
    if (megaImgsWanted) return;
    megaImgsWanted = true;
    $$("[data-mega-img]").forEach((img) => { img.loading = "eager"; });
  };
  const setMega = (open) => {
    if (!mega) return;
    if (open) { loadMegaImgs(); setLangs(false); setSearch(false); }
    mega.hidden = !open;
    megaBtn.setAttribute("aria-expanded", String(open));
    setSolid();
  };
  /* Language switch: one button opens the four languages; the links stay in the page for crawlers and without
     JavaScript, where the list stands in the header as it is */
  function setLangs(open) {
    if (!langBtn || langList.hidden === !open) return;
    if (open) { setMega(false); setSearch(false); }
    langList.hidden = !open;
    langBtn.setAttribute("aria-expanded", String(open));
  }
  const menuLabel = menuBtn && $(".sr-only", menuBtn);
  const dockEl = $("[data-dock]");
  const setDrawer = (open) => {
    if (!drawer || drawer.hidden === !open) return;
    if (open) setSearch(false);
    drawer.hidden = !open;
    menuBtn.setAttribute("aria-expanded", String(open));
    menuLabel.textContent = open ? menuLabel.dataset.labelClose : menuLabel.dataset.labelOpen;
    doc.style.overflow = open ? "hidden" : "";
    // The drawer covers the page, so the page must not take keyboard focus behind it.
    [$("main"), $("footer")].forEach((el) => { el.inert = open; });
    if (dockEl) dockEl.inert = open || !dockEl.classList.contains("is-on");
    setSolid();
    if (open) $("a", drawer).focus();
  };
  const focusHeading = (id) => { // links inside a closing menu lose focus; move it to where the visitor went
    const target = document.getElementById(id);
    const heading = target && (target.matches("h2, h3") ? target : $("h2, h3", target));
    if (!heading) return;
    if (!heading.hasAttribute("tabindex")) heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  };
  if (megaBtn) {
    megaBtn.addEventListener("click", () => setMega(mega.hidden));
    ["pointerenter", "focus"].forEach((type) => megaBtn.addEventListener(type, loadMegaImgs, { once: true }));
    // Tab past the last product (or Shift-Tab before the button) leaves the menu: it closes. A focus that goes nowhere
    // (a click on plain text, a Safari click on a link that takes no focus) is left to the click handler below.
    const megaItem = megaBtn.closest(".has-mega");
    megaItem.addEventListener("focusout", (e) => { if (e.relatedTarget && !megaItem.contains(e.relatedTarget)) setMega(false); });
  }
  if (langBtn) {
    const pickBox = langBtn.closest("[data-lang-pick]");
    langBtn.hidden = false;
    langList.hidden = true;
    pickBox.classList.add("is-switch");
    langBtn.addEventListener("click", () => setLangs(langList.hidden));
    pickBox.addEventListener("focusout", (e) => { if (e.relatedTarget && !pickBox.contains(e.relatedTarget)) setLangs(false); });
  }
  if (menuBtn) menuBtn.addEventListener("click", () => setDrawer(drawer.hidden));
  document.addEventListener("click", (e) => {
    if (mega && !mega.hidden && !e.target.closest("[data-mega], [data-mega-btn]")) setMega(false);
    if (langList && !langList.hidden && !e.target.closest("[data-lang-pick]")) setLangs(false);
    if (search && !search.hidden && !e.target.closest("[data-search], [data-search-btn]")) setSearch(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (mega && !mega.hidden) { setMega(false); megaBtn.focus(); }
    if (langList && !langList.hidden) { setLangs(false); langBtn.focus(); }
    if (drawer && !drawer.hidden) { setDrawer(false); menuBtn.focus(); }
    if (search && !search.hidden) { setSearch(false); searchBtn.focus(); }
  });
  if (drawer) drawer.addEventListener("click", (e) => {
    const link = e.target.closest("a[href]");
    if (!link || link.protocol === "mailto:") return;
    setDrawer(false);
    const hash = link.hash.slice(1);
    const target = hash && !link.dataset.productLink && link.pathname === location.pathname
      && document.getElementById(hash);
    if (!target) return; // product links have their own handler; other pages load normally
    // Navigate here instead of leaving it to the browser: Firefox moves to the fragment after the next frame and
    // blurs the focused element on the way, so a heading focused in requestAnimationFrame lost focus at random.
    e.preventDefault();
    target.scrollIntoView(); // follows the CSS scroll-behavior (smooth, or instant for reduced motion) and scroll-padding
    history.pushState(null, "", `#${hash}`);
    focusHeading(hash);
  });
  window.matchMedia("(min-width: 1001px)").addEventListener("change", (e) => { if (e.matches) setDrawer(false); });

  /* Product search: the header button opens a combobox over the products of this build (#search-data, written by the
     build into every page). A product is found by its name in the page's language or in English, a variety, another
     name it goes by or its category, whatever the case and accents ("pomarancze" finds Pomarańcze, "Suesskartoffel"
     Süßkartoffeln). Arrows move through the results, Enter opens one, Escape closes the box and gives focus back to the
     button. Without this file the button stays a link to the range grid on the home page. */
  const searchData = $("#search-data");
  const searchQ = $("[data-search-q]");
  const searchList = $("[data-search-list]");
  const searchStatus = $("[data-search-status]");
  const searchEmpty = $("[data-search-empty]");
  const unmark = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").replace(/ß/g, "ss");
  const fold = (text) => unmark(text.toLowerCase());
  // German typed without umlauts writes ae, oe, ue: the folded text keeps both spellings
  const UMLAUT = { ä: "ae", ö: "oe", ü: "ue" };
  const foldBoth = (text) => {
    const lower = text.toLowerCase();
    return `${unmark(lower)} ${unmark(lower.replace(/[äöü]/g, (c) => UMLAUT[c]))}`;
  };
  const S = searchData ? JSON.parse(searchData.textContent) : null;
  const entries = S ? S.items.map((item) => ({ ...item, name: fold(item.n), words: foldBoth([item.n, ...item.t, item.c].join(" ")) })) : [];
  const plural = S && new Intl.PluralRules(S.lang);
  let found = [], active = -1, announceTimer = 0;
  // the name first: at its start, then at the start of one of its words, then inside it; other matches after
  const rank = (entry, q) => {
    if (entry.name.startsWith(q)) return 0;
    if (entry.name.split(/[\s(]+/).some((w) => w.startsWith(q))) return 1;
    return entry.name.includes(q) ? 2 : 3;
  };
  const el = (tag, className, text = "") => Object.assign(document.createElement(tag), { className, textContent: text });
  const option = (entry, k) => {
    const a = Object.assign(el("a", "search-opt"), { id: `search-o-${k}`, href: entry.h, tabIndex: -1 });
    a.dataset.productLink = entry.id;
    a.setAttribute("role", "option");
    a.setAttribute("aria-selected", "false");
    const pic = el(entry.i ? "img" : "span", "search-pic");
    if (entry.i) Object.assign(pic, { src: entry.i, alt: "", width: 64, height: 48, decoding: "async" });
    const name = el("span", "search-name", entry.n);
    name.append(el("span", "sr-only", ", ")); // screen readers hear "Strawberries, Fresh Fruit"
    a.append(pic, name, el("span", "search-cat", entry.c));
    const li = el("li", "");
    li.setAttribute("role", "none");
    li.append(a);
    return li;
  };
  const optionAt = (k) => searchList.children[k] && searchList.children[k].firstChild;
  const setActive = (k) => {
    active = k;
    $$("[role=option]", searchList).forEach((a, i) => a.setAttribute("aria-selected", String(i === k)));
    const on = optionAt(k);
    if (on) { searchQ.setAttribute("aria-activedescendant", on.id); on.scrollIntoView({ block: "nearest" }); }
    else searchQ.removeAttribute("aria-activedescendant");
  };
  // the count is read out once typing pauses, not at every letter
  const announce = (text) => {
    clearTimeout(announceTimer);
    if (!text) { searchStatus.textContent = ""; return; }
    announceTimer = setTimeout(() => { searchStatus.textContent = text; }, 250);
  };
  const matches = (q) => {
    const words = q.split(" ");
    return entries.map((entry, i) => [entry, i]).filter(([entry]) => words.every((w) => entry.words.includes(w)))
      .sort(([a, i], [b, j]) => rank(a, q) - rank(b, q) || i - j).map(([entry]) => entry);
  };
  const renderSearch = () => {
    const query = searchQ.value.trim(), q = fold(query).replace(/\s+/g, " ");
    found = q ? matches(q) : [];
    searchList.replaceChildren(...found.map(option));
    searchList.hidden = !found.length;
    searchQ.setAttribute("aria-expanded", String(found.length > 0));
    searchEmpty.hidden = !q || found.length > 0;
    setActive(-1);
    if (!q) announce("");
    else if (found.length) announce(fill(S.count[plural.select(found.length)] || S.count.other, { n: found.length }));
    else announce(fill(S.none, { q: query }));
  };
  function setSearch(open) {
    if (!searchBtn || search.hidden === !open) return;
    if (open) { setMega(false); setLangs(false); setDrawer(false); }
    search.hidden = !open;
    searchBtn.setAttribute("aria-expanded", String(open));
    setSolid();
    if (open) { renderSearch(); searchQ.focus(); }
  }
  if (searchBtn && S) {
    $("[data-search-link]").hidden = true;
    searchBtn.hidden = false;
    searchBtn.addEventListener("click", () => setSearch(search.hidden));
    searchQ.addEventListener("input", renderSearch);
    searchQ.addEventListener("keydown", (e) => {
      const n = found.length;
      if (!n || e.isComposing || !["ArrowDown", "ArrowUp", "Enter"].includes(e.key)) return;
      e.preventDefault();
      if (e.key === "ArrowDown") setActive((active + 1) % n);
      else if (e.key === "ArrowUp") setActive(active <= 0 ? n - 1 : active - 1);
      else optionAt(Math.max(active, 0)).click(); // Enter: the marked result, or the first
    });
    // a chosen result (or the link to the whole range) closes the box; a product of this page then opens in place (the
    // product links' handler below)
    search.addEventListener("click", (e) => { if (e.target.closest("[role=option], [data-search-empty] a")) setSearch(false); });
    $("[data-search-close]", search).addEventListener("click", () => { setSearch(false); searchBtn.focus(); });
    // Tab past the box (or Shift-Tab before the field) leaves it: it closes
    search.addEventListener("focusout", (e) => { if (e.relatedTarget && !search.contains(e.relatedTarget)) setSearch(false); });
  }

  /* Which section the visitor is reading; language links carry it as the hash */
  let anchor = "";
  const langLinks = $$("[data-lang-link]");
  const setAnchor = (id) => {
    anchor = id || "";
    langLinks.forEach((a) => {
      const base = a.getAttribute("href").split("#")[0];
      a.setAttribute("href", anchor ? `${base}#${anchor}` : base);
    });
  };

  /* Email chooser. A mailto link opens the email program the computer has registered, and when that program is
     missing or retired (Windows Mail, 2024) the click does nothing at all. So on computers every email link opens a
     small chooser instead: the email program, Gmail or Outlook on the web with the same address, subject and text,
     or the address to copy. Phones and tablets keep the direct link: they come with a mail app. The test is a
     preference, not a guarantee: an Android tablet in desktop mode reports Linux and gets the chooser, which does no
     harm, since its first item is the same mailto link. */
  const pick = $("[data-mailpick]");
  // By operating system, not by pointer: a Windows tablet in tablet mode has a coarse pointer and still no mail app
  const mobileOS = () => /Android|iPhone|iPad|iPod/.test(navigator.userAgent)
    || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); // iPadOS reports itself as a Mac
  // RFC 6068: "+" is a literal plus, not a space, so the query is decoded pair by pair instead of with URLSearchParams.
  // Throws on a malformed escape; the click then falls through to the plain link.
  const parseMailto = (href) => {
    const m = /^mailto:([^?#]*)(?:\?([^#]*))?/i.exec(href);
    const mail = { to: decodeURIComponent(m[1]), subject: "", body: "" };
    (m[2] || "").split("&").forEach((pair) => {
      const i = pair.indexOf("=");
      if (i < 1) return;
      const key = decodeURIComponent(pair.slice(0, i)).toLowerCase();
      if (key === "subject" || key === "body") mail[key] = decodeURIComponent(pair.slice(i + 1));
    });
    return mail;
  };
  let pickFrom = null;
  const closePick = (refocus) => {
    if (!pick || pick.hidden) return;
    pick.hidden = true;
    if (refocus && pickFrom && pickFrom.isConnected && !pickFrom.closest("[inert]")) pickFrom.focus({ preventScroll: true });
    pickFrom = null;
  };
  // Beside the link: below it when there is room, otherwise above (the dock sits at the bottom of the screen). It
  // follows the link while the page scrolls (a click often lands while a smooth or touchpad scroll is still running)
  // and closes once the link has left the screen. CSS caps its height to the window, so it never runs off the bottom.
  function placePick() {
    if (!pick || pick.hidden || !pickFrom) return;
    const r = pickFrom.getBoundingClientRect();
    // gone from the screen: scrolled away, hidden (another product tab) or made inert (the dock as it leaves)
    if (r.bottom < 0 || r.top > window.innerHeight || (!r.width && !r.height) || pickFrom.closest("[inert]")) {
      closePick(pick.contains(document.activeElement));
      return;
    }
    const w = pick.offsetWidth, h = pick.offsetHeight, gap = 8, edge = 12;
    const below = r.bottom + gap + h <= window.innerHeight - edge;
    const top = below ? r.bottom + gap : r.top - gap - h;
    pick.style.top = `${Math.max(edge, Math.min(top, window.innerHeight - h - edge))}px`;
    pick.style.left = `${Math.max(edge, Math.min(r.left, window.innerWidth - w - edge))}px`;
  }
  const openPick = (link, mail) => {
    // The enquiry builder keeps its full draft here when the draft is too long for a mailto link (MAILTO_LIMIT);
    // the web compose pages take it whole.
    const body = link.dataset.body ?? mail.body;
    const q = (pairs) => pairs.filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&");
    const outlook = q([["to", mail.to], ["subject", mail.subject], ["body", body]]);
    const hrefs = {
      app: link.href,
      gmail: `https://mail.google.com/mail/?${q([["view", "cm"], ["fs", "1"], ["to", mail.to], ["su", mail.subject], ["body", body]])}`,
      m365: `https://outlook.office.com/mail/deeplink/compose?${outlook}`,
      live: `https://outlook.live.com/mail/0/deeplink/compose?${outlook}`,
    };
    $$("[data-mp]", pick).forEach((a) => { a.href = hrefs[a.dataset.mp]; });
    $("[data-mp-addr]", pick).textContent = mail.to;
    $("[data-mp-status]", pick).textContent = "";
    pickFrom = link;
    pick.hidden = false;
    placePick();
    $("[data-mp]", pick).focus();
  };
  if (pick) {
    document.addEventListener("click", (e) => {
      const link = e.target.closest('a[href^="mailto:"]');
      if (link && !pick.contains(link) && !mobileOS() && !e.defaultPrevented
          && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) { // modified clicks keep their browser meaning
        let mail;
        try { mail = parseMailto(link.href); } catch (err) { return; }
        e.preventDefault();
        if (pickFrom === link) closePick(true); else openPick(link, mail);
        return;
      }
      if (!pick.hidden && !pick.contains(e.target)) closePick(false);
    });
    // The email opens in the program or a new tab; focus goes back to the button the visitor started from
    pick.addEventListener("click", (e) => { if (e.target.closest("[data-mp], [data-mp-close]")) closePick(true); });
    $("[data-mp-copy]", pick).addEventListener("click", async (e) => {
      const btn = e.currentTarget, st = $("[data-mp-status]", pick), addr = $("[data-mp-addr]", pick);
      try {
        await navigator.clipboard.writeText(addr.textContent);
        st.textContent = btn.dataset.copied;
      } catch (err) {
        getSelection().selectAllChildren(addr);
        st.textContent = btn.dataset.copyFail;
      }
      placePick(); // the status line makes it taller
    });
    // Tab stays inside while it is open, so leaving it never drops focus at the end of the page, where it sits
    pick.addEventListener("keydown", (e) => {
      if (e.key !== "Tab") return;
      const items = $$("a[href], button", pick), first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closePick(true); });
    let placing = false;
    const follow = () => {
      if (pick.hidden || placing) return;
      placing = true;
      requestAnimationFrame(() => { placing = false; placePick(); });
    };
    window.addEventListener("resize", follow);
    window.addEventListener("scroll", follow, { passive: true });
  }

  if (!T) return; // legal pages stop here

  /* Hero slider */
  const hero = $("[data-hero]");
  if (hero) {
    const slides = $$("[data-slide]", hero);
    const bars = $$("[data-bar]", hero);
    const count = $("[data-count]", hero);
    const toggle = $("[data-toggle]", hero);
    const live = $("[data-slides]", hero);
    const ctrl = $("[data-ctrl]", hero);
    const ms = 7000;
    const slideCtas = $$("[data-slide-cta]", hero); // the in-page button that belongs to each slide
    const ui = $(".hero-ui", hero); // the copy stands on the button block, which wraps to more rows in some languages
    if ("ResizeObserver" in window) new ResizeObserver(() => hero.style.setProperty("--ui-h", `${ui.offsetHeight}px`)).observe(ui);
    let index = 0, timer = 0, startedAt = 0, remaining = ms, playing = !reduceMotion.matches, held = false;
    const holds = new Set(); // hover, focus and a hidden tab hold the slide independently
    ctrl.hidden = false;

    // the tall photo's <source> comes first in each slide, so its srcset is set before the image starts loading
    const loadRest = () => slides.forEach((s) => {
      $$("[data-srcset]", s).forEach((el) => { el.srcset = el.dataset.srcset; el.removeAttribute("data-srcset"); });
      const img = $("img[data-src]", s);
      if (img) { img.src = img.dataset.src; img.removeAttribute("data-src"); }
    });
    if (document.readyState === "complete") loadRest(); else window.addEventListener("load", loadRest, { once: true });

    const schedule = (delay) => {
      clearTimeout(timer);
      remaining = delay;
      if (!playing || held) return;
      startedAt = performance.now();
      timer = setTimeout(() => go(index + 1), delay);
    };
    const restartBar = () => {
      bars.forEach((b, i) => { b.classList.toggle("is-active", i === index); b.classList.toggle("is-done", i < index); });
      const bar = bars[index];
      if (bar) { const fillEl = bar.firstElementChild; fillEl.style.animation = "none"; void fillEl.offsetWidth; fillEl.style.animation = ""; }
    };
    function go(n) {
      index = (n + slides.length) % slides.length;
      slides.forEach((s, i) => {
        const on = i === index;
        s.classList.toggle("is-active", on);
        s.classList.toggle("is-entering", on);
        s.setAttribute("aria-hidden", String(!on));
      });
      if (count) count.textContent = String(index + 1).padStart(2, "0");
      slideCtas.forEach((a) => { a.hidden = !a.dataset.slideCta.split(" ").includes(String(index)); });
      restartBar();
      schedule(ms);
    }
    const showPlaying = (on) => {
      playing = on;
      hero.classList.toggle("is-playing", on);
      toggle.setAttribute("aria-label", on ? toggle.dataset.labelPause : toggle.dataset.labelPlay);
      live.setAttribute("aria-live", on ? "off" : "polite");
    };
    const setPlaying = (on) => {
      showPlaying(on);
      if (on) { restartBar(); schedule(ms); } else clearTimeout(timer);
    };
    const hold = (on) => {
      if (held === on) return;
      held = on;
      hero.classList.toggle("is-held", on);
      if (!playing) return;
      if (on) { clearTimeout(timer); remaining = Math.max(0, remaining - (performance.now() - startedAt)); }
      else schedule(remaining);
    };
    const setHold = (reason, on) => {
      if (on) holds.add(reason); else holds.delete(reason);
      hold(holds.size > 0);
    };
    $("[data-prev]", hero).addEventListener("click", () => go(index - 1));
    $("[data-next]", hero).addEventListener("click", () => go(index + 1));
    toggle.addEventListener("click", () => setPlaying(!playing));
    const heroUi = $(".hero-ui", hero); // the hero fills the screen, so only hovering its buttons holds the slide
    heroUi.addEventListener("mouseenter", () => setHold("hover", true));
    heroUi.addEventListener("mouseleave", () => setHold("hover", false));
    // Keyboard focus holds the slide (WAI-ARIA carousel); a mouse click also focuses its button, which must not.
    // Re-read the focus on every change, so keyboard focus followed by a click inside the hero releases the hold.
    const syncFocusHold = () => setHold("focus", hero.contains(document.activeElement) && document.activeElement.matches(":focus-visible"));
    hero.addEventListener("focusin", syncFocusHold);
    hero.addEventListener("focusout", () => requestAnimationFrame(syncFocusHold));
    hero.addEventListener("pointerdown", () => requestAnimationFrame(syncFocusHold));
    hero.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") go(index - 1);
      if (e.key === "ArrowRight") go(index + 1);
    });
    let x0 = null;
    hero.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") x0 = e.clientX; }, { passive: true });
    hero.addEventListener("pointerup", (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
    }, { passive: true });
    hero.addEventListener("pointercancel", () => { x0 = null; });
    document.addEventListener("visibilitychange", () => setHold("hidden", document.hidden));
    reduceMotion.addEventListener("change", (e) => { if (e.matches) setPlaying(false); });
    showPlaying(playing); // at start-up the progress bar animation is already fresh; no restart needed
    setHold("hidden", document.hidden);
    schedule(ms);
  }

  /* Product explorer (category pages) */
  const panels = new Map($$("[data-panel]").map((p) => [p.dataset.panel, p]));
  const exNav = $("[data-ex-nav]");
  const exLinks = $$("[data-ex-link]");
  const explorer = $("[data-explorer]");
  let current = panels.keys().next().value;
  // the product the dock asks about: the one last chosen in the explorer or the enquiry (on the home page, the
  // enquiry's first product until the visitor picks another)
  let dockProduct = current;
  const narrow = () => window.innerWidth <= 1000; // matches the CSS breakpoint where the product nav becomes a sticky strip
  const stickyOffset = () => hd.offsetHeight + (narrow() ? exNav.offsetHeight : 0) + 16;

  const statusText = (id) => {
    const p = T.products[id];
    return p.m.includes(month) ? T.status.inSeason : fill(T.status.nextFrom, { m: T.monthsLong[p.m0] });
  };
  panels.forEach((panel, id) => {
    const st = $("[data-status]", panel);
    if (st) { st.textContent = statusText(id); st.classList.toggle("is-in", T.products[id].m.includes(month)); }
  });

  /* Season strip under the hero: products in season this month, and those whose season opens next (the first
     following month in which any season starts) */
  const strip = $("[data-season-strip]");
  if (strip) {
    const inSeason = (id) => T.products[id].m.includes(month);
    const ids = [...new Set($$("[data-ss-p]", strip).map((a) => a.dataset.ssP))];
    const opening = [...Array(11).keys()].map((k) => (month + k + 1) % 12)
      .find((m) => ids.some((id) => T.products[id].m0 === m && !inSeason(id)));
    const rows = { now: ids.filter(inSeason), next: ids.filter((id) => opening !== undefined && T.products[id].m0 === opening && !inSeason(id)) };
    Object.entries(rows).forEach(([key, list]) => {
      const row = $(`[data-ss-row="${key}"]`, strip);
      row.hidden = !list.length;
      $$("[data-ss-p]", row).forEach((a) => { a.hidden = !list.includes(a.dataset.ssP); });
    });
    if (opening !== undefined) $("[data-ss-next]", strip).textContent = fill(T.status.opens, { m: T.monthsLong[opening] });
    strip.hidden = !rows.now.length && !rows.next.length;
  }

  const activate = (id, { scroll = false, animate = true, center = true } = {}) => {
    if (!panels.has(id)) return false;
    current = id;
    dockProduct = id;
    panels.forEach((panel, key) => {
      const on = key === id;
      panel.hidden = !on;
      panel.classList.remove("is-entering");
      if (on && animate && !reduceMotion.matches) { void panel.offsetWidth; panel.classList.add("is-entering"); }
    });
    exLinks.forEach((a) => {
      const on = a.dataset.exLink === id;
      if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      if (on && center && narrow()) { // reading layout here is costly, so only the phone strip pays it
        exNav.scrollTo({ left: a.offsetLeft - (exNav.clientWidth - a.offsetWidth) / 2, behavior: reduceMotion.matches ? "auto" : "smooth" });
      }
    });
    if (scroll) {
      const target = narrow() ? panels.get(id) : explorer;
      const y = target.getBoundingClientRect().top + window.scrollY - stickyOffset();
      window.scrollTo({ top: y, behavior: reduceMotion.matches ? "auto" : "smooth" });
    }
    updateDock();
    syncEnquiry(id);
    setAnchor(id);
    return true;
  };

  exLinks.forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    activate(a.dataset.exLink, { scroll: true }); // a product picked low in the list must not leave its photo above the screen
    history.replaceState(null, "", `#${a.dataset.exLink}`);
  }));
  // one listener for every product link, so the search results written later are covered too
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-product-link]");
    const id = a && a.dataset.productLink;
    if (!panels.has(id)) return; // a product on another category page: the link loads it
    e.preventDefault();
    setMega(false);
    setDrawer(false);
    activate(id, { scroll: true });
    history.replaceState(null, "", `#${id}`);
    focusHeading(`${id}-h`);
  });
  window.addEventListener("hashchange", () => activate(location.hash.slice(1), { scroll: true }));

  /* Product galleries: arrows (and a swipe on touch screens) step through a product's photos, main photo first */
  $$("[data-gallery]").forEach((fig) => {
    const shots = $$("[data-shot]", fig);
    const count = $("[data-shot-n]", fig);
    let at = 0;
    const show = (i) => {
      shots[at].hidden = true;
      at = (i + shots.length) % shots.length;
      shots[at].hidden = false;
      count.textContent = `${at + 1} / ${shots.length}`;
    };
    $("[data-shot-prev]", fig).addEventListener("click", () => show(at - 1));
    $("[data-shot-next]", fig).addEventListener("click", () => show(at + 1));
    let x0 = null;
    fig.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    fig.addEventListener("touchend", (e) => {
      const dx = x0 === null ? 0 : e.changedTouches[0].clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 40) show(at + (dx < 0 ? 1 : -1));
    });
  });

  /* Season calendar */
  $$(`[data-cal] [data-m="${month}"]`).forEach((c) => c.classList.add("is-now"));
  const cal = $("[data-cal]");
  // The bars grow in once the table's top passes the lowest fifth of the window. A share of the table (threshold) never
  // shows when the table is taller than five windows: on a 320 px phone the bars stayed empty (2026-10-24).
  if (cal && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { cal.classList.add("is-in"); io.disconnect(); }
    }), { rootMargin: "0px 0px -20% 0px" });
    io.observe(cal);
  } else if (cal) cal.classList.add("is-in");

  /* A live row: pointing at a product (after a short pause, so crossing rows does not flicker), focusing its name or
     tapping its months marks the row and shows a tip above the bar with the product, its months and its status.
     One state decides: a pin (tap) wins over focus, focus over the pointer. Escape hides the tip until the pointer or
     focus leaves that row and comes back. The tip is visual only: each name carries the same sentence through
     aria-describedby. It is fixed to the window, outside the scroller that would clip it. */
  const tip = $("[data-cal-tip]");
  if (cal && tip) {
    const scroller = $("[data-cal-scroll]"), wrap = $("[data-cal-wrap]");
    const heads = new Map($$("thead th[data-m]", cal).map((th) => [Number(th.dataset.m), th]));
    const nowHead = heads.get(month);
    if (nowHead) {
      const label = document.createElement("span");
      label.className = "cal-now"; label.setAttribute("aria-hidden", "true"); label.textContent = T.now;
      nowHead.prepend(label);
    }
    $$("tr[data-row]", cal).forEach((row) => {
      const inSeason = T.products[row.dataset.row].m.includes(month);
      row.classList.toggle("is-in", inSeason);
      // the dot is visual; its meaning reaches screen readers with the row's own sentence
      if (inSeason) $(`#cal-d-${row.dataset.row}`).textContent += `. ${T.status.inSeason}`;
    });
    const legend = $("[data-cal-legend]");
    if (legend) legend.hidden = false;
    const state = { pin: null, focus: null, hover: null, muted: null };
    // pending: what the hover timer will show (a row, or null for a cell outside the rows); undefined when idle
    let shown = null, hoverTimer = 0, leaveTimer = 0, pending;
    const activeRow = () => {
      const row = state.pin || state.focus || state.hover;
      return row && row !== state.muted ? row : null;
    };
    const fillTip = (row) => {
      const p = T.products[row.dataset.row];
      $("[data-tip-name]", tip).textContent = $(".cal-p a", row).textContent;
      $("[data-tip-span]", tip).textContent = `${T.monthsLong[p.m0]} – ${T.monthsLong[p.m1]}`;
      const st = $("[data-tip-status]", tip), inSeason = p.m.includes(month);
      st.textContent = inSeason ? T.status.inSeason : fill(T.status.nextFrom, { m: T.monthsLong[p.m0] });
      st.classList.toggle("is-in", inSeason);
    };
    const hideTip = () => { tip.classList.remove("is-shown"); tip.hidden = true; };
    // A row's longest run of season cells: a season that wraps past August (Aug..Nov) shows as two runs in the
    // September-to-August calendar, and the tip points at the longer one.
    const longestRun = (row) => {
      let best = [], run = [];
      $$("td", row).forEach((td) => {
        run = td.classList.contains("on") ? [...run, td] : [];
        if (run.length > best.length) best = run;
      });
      return best;
    };
    // Above the middle of the bar, 12 px inside the window and 8 px off the bar; below it when the fixed header would
    // cover it. Hidden while the bar is off screen (scrolled away vertically or inside the scroller).
    function placeTip() {
      const row = activeRow();
      if (!row) return;
      const bars = longestRun(row);
      if (!bars.length) return;
      const a = bars[0].getBoundingClientRect(), b = bars[bars.length - 1].getBoundingClientRect();
      const box = scroller.getBoundingClientRect();
      const left = Math.max(a.left, box.left), right = Math.min(b.right, box.right);
      const barTop = a.top + 12, barBottom = a.bottom - 12; // the active bar's inset (--bar-in)
      if (right <= left || a.bottom < 0 || a.top > window.innerHeight) { hideTip(); return; }
      tip.hidden = false;
      const w = tip.offsetWidth, h = tip.offsetHeight, edge = 12, gap = 8;
      // on phones the month row sticks under the header, so it counts as part of it
      const months = cal.tHead, stuck = getComputedStyle(months).position === "sticky";
      const headBottom = Math.max(hd ? hd.getBoundingClientRect().bottom : 0, stuck ? months.getBoundingClientRect().bottom : 0);
      const cx = (left + right) / 2;
      const x = Math.max(edge, Math.min(cx - w / 2, window.innerWidth - w - edge));
      const below = barTop - gap - h < Math.max(edge, headBottom + edge);
      let y = below ? barBottom + gap : barTop - gap - h;
      y = Math.max(edge, Math.min(y, window.innerHeight - h - edge));
      tip.classList.toggle("is-below", below);
      tip.style.left = `${Math.round(x)}px`;
      tip.style.top = `${Math.round(y)}px`;
      tip.style.setProperty("--ax", `${Math.round(Math.max(14, Math.min(cx - x, w - 14)))}px`);
      requestAnimationFrame(() => tip.classList.add("is-shown"));
    }
    const render = () => {
      const row = activeRow();
      if (row !== shown) {
        if (shown) shown.classList.remove("is-active");
        heads.forEach((th) => th.classList.remove("is-span"));
        shown = row;
        cal.classList.toggle("has-active", !!row);
        if (row) {
          row.classList.add("is-active");
          T.products[row.dataset.row].m.forEach((m) => heads.get(m).classList.add("is-span"));
          fillTip(row);
          tip.classList.remove("is-shown");
        }
      }
      if (row) placeTip(); else hideTip();
    };
    const set = (key, row) => {
      if (state[key] === row) return;
      state[key] = row;
      if (state.muted && state.muted !== state.focus && state.muted !== state.hover && state.muted !== state.pin) state.muted = null;
      render();
    };
    // Pointer: a mouse only; touch and pen use the tap below
    const rowAt = (target) => target.closest && target.closest("tr[data-row]");
    cal.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      clearTimeout(leaveTimer);
      const row = rowAt(e.target);
      if (row === state.hover) { clearTimeout(hoverTimer); pending = undefined; return; }
      if (row === pending) return; // a moving mouse must not restart the wait (user, 2026-10-20: the tip lagged)
      clearTimeout(hoverTimer);
      pending = row;
      hoverTimer = setTimeout(() => { pending = undefined; set("hover", row); }, 80);
    });
    const leave = () => { clearTimeout(hoverTimer); pending = undefined; clearTimeout(leaveTimer); leaveTimer = setTimeout(() => set("hover", null), 120); };
    cal.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") leave(); });
    // The tip may be hovered (WCAG 1.4.13): moving onto it keeps it open
    tip.addEventListener("pointerenter", () => { clearTimeout(leaveTimer); clearTimeout(hoverTimer); pending = undefined; });
    tip.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !cal.contains(e.relatedTarget)) leave(); });
    cal.addEventListener("focusin", (e) => set("focus", rowAt(e.target)));
    cal.addEventListener("focusout", (e) => { if (!cal.contains(e.relatedTarget)) set("focus", null); });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !activeRow()) return;
      state.muted = activeRow();
      if (state.pin === state.muted) { state.pin = null; state.muted = state.focus || state.hover ? state.muted : null; }
      render();
    });
    // A tap: pointerdown and pointerup of the same touch or pen within 8 px; a scroll gesture cancels it. Links keep
    // their own meaning (the name opens the product). A tap on a row pins it, on the same row again or outside unpins.
    let down = null;
    document.addEventListener("pointerdown", (e) => {
      down = e.pointerType !== "mouse" && e.isPrimary ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
    }, { passive: true });
    document.addEventListener("pointercancel", () => { down = null; }, { passive: true });
    document.addEventListener("pointerup", (e) => {
      const tap = down && down.id === e.pointerId && Math.hypot(e.clientX - down.x, e.clientY - down.y) <= 8;
      down = null;
      if (!tap || e.target.closest("a, button")) return;
      const row = cal.contains(e.target) ? rowAt(e.target) : null;
      if (row) { state.muted = null; set("pin", state.pin === row ? null : row); }
      else if (state.pin && !tip.contains(e.target)) set("pin", null);
    }, { passive: true });
    // Scrolling moves the rows under a still pointer without any pointer event, so a hover tip would name the wrong
    // row: drop it, and the next pointer move finds the row really underneath. Focus and pins follow their row.
    let placing = false;
    const follow = () => {
      if (state.hover && !state.pin && !state.focus) { clearTimeout(hoverTimer); set("hover", null); return; }
      if (placing || !activeRow()) return;
      placing = true;
      requestAnimationFrame(() => { placing = false; placeTip(); });
    };
    window.addEventListener("scroll", follow, { passive: true });
    scroller.addEventListener("scroll", follow, { passive: true });
    // The scroller takes focus and gets its edge fade only while it really scrolls (641-1000 px)
    const sizeUp = () => {
      const scrolls = scroller.scrollWidth > scroller.clientWidth + 1;
      if (scrolls) { scroller.tabIndex = 0; scroller.setAttribute("role", "region"); }
      else { scroller.removeAttribute("tabindex"); scroller.removeAttribute("role"); }
      wrap.classList.toggle("is-more", scrolls && scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 1);
    };
    sizeUp();
    scroller.addEventListener("scroll", () => wrap.classList.toggle("is-more",
      scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 1), { passive: true });
    window.addEventListener("resize", () => { sizeUp(); follow(); });
  }

  /* Enquiry builder */
  const form = $("[data-enquiry]");
  const field = (k) => $(`[data-eq="${k}"]`, form);
  const msg = $("[data-eq-message]", form);
  const eqMail = $("[data-eq-mail]", form);
  const eqWa = $("[data-eq-wa]", form);
  const status = $("[data-eq-status]", form);
  const E = T.enquiry; // visible labels in the page language
  const O = T.out; // outgoing messages: always English, the language of correspondence
  const quick = (id) => T.products[id].q; // the product buttons' price request, from build.py Links.quick
  let edited = false, tooLong = false;
  const val = (k) => field(k).value.trim();
  const productId = () => field("product").value;
  const subject = () => fill(O.subject, { p: O.p[productId()] });
  // A line whose field the visitor left empty is left out (build.py without_empty_lines does the same)
  const compose = () => {
    const map = {
      p: O.p[productId()],
      v: field("variety").value || (T.products[productId()].v.length ? O.any : ""), // no variety line for frozen
      vol: val("volume"),
      port: val("port"),
      m: field("month").value === "" ? O.any : O.monthsLong[Number(field("month").value)],
      c: val("company"),
    };
    const kept = O.body.split("\n").filter((line) => ![...line.matchAll(/\{(\w+)\}/g)].some(([, k]) => map[k] === ""));
    return fill(kept.join("\n"), map);
  };
  const refreshLinks = () => {
    const full = mailHref(subject(), msg.value);
    const over = full.length > MAILTO_LIMIT; // then open the email with the subject only and say why
    eqMail.href = over ? mailHref(subject(), "") : full;
    eqMail.dataset.body = msg.value; // the email chooser hands the whole draft to Gmail and Outlook on the web
    eqWa.href = waHref(msg.value);
    if (over !== tooLong) { tooLong = over; status.textContent = over ? E.tooLong : ""; }
  };
  const refresh = () => { if (!edited) msg.value = compose(); refreshLinks(); };
  const fillVarieties = () => {
    const sel = field("variety");
    const p = T.products[productId()];
    sel.replaceChildren(new Option(E.any, ""), ...p.v.map((v, i) => new Option(p.vl[i], v)));
    $("[data-eq-variety-field]", form).hidden = !p.v.length; // a frozen product has none to choose
  };
  function syncEnquiry(id) {
    if (!form || edited || productId() === id) return;
    field("product").value = id;
    fillVarieties();
    refresh();
  }
  if (form) {
    form.addEventListener("submit", (e) => e.preventDefault());
    field("product").addEventListener("change", () => { fillVarieties(); refresh(); dockProduct = productId(); updateDock(); });
    ["variety", "month"].forEach((k) => field(k).addEventListener("change", refresh));
    ["volume", "port", "company"].forEach((k) => field(k).addEventListener("input", refresh));
    msg.addEventListener("input", () => { edited = true; refreshLinks(); });
    $("[data-eq-copy]", form).addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      try {
        await navigator.clipboard.writeText(msg.value);
        status.textContent = btn.dataset.copied;
      } catch (err) {
        msg.focus(); msg.select();
        status.textContent = btn.dataset.copyFail;
      }
    });
    refresh();
    form.classList.add("is-ready");
    dockProduct = dockProduct || productId();
  }

  /* Contact dock: visible between the hero and the contact section, except while the enquiry form is on screen (it
     would cover the message box and repeat the form's own send buttons) */
  const dock = $("[data-dock]");
  const dockMail = $("[data-dock-mail]");
  const dockWa = $("[data-dock-wa]");
  const seen = { hero: Boolean(hero), contact: false, enquiry: false, products: false };
  function updateDock() {
    if (!dock) return;
    dockMail.href = mailHref(fill(O.subject, { p: O.p[dockProduct] }), quick(dockProduct));
    dockWa.href = waHref(quick(dockProduct));
    // on a computer each product panel has its own price buttons, and the dock would cover the last spec row
    const on = !seen.hero && !seen.contact && !seen.enquiry && !(seen.products && !narrow());
    dock.classList.toggle("is-on", on);
    dock.inert = !on || (drawer && !drawer.hidden);
    placePick(); // the observers decide after the last scroll event: an email chooser opened from the dock closes here
  }
  if (dock && "IntersectionObserver" in window) {
    dock.hidden = false;
    document.body.classList.add("has-dock");
    const watch = (el, key) => el && new IntersectionObserver(([en]) => { seen[key] = en.isIntersecting; updateDock(); }).observe(el);
    watch(hero, "hero");
    watch($("#contact"), "contact");
    watch(form, "enquiry");
    watch(explorer, "products");
    window.addEventListener("resize", updateDock, { passive: true }); // the products rule above depends on narrow()
  }

  /* How we work: a tap on a step gives a short press and leaves nothing selected */
  let press = null;
  $$(".step").forEach((step) => {
    step.addEventListener("pointerdown", (e) => { press = e.pointerType !== "mouse" ? { x: e.clientX, y: e.clientY } : null; }, { passive: true });
    step.addEventListener("pointercancel", () => { press = null; }, { passive: true });
    step.addEventListener("pointerup", (e) => {
      if (!press || Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8 || reduceMotion.matches) return;
      press = null;
      step.classList.remove("is-pressed"); void step.offsetWidth; step.classList.add("is-pressed");
      setTimeout(() => step.classList.remove("is-pressed"), 450);
    }, { passive: true });
  });

  /* Entrances: section headings and their first lines rise in once, and the steps of How we work draw in one after
     another, as they reach the screen. Nothing is hidden until the observer is in place (.rv), what is already on
     screen shows at once, and a page opened at an anchor shows everything. If the observer never reports, a timer
     reveals all; reduced motion is handled in the CSS, also when it is switched on while the page is open. */
  const entering = $$(".reveal, .step");
  if (entering.length && "IntersectionObserver" in window && !location.hash) {
    let reported = false;
    const show = (els, stepMs) => els.forEach((el, i) => {
      el.style.setProperty("--rd", `${i * (el.matches(".step") ? 120 : stepMs)}ms`);
      el.classList.add("is-in");
    });
    const eo = new IntersectionObserver((entries) => {
      reported = true;
      const hits = entries.filter((en) => en.isIntersecting).map((en) => en.target);
      hits.forEach((el) => eo.unobserve(el));
      show(hits, 60);
    }, { threshold: 0.1 });
    const inView = (el) => { const r = el.getBoundingClientRect(); return r.top < window.innerHeight && r.bottom > 0; };
    const showVisible = () => entering.filter((el) => !el.classList.contains("is-in") && inView(el))
      .forEach((el) => { eo.unobserve(el); el.classList.add("is-in"); });
    entering.forEach((el) => { if (inView(el)) el.classList.add("is-in"); else eo.observe(el); });
    doc.classList.add("rv");
    window.addEventListener("load", showVisible, { once: true });
    window.addEventListener("pageshow", (e) => { if (e.persisted) showVisible(); });
    window.addEventListener("hashchange", () => entering.forEach((el) => el.classList.add("is-in")), { once: true });
    setTimeout(() => { if (!reported) entering.forEach((el) => el.classList.add("is-in")); }, 1500);
  }

  /* Track the section in view for the language switch */
  if ("IntersectionObserver" in window) {
    const so = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const key = en.target.dataset.section;
      setAnchor(key === "products" && current ? current : key); // a category page keeps the open product
    }), { rootMargin: "-45% 0px -50% 0px" });
    $$("[data-section]").forEach((s) => so.observe(s));
    if (hero) new IntersectionObserver(([en]) => { if (en.isIntersecting) setAnchor(""); }, { rootMargin: "-45% 0px -50% 0px" }).observe(hero);
  }

  /* Start: honour a product hash from another page or language; then let CSS stop gating the panels */
  const start = location.hash.slice(1);
  if (panels.has(start)) {
    activate(start, { animate: false });
    requestAnimationFrame(() => activate(start, { scroll: true, animate: false }));
  } else {
    activate(current, { animate: false, center: false });
    setAnchor(""); // the section observers take over from here
  }
  doc.classList.add("ex-ready");
})();
