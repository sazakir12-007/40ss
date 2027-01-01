(() => {
  const DEFAULTS = { theme: "auto", direction: "vertical", font: "amiri", autoSec: 30, size: 30, showTr: true, showEn: true, showSrc: true };
  const store = {
    get(k, d) { try { const v = localStorage.getItem("40ss:" + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("40ss:" + k, JSON.stringify(v)); } catch {} },
  };

  const settings = { ...DEFAULTS, ...store.get("settings", {}) };
  let current = store.get("current", null);
  let data = null;

  // Replaced with the number in version.txt when the site is published (scripts/stamp-version.sh).
  const APP_VERSION = "dev";
  const $ = (id) => document.getElementById(id);
  // True when shown inside another page, e.g. the WordPress plugin's frame.
  const embedded = window.self !== window.top;
  const main = $("main");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function applySettings() {
    const root = document.documentElement;
    root.dataset.theme = settings.theme;
    root.style.setProperty("--ar-size", settings.size + "px");
    root.dataset.arFont = settings.font;
    document.body.classList.toggle("horizontal", settings.direction === "horizontal");
    document.querySelector('meta[name="theme-color"]').content =
      getComputedStyle(root).getPropertyValue("--bar").trim() || "#0f5c4d";
    store.set("settings", settings);
  }

  const SECTIONS = {
    salawat: { ar: "الصَّلَوَاتُ", en: "Salawat", range: "1 – 25" },
    salaam: { ar: "السَّلَامُ", en: "Salaam", range: "26 – 40" },
  };
  const sectionHtml = (type) => {
    const s = SECTIONS[type];
    return `<header class="section-title">
      <div class="st-ar" lang="ar">${s.ar}</div>
      <div class="st-en">${s.en}</div>
      <div class="st-range">${s.range}</div>
    </header>`;
  };

  function itemHtml(it, heading = "") {
    const src = settings.showSrc
      ? `<div class="src">
          ${it.source ? `<h3>Source</h3><div>${esc(it.source)}</div>` : `<h3>Source</h3><div>Reference pending verification.</div>`}
          ${it.benefits?.length ? `<h3>Virtue</h3><ul>${it.benefits.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : ""}
          ${it.note ? `<div class="note">Note: ${esc(it.note)}</div>` : ""}
        </div>`
      : "";
    return `<article class="card${it.id === current ? " current" : ""}" data-id="${it.id}">
      ${heading}
      <div class="meta">
        <span class="num">${it.id}</span>
      </div>
      <div class="ar" lang="ar">${esc(it.arabic)}</div>
      ${settings.showTr ? `<p class="tr">${esc(it.transliteration)}</p>` : ""}
      ${settings.showEn ? `<p class="en">${esc(it.translation_en)}</p>` : ""}
      ${src}
    </article>`;
  }

  function openingHtml() {
    const o = data.opening;
    return `<section class="card extra opening">
      <h2 class="opening-title">Salutations Upon the Messenger Muhammad <span class="pbuh">Sallallahu Alayhi Wa Sallam</span> from Ahaadeeth</h2>
      <div class="ar" lang="ar">${esc(o.arabic)}</div>
      ${settings.showTr ? `<p class="tr">${esc(o.transliteration)}</p>` : ""}
      ${settings.showEn ? `<p class="en">${esc(o.translation_en)}</p>` : ""}
    </section>`;
  }

  function virtuesHtml() {
    const v = data.virtues_verse;
    return `<section class="card extra virtues">
      <header class="section-title small"><div class="st-en">Virtues</div></header>
      <blockquote class="verse">
        <div class="ar" lang="ar">${esc(v.arabic)}</div>
        <p class="en">${esc(v.translation_en)}</p>
        <cite>${esc(v.reference)}</cite>
      </blockquote>
      <ul>${data.collection_benefits.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
    </section>`;
  }

  function spiritualHtml() {
    const s = data.spiritual_virtues;
    return `<section class="card extra spiritual">
      <header class="section-title small"><div class="st-en">${esc(s.title)}</div></header>
      ${s.intro.map((p) => `<p>${esc(p)}</p>`).join("")}
      <ol>${s.points.map((pt) => `<li>
        <h3>${esc(pt.title)}</h3>
        <p>${esc(pt.text)}</p>
        ${pt.bullets ? `<ul>${pt.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : ""}
      </li>`).join("")}</ol>
    </section>`;
  }

  function moreHtml() {
    // Kept in the data but hidden until more_salawaat_visible is set to true.
    const more = data.more_salawaat_visible ? data.more_salawaat || [] : [];
    if (!more.length) return "";
    return `<section class="card extra more">
      <header class="section-title small"><div class="st-en">More Salawaats…</div></header>
      ${more.map((m, i) => `<article class="more-item">
        <h3>${i + 1}. ${esc(m.title)}</h3>
        ${m.intro ? `<p class="more-intro">${esc(m.intro)}</p>` : ""}
        <div class="ar" lang="ar">${esc(m.arabic)}</div>
        ${settings.showTr ? `<p class="tr">${esc(m.transliteration)}</p>` : ""}
        ${settings.showEn ? `<p class="en">${esc(m.translation_en)}</p>` : ""}
      </article>`).join("")}
    </section>`;
  }

  function renderAbout() {
    $("aboutBody").innerHTML = `
      <p class="version">Version ${esc(APP_VERSION)}</p>
      <p>Maulana Ashraf Ali Thanvi (Rahmathulaahi Alayhi) originally compiled the 40 Durood and Salaam from Marfu' (directly attributed) Ahadith. He published them in his book titled <em>Zadus Saeed</em> (and also referenced them in <em>Nashrut-Teeb</em>).</p>
      <p>Shaykh al-Hadith Maulana Muhammad Zakariyya Kandhlawi (Rahmathulaahi Alayhi) famously popularized and re-narrated this exact compilation. He included it at the end of his widely read book <em>Faza'il-e-Durood Shareef</em> (Virtues of Durood) to share the blessings of the compilation with a wider audience.</p>
      <p>The collection consists of 25 forms of Durood (salutations of peace) and 15 forms of Salam (greetings of peace) extracted directly from prophetic traditions.</p>
      <h3 class="section-head">Note</h3>
      <p>Utmost care has been taken in compiling the text, transliteration and translation in this app. Should you find anything incorrect or not in order, kindly inform the developer so it can be corrected, in sha Allah. May Allah accept it from all of us.</p>
      <p>Developer contact: <a href="mailto:sazakir12@gmail.com">sazakir12@gmail.com</a></p>`;
  }

  const horizontal = () => settings.direction === "horizontal";

  function render() {
    if (!data) return;
    let html = "";
    let lastType = null;
    // Section titles sit above cards 1 and 26; when reading sideways they go inside the card's page.
    for (const it of data.items) {
      const heading = it.type !== lastType ? sectionHtml(it.type) : "";
      lastType = it.type;
      if (horizontal()) html += itemHtml(it, heading);
      else html += heading + itemHtml(it);
    }
    main.innerHTML = openingHtml() + html + virtuesHtml() + spiritualHtml() + moreHtml();
  }

  // Index of the page in view when reading sideways: 0 is the opening, 1–40 the items, then the virtues and spiritual virtues.
  // Sideways pages run right-to-left like an Arabic book, so scrollLeft is 0 or negative.
  const pageIndex = () => Math.round(Math.abs(main.scrollLeft) / (main.clientWidth || 1));
  const lastPage = () => main.querySelectorAll(":scope > .card").length - 1;
  const goToPage = (i, behavior = "auto") => main.scrollTo({ left: -i * main.clientWidth, behavior });

  function syncPos() {
    if (horizontal()) {
      const page = pageIndex(), n = data.items.length;
      const after = ["Virtues", "Spiritual virtues", "More Salawaats"];
      $("pagePos").textContent = page === 0 ? "Opening" : page > n ? after[page - n - 1] || "" : `${page} / ${n}`;
    }
    if (horizontal()) {
      $("toTop").hidden = pageIndex() === 0;
      $("toBottom").hidden = pageIndex() >= lastPage();
    } else {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      $("toTop").hidden = window.scrollY < window.innerHeight;
      $("toBottom").hidden = window.scrollY > max - window.innerHeight;
    }
  }

  // Re-render while keeping the reader on the same durood.
  function rerender() {
    const page = horizontal() ? pageIndex() : null;
    render();
    if (page !== null) goToPage(page);
    syncPos();
  }

  function showCurrent() {
    const i = data.items.findIndex((it) => it.id === current);
    if (horizontal()) goToPage(i + 1);
    else main.querySelector(".card.current")?.scrollIntoView({ block: "center" });
    syncPos();
  }

  function setCurrent(id) {
    current = id;
    store.set("current", current);
    main.querySelectorAll(".card.current").forEach((c) => c.classList.remove("current"));
    if (current) main.querySelector(`.card[data-id="${current}"]`)?.classList.add("current");
  }

  // Tap a card to mark it as the one being read; tap it again to clear.
  main.addEventListener("click", (e) => {
    const card = e.target.closest(".card[data-id]");
    if (!card || getSelection().toString()) return;
    const id = Number(card.dataset.id);
    setCurrent(current === id ? null : id);
  });

  // Auto scroll: highlight each durood in turn, moving on after the chosen time.
  let autoTimer = null, wakeLock = null;
  const autoOn = () => autoTimer !== null;

  function firstVisibleIndex() {
    if (horizontal()) return Math.min(Math.max(pageIndex() - 1, 0), data.items.length - 1);
    const top = document.querySelector(".bar").getBoundingClientRect().bottom;
    const cards = [...main.querySelectorAll(".card[data-id]")];
    const i = cards.findIndex((c) => c.getBoundingClientRect().bottom > top + 40);
    return i < 0 ? 0 : i;
  }

  function autoStep(i) {
    if (i >= data.items.length) { stopAuto(); toast("Completed"); return; }
    setCurrent(data.items[i].id);
    if (horizontal()) goToPage(i + 1, "smooth");
    else main.querySelector(`.card[data-id="${current}"]`)?.scrollIntoView({ block: "start", behavior: "smooth" });
    const bar = $("autoBar");
    bar.style.animation = "none";
    void bar.offsetWidth;
    bar.style.animation = `auto-progress ${settings.autoSec}s linear forwards`;
    autoTimer = setTimeout(() => autoStep(i + 1), settings.autoSec * 1000);
  }

  async function keepAwake() {
    try { if (autoOn() && navigator.wakeLock && document.visibilityState === "visible") wakeLock = await navigator.wakeLock.request("screen"); } catch {}
  }

  function startAuto() {
    const i = current ? data.items.findIndex((it) => it.id === current) : firstVisibleIndex();
    document.body.classList.add("auto");
    $("autoBtn").setAttribute("aria-label", "Stop auto scroll");
    autoTimer = 0;
    autoStep(Math.max(i, 0));
    keepAwake();
  }

  function stopAuto() {
    clearTimeout(autoTimer);
    autoTimer = null;
    document.body.classList.remove("auto");
    $("autoBtn").setAttribute("aria-label", "Start auto scroll");
    $("autoBar").style.animation = "none";
    wakeLock?.release().catch(() => {});
    wakeLock = null;
  }

  $("autoBtn").onclick = () => { if (data) autoOn() ? stopAuto() : startAuto(); };
  document.addEventListener("visibilitychange", keepAwake);

  // Menu
  const menu = $("menu");
  $("menuBtn").onclick = (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; };
  document.addEventListener("click", (e) => { if (!menu.contains(e.target)) menu.hidden = true; });

  // Settings dialog
  const dlg = $("settings");
  $("openSettings").onclick = () => {
    menu.hidden = true;
    $("themeSel").value = settings.theme;
    $("dirSel").value = settings.direction;
    dlg.querySelector(`input[name="font"][value="${settings.font}"]`).checked = true;
    $("autoSel").value = String(settings.autoSec);
    $("sizeRange").value = settings.size;
    $("sizeVal").textContent = settings.size + "px";
    $("showTr").checked = settings.showTr;
    $("showEn").checked = settings.showEn;
    $("showSrc").checked = settings.showSrc;
    if (!embedded) showOfflineStatus();
    dlg.showModal();
  };
  dlg.addEventListener("input", () => {
    const dirChanged = settings.direction !== $("dirSel").value;
    settings.theme = $("themeSel").value;
    settings.direction = $("dirSel").value;
    settings.font = dlg.querySelector('input[name="font"]:checked')?.value || settings.font;
    settings.autoSec = Number($("autoSel").value);
    settings.size = Number($("sizeRange").value);
    settings.showTr = $("showTr").checked;
    settings.showEn = $("showEn").checked;
    settings.showSrc = $("showSrc").checked;
    $("sizeVal").textContent = settings.size + "px";
    applySettings();
    if (dirChanged) { render(); showCurrent(); } else rerender();
  });

  // About dialog
  const about = $("about");
  $("openAbout").onclick = () => { menu.hidden = true; about.showModal(); };

  // Share: the native share sheet where available, otherwise copy the link.
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { t.hidden = true; }, 2500);
  }
  $("shareApp").onclick = async () => {
    menu.hidden = true;
    // Inside the WordPress plugin's frame, share the page that embeds the app.
    const url = embedded && document.referrer ? document.referrer : location.origin + location.pathname;
    const share = { title: "40 Darood wa Salam", text: "40 Darood wa Salam – 40 salawat and salaam upon the Prophet ﷺ to recite daily.", url };
    if (navigator.share) {
      try { await navigator.share(share); } catch {}
      return;
    }
    try { await navigator.clipboard.writeText(url); toast("Link copied"); }
    catch { prompt("Copy this link:", url); }
  };

  for (const d of [dlg, about]) d.addEventListener("click", (e) => { if (e.target === d) d.close(); });

  // Scroll-to-top button: back to the top, or to the first page when reading sideways.
  window.addEventListener("scroll", () => data && syncPos(), { passive: true });
  main.addEventListener("scroll", () => data && syncPos(), { passive: true });
  $("toTop").onclick = () => horizontal() ? goToPage(0, "smooth") : window.scrollTo({ top: 0, behavior: "smooth" });
  $("toBottom").onclick = () => horizontal()
    ? goToPage(lastPage(), "smooth")
    : window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" });

  document.addEventListener("keydown", (e) => {
    if (!data || !horizontal() || document.querySelector("dialog[open]")) return;
    if (e.key === "ArrowLeft") goToPage(Math.min(pageIndex() + 1, lastPage()), "smooth");
    if (e.key === "ArrowRight") goToPage(Math.max(pageIndex() - 1, 0), "smooth");
  });
  window.addEventListener("resize", () => { if (data && horizontal()) rerender(); });

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", applySettings);

  applySettings();
  fetch("data/40_durood.json")
    .then((r) => r.json())
    .then((j) => {
      data = j;
      render();
      renderAbout();
      showCurrent();
    })
    .catch(() => { main.innerHTML = `<p class="empty">Could not load data.</p>`; });

  // Offline support: register straight away so the app is saved on the first visit.
  // Saved means a service worker serves this page: it only becomes active after every core file is
  // cached. The cache lookup covers the first visit, before it takes over.
  async function offlineReady() {
    if (navigator.serviceWorker?.controller) return true;
    try { return !!(await caches.match("./")) && !!(await caches.match("data/40_durood.json")); } catch { return false; }
  }
  async function showOfflineStatus() {
    $("offlineStatus").textContent = (await offlineReady())
      ? "✓ Saved on this device – works without internet"
      : "Not saved for offline use yet – keep the app open with internet on for a moment";
  }
  // Offline use belongs to the standalone app, not to a page that embeds it.
  // Until the app is saved, a banner says so, so nobody switches data off too early.
  async function setupOffline() {
    const banner = $("offlineBanner");
    // Auto update: when a newer version takes over, reload into it, unless the reader is busy.
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController || autoOn() || document.querySelector("dialog[open]")) return;
      try { sessionStorage.setItem("40ss:updated", "1"); } catch {}
      location.reload();
    });
    try {
      if (sessionStorage.getItem("40ss:updated")) { sessionStorage.removeItem("40ss:updated"); toast("App updated"); }
    } catch {}
    const ready = await offlineReady();
    if (!ready) {
      banner.textContent = navigator.onLine
        ? "Saving for offline use… keep the app open"
        : "Not saved for offline use yet – open once with internet on";
      banner.hidden = false;
    }
    try {
      const reg = await navigator.serviceWorker.register("sw.js");
      // Check for a newer version when the app opens, and when it is brought back from the
      // background (Android usually resumes an app rather than reopening it). No timed checks.
      reg.update().catch(() => {});
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible" && navigator.onLine) reg.update().catch(() => {});
      });
      await navigator.serviceWorker.ready;
      // Ask the browser not to clear the saved copy when the phone runs low on space.
      navigator.storage?.persist?.().catch(() => {});
      if (!ready && await offlineReady()) {
        banner.hidden = true;
        toast("✓ Ready to use offline");
      }
    } catch {
      // Registering fails offline (it cannot fetch for updates); only a real failure online means no support.
      if (await offlineReady()) banner.hidden = true;
      else if (navigator.onLine) {
        banner.textContent = "This browser cannot save the app for offline use – open it in Chrome";
        banner.hidden = false;
      }
    }
  }
  if (!embedded) {
    if ("serviceWorker" in navigator) setupOffline();
    else { $("offlineBanner").textContent = "This browser cannot save the app for offline use – open it in Chrome"; $("offlineBanner").hidden = false; }
  }
})();
