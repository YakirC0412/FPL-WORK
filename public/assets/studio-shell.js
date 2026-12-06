/* Studio shell: the header, menu drawer, step-by-step editor and first-visit tour shared by the editors.
   Each page sets window.STUDIO_SHELL before loading this file (see gameweek-data-v2.html).
   The shell only adds to the page: the page's own editor, poster and export code keep working untouched. */
(function () {
  "use strict";
  const cfg = window.STUDIO_SHELL;
  if (!cfg) return;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const el = (tag, attrs = {}, html = "") => {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (key === "class") node.className = value;
      else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value);
    }
    if (html) node.innerHTML = html;
    return node;
  };
  const esc = text => String(text ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safe = fn => { try { return fn(); } catch { return undefined; } };
  const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  const ICON = {
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    help: '<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-5.2v.01M9.7 9.6a2.4 2.4 0 1 1 3.4 2.2c-.7.4-1.1.9-1.1 1.7"/>',
    drafts: '<path d="M3.5 7.5a2 2 0 0 1 2-2H10l2 2.5h6.5a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-10Z"/>',
    swap: '<path d="M7 7h12m0 0-3-3m3 3-3 3M17 17H5m0 0 3-3m-3 3 3 3"/>',
    league: '<path d="M8 4.5h8v5a4 4 0 0 1-8 0v-5Zm0 1.5H4.5v1.5A3 3 0 0 0 8 10.5M16 6h3.5v1.5a3 3 0 0 1-3.5 3M12 13.5V17m-3.5 3.5h7M10 17h4v3.5h-4V17Z"/>',
    tour: '<path d="m12 3.5 1.9 5.6 5.6 1.9-5.6 1.9L12 18.5l-1.9-5.6L4.5 11l5.6-1.9L12 3.5Z"/>',
    home: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1v-8Z"/>',
    out: '<path d="M10 4.5H6a1.5 1.5 0 0 0-1.5 1.5v12A1.5 1.5 0 0 0 6 19.5h4M15 8l4 4-4 4m4-4H9"/>',
    backup: '<path d="M12 4v11m0 0 4-4m-4 4-4-4M5 19.5h14"/>',
    reset: '<path d="M20 11a8 8 0 0 0-14.3-4.5M4 4v3.5h3.5M4 13a8 8 0 0 0 14.3 4.5M20 20v-3.5h-3.5"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    save: '<path d="M5 4.5h11l3.5 3.5V19a.5.5 0 0 1-.5.5H5a.5.5 0 0 1-.5-.5V5a.5.5 0 0 1 .5-.5Zm3 0v5h7v-5M8 19.5v-6h8v6"/>',
    download: '<path d="M12 4v11m0 0 4-4m-4 4-4-4M5 19.5h14"/>',
    back: '<path d="m14.5 6-6 6 6 6"/>',
    next: '<path d="m9.5 6 6 6-6 6"/>',
    edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Zm9.5-13.5 3 3"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Zm9.5 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/>',
    lock: '<path d="M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z"/>'
  };
  const icon = (name, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON[name]}</svg>`;

  /* ---------- Who is signed in ---------- */
  function who() {
    const user = safe(() => window.FPLGoogleAuth && window.FPLGoogleAuth.user);
    if (user) return { name: user.displayName || user.email || "Google user", mode: "Google account" };
    const guest = safe(() => sessionStorage.getItem("fpl-studio-guest-name"));
    return { name: guest || "Guest", mode: "Guest · drafts stay in this browser" };
  }

  /* ---------- Header ---------- */
  const header = el("header", { class: "sh-header" }, `
    <div class="sh-header__left">
      <button class="sh-icon" type="button" data-sh-menu aria-label="Open menu" aria-haspopup="dialog">${icon("menu", 22)}</button>
      <a class="sh-brand" href="../index.html" aria-label="FPL League Graphic Studio, home"><img src="../assets/brand/studio-logo.webp" alt="" width="97" height="52"></a>
    </div>
    <div class="sh-header__center"><h1 class="sh-title"><span class="sh-tool">${esc(cfg.toolName)}</span><span class="sh-sep" aria-hidden="true">:</span><span class="sh-league" data-sh-league></span></h1></div>
    <div class="sh-header__right"><button class="sh-icon" type="button" data-sh-tour aria-label="Take the tour" title="Take the tour">${icon("help", 22)}</button></div>`);
  const oldHeader = $(".app-header");
  if (oldHeader) oldHeader.before(header); else document.body.prepend(header);
  document.documentElement.classList.add("sh-on");

  const leagueLabel = $("[data-sh-league]", header);
  const syncLeague = () => { const n = safe(() => cfg.leagueName()) || $("#studioHeaderLeague")?.textContent || ""; leagueLabel.textContent = n; };
  syncLeague();
  const source = $("#studioHeaderLeague");
  if (source) new MutationObserver(syncLeague).observe(source, { childList: true, characterData: true, subtree: true });

  /* ---------- Menu drawer ---------- */
  const drawer = el("dialog", { class: "sh-drawer", "aria-labelledby": "sh-menu-title" });
  const toolLinks = cfg.tools.map(tool => `<a class="sh-item" href="${esc(tool.href)}" data-sh-tool="${esc(tool.id)}" ${tool.id === cfg.tool ? 'aria-current="page"' : ""}>${icon("swap")}<span><b>${esc(tool.label)}</b><small>${tool.id === cfg.tool ? "You are here" : esc(tool.note)}</small></span></a>`).join("");
  function renderDrawer() {
    const me = who();
    drawer.innerHTML = `
      <div class="sh-drawer__panel">
        <div class="sh-drawer__head"><h2 id="sh-menu-title">Menu</h2><button class="sh-icon" type="button" data-sh-close aria-label="Close menu">${icon("close")}</button></div>
        <div class="sh-me"><span class="sh-me__avatar" aria-hidden="true">${esc(me.name.trim().charAt(0).toUpperCase() || "?")}</span><span><b>${esc(me.name)}</b><small>${esc(me.mode)}</small></span></div>
        <nav class="sh-menu" aria-label="Studio menu">
          <button class="sh-item" type="button" data-sh-drafts>${icon("drafts")}<span><b>My drafts</b><small>Open or delete saved drafts</small></span></button>
          <p class="sh-group">Switch graphic</p>
          ${toolLinks}
          <p class="sh-group">League</p>
          <button class="sh-item" type="button" data-sh-league-change>${icon("league")}<span><b>Change league</b><small data-sh-league-note></small></span></button>
          <p class="sh-group">Help</p>
          <button class="sh-item" type="button" data-sh-tour>${icon("tour")}<span><b>Take the tour</b><small>A quick walk through this page</small></span></button>
          <button class="sh-item" type="button" data-sh-backup>${icon("backup")}<span><b>Back up all drafts</b><small>Download a .json file</small></span></button>
          <a class="sh-item" href="../index.html">${icon("home")}<span><b>Home page</b><small>Pick another graphic or league</small></span></a>
          <button class="sh-item sh-item--danger" type="button" data-sh-signout>${icon("out")}<span><b>Sign out</b><small>Drafts stay on this device</small></span></button>
        </nav>
      </div>`;
    const note = $("[data-sh-league-note]", drawer);
    if (note) note.textContent = safe(() => cfg.leagueName()) ? `${cfg.leagueName()}${cfg.leagueId() ? " · " + cfg.leagueId() : ""}` : "Load a different league";
    $$("[data-sh-tool]", drawer).forEach(link => link.addEventListener("click", event => {
      const tool = cfg.tools.find(item => item.id === link.dataset.shTool);
      if (!tool || tool.id === cfg.tool) { event.preventDefault(); drawer.close(); return; }
      const id = safe(() => cfg.leagueId());
      if (id) { event.preventDefault(); location.href = `${tool.href}?league=${id}`; }
    }));
  }
  document.body.append(drawer);
  const openDrawer = () => { renderDrawer(); drawer.showModal(); };
  drawer.addEventListener("click", event => {
    if (event.target === drawer || event.target.closest("[data-sh-close]")) { drawer.close(); return; }
    if (event.target.closest("[data-sh-drafts]")) { drawer.close(); safe(() => window.setDraftDrawer ? setDraftDrawer(true) : $("#openGuestDraftsButton").click()); }
    else if (event.target.closest("[data-sh-league-change]")) { drawer.close(); openLeagueDialog(); }
    else if (event.target.closest("[data-sh-tour]")) { drawer.close(); setTimeout(() => startTour(), 250); }
    else if (event.target.closest("[data-sh-backup]")) { drawer.close(); $("#backupDraftsButton")?.click(); }
    else if (event.target.closest("[data-sh-signout]")) signOut();
  });
  $("[data-sh-menu]", header).addEventListener("click", openDrawer);
  $("[data-sh-tour]", header).addEventListener("click", () => startTour());

  async function signOut() {
    try { if (window.FPLGoogleAuth) await window.FPLGoogleAuth.signOut(); } catch { /* the page still leaves */ }
    try { sessionStorage.removeItem("fpl-studio-guest-name"); } catch { /* ignore */ }
    location.href = "../index.html";
  }

  /* ---------- Change league ---------- */
  const leagueDialog = el("dialog", { class: "sh-dialog", "aria-labelledby": "sh-league-title" });
  document.body.append(leagueDialog);
  function openLeagueDialog() {
    const unsaved = !!safe(() => cfg.hasUnsaved());
    leagueDialog.innerHTML = `
      <form method="dialog" class="sh-dialog__panel" novalidate>
        <h2 id="sh-league-title">Change league</h2>
        <p class="sh-muted">Enter another FPL League ID, or paste the address of its standings page. The page reloads with that league.</p>
        ${unsaved ? `<p class="sh-warn">You have changes that are not saved as a draft. Save a draft first, or they are replaced.</p>` : ""}
        <label for="sh-league-input">FPL League ID</label>
        <input id="sh-league-input" inputmode="numeric" autocomplete="off" placeholder="For example 507749" value="${esc(safe(() => cfg.leagueId()) || "")}">
        <p class="sh-error" role="alert" data-sh-error></p>
        <div class="sh-dialog__foot"><button type="button" class="sh-btn" data-sh-cancel>Cancel</button>${unsaved ? `<button type="button" class="sh-btn" data-sh-save-first>Save draft first</button>` : ""}<button type="submit" class="sh-btn sh-btn--primary">Load league</button></div>
      </form>`;
    leagueDialog.showModal();
    $("#sh-league-input", leagueDialog).focus();
    $("#sh-league-input", leagueDialog).select();
  }
  leagueDialog.addEventListener("click", event => {
    if (event.target === leagueDialog || event.target.closest("[data-sh-cancel]")) leagueDialog.close();
    if (event.target.closest("[data-sh-save-first]")) { safe(() => cfg.saveDraft()); event.target.closest("button").textContent = "Saved"; }
  });
  leagueDialog.addEventListener("submit", event => {
    event.preventDefault();
    const text = $("#sh-league-input", leagueDialog).value.trim();
    const match = text.match(/leagues(?:-classic)?\/(\d{1,9})/i) || text.match(/^(\d{1,9})$/);
    if (!match) { $("[data-sh-error]", leagueDialog).textContent = "Enter a League ID, or paste the address of your standings page."; return; }
    safe(() => { cfg.clearWorking && cfg.clearWorking(); });
    location.href = `${location.pathname}?league=${match[1]}`;
  });
  const mobileLeague = $("#mobileLeagueButton");
  if (mobileLeague) mobileLeague.addEventListener("click", event => { event.stopImmediatePropagation(); event.preventDefault(); openLeagueDialog(); }, true);

  /* ---------- Reset ---------- */
  const confirmDialog = el("dialog", { class: "sh-dialog", "aria-labelledby": "sh-reset-title" });
  document.body.append(confirmDialog);
  function askReset() {
    confirmDialog.innerHTML = `
      <div class="sh-dialog__panel">
        <h2 id="sh-reset-title">Reset all changes?</h2>
        <p class="sh-muted">Everything you edited goes back to the league's original numbers and the default look. Saved drafts are not touched.</p>
        <div class="sh-dialog__foot"><button type="button" class="sh-btn" data-sh-cancel autofocus>Keep my changes</button><button type="button" class="sh-btn sh-btn--danger" data-sh-do-reset>Reset everything</button></div>
      </div>`;
    confirmDialog.showModal();
  }
  confirmDialog.addEventListener("click", event => {
    if (event.target === confirmDialog || event.target.closest("[data-sh-cancel]")) confirmDialog.close();
    if (event.target.closest("[data-sh-do-reset]")) { confirmDialog.close(); safe(() => cfg.reset()); }
  });

  /* ---------- Step-by-step editor ---------- */
  const fields = $("#editorFields");
  const editor = $(".editor");
  const steps = cfg.steps;
  const finishIndex = steps.length - 1;
  let current = 0;
  // Export (the last step) can be locked until a rule is met, e.g. Data Stories chosen. See cfg.gate.
  const gateIndex = cfg.gate ? steps.findIndex(step => step.id === cfg.gate.step) : -1;
  const viaIndex = cfg.gate ? steps.findIndex(step => step.id === cfg.gate.via) : -1;
  const locked = () => gateIndex >= 0 && viaIndex >= 0 && safe(() => cfg.gate.requires()) === false;
  let lastLocked = null;
  let direction = 1;

  const top = $(".editor-top");
  const stepper = el("nav", { class: "sh-stepper sh-stepper--editor", "aria-label": "Editing steps" });
  const stepperTop = el("nav", { class: "sh-stepper sh-stepper--top", "aria-label": "Editing steps" });
  const stepHead = el("div", { class: "sh-stephead" });
  // Phones: the slider lives in a dock above the bottom tab bar, two rows of four, with each step's name above its box.
  const stepperBar = el("nav", { class: "sh-dock__steps", "aria-label": "Editing steps" });
  const phoneBar = el("div", { class: "sh-dock" });
  // The old bottom tab bar is gone; its one job that stays is switching between editing and the preview.
  const viewSwitch = el("div", { class: "sh-dock__views", role: "group", "aria-label": "View" }, `
    <button type="button" data-sh-view="edit">${icon("edit", 16)}Edit</button>
    <button type="button" data-sh-view="preview">${icon("eye", 16)}Preview</button>`);
  phoneBar.append(viewSwitch, stepperBar);
  document.body.append(phoneBar);
  const syncView = () => {
    const view = document.body.dataset.mobileView || "preview";
    $$("[data-sh-view]", viewSwitch).forEach(button => { const on = button.dataset.shView === view; button.classList.toggle("on", on); button.setAttribute("aria-pressed", String(on)); });
  };
  viewSwitch.addEventListener("click", event => {
    const button = event.target.closest("[data-sh-view]");
    if (button) { safe(() => window.setMobileView(button.dataset.shView)); syncView(); window.scrollTo({ top: 0, behavior: "auto" }); }
  });
  new MutationObserver(syncView).observe(document.body, { attributes: true, attributeFilter: ["data-mobile-view"] });
  syncView();
  if (top) { top.after(stepper); stepper.after(stepHead); }
  // The slider sits above the preview, where the "Live preview" title used to be; the preview-only button stays at its end.
  const previewHead = $(".preview-head");
  if (previewHead) { previewHead.classList.add("sh-previewhead"); previewHead.prepend(stepperTop); }

  function fillStepper(node) {
    const isLocked = locked();
    node.innerHTML = steps.map((step, index) => {
      const done = index < current;
      const gated = isLocked && index >= gateIndex;
      const dot = done ? icon("check", 14) : gated ? icon("lock", 14) : index + 1;
      return `
      <button type="button" class="sh-step" data-index="${index}" ${index === current ? 'aria-current="step"' : ""} data-done="${done ? "1" : "0"}" ${gated ? 'data-locked="1" aria-disabled="true" title="Choose your Data Stories first"' : ""}>
        <span class="sh-step__dot">${dot}</span>
        <span class="sh-step__label">${esc(step.label)}</span>
      </button>`;
    }).join(`<span class="sh-step__arrow" aria-hidden="true">${icon("next", 16)}</span>`);
    const active = $('[aria-current="step"]', node);
    if (active && node.scrollTo && node.scrollWidth > node.clientWidth) node.scrollTo({ left: active.offsetLeft - node.clientWidth / 2 + active.clientWidth / 2, behavior: reduceMotion() ? "auto" : "smooth" });
  }
  function fillDock(node) {
    const isLocked = locked();
    node.innerHTML = steps.map((step, index) => {
      const done = index < current;
      const gated = isLocked && index >= gateIndex;
      const dot = done ? icon("check", 16) : gated ? icon("lock", 16) : index + 1;
      const rowEnd = index % 4 === 3 || index === steps.length - 1;
      return `<div class="sh-dock__cell" ${index === current ? 'data-current="1"' : ""}>
        <span class="sh-dock__label">${esc(step.label)}</span>
        <div class="sh-dock__row">
          <button type="button" class="sh-step" data-index="${index}" ${index === current ? 'aria-current="step"' : ""} data-done="${done ? "1" : "0"}" ${gated ? 'data-locked="1" aria-disabled="true"' : ""} aria-label="${esc(step.label)}${gated ? ", locked until Data Stories are chosen" : ""}"><span class="sh-step__dot">${dot}</span></button>
          ${rowEnd ? "" : `<span class="sh-step__arrow" aria-hidden="true">${icon("next", 14)}</span>`}
        </div>
      </div>`;
    }).join("");
  }
  function renderStepper() {
    fillStepper(stepper);
    fillStepper(stepperTop);
    fillDock(stepperBar);
    const step = steps[current];
    stepHead.innerHTML = `<p class="sh-stephead__count">Step ${current + 1} of ${steps.length}</p><h3 class="sh-3d">${esc(step.title)}</h3><p>${esc(step.hint)}</p>`;
  }
  [stepper, stepperTop, stepperBar].forEach(node => node.addEventListener("click", event => {
    const button = event.target.closest(".sh-step");
    if (button) go(Number(button.dataset.index));
  }));

  const nav = el("div", { class: "sh-nav" }, `
    <button type="button" class="sh-btn" data-sh-back>${icon("back", 18)}Back</button>
    <button type="button" class="sh-btn sh-btn--primary" data-sh-next>Next${icon("next", 18)}</button>`);
  const footer = $(".editor-footer");
  if (footer) footer.before(nav); else $(".editor-inner")?.append(nav);
  nav.addEventListener("click", event => {
    if (event.target.closest("[data-sh-back]")) go(current - 1);
    if (event.target.closest("[data-sh-next]")) go(current + 1);
  });

  // A visible reset next to the save button.
  if (footer) {
    const reset = el("button", { class: "sh-btn sh-btn--ghost", type: "button", "data-sh-reset": "" }, `${icon("reset", 16)}Reset`);
    reset.addEventListener("click", askReset);
    footer.prepend(reset);
  }

  function finishSlide() {
    const slide = el("section", { class: "sh-slide sh-finish", "data-sh-slide": "finish" }, `
      <div class="sh-finish__card">
        <h4>${icon("save", 20)}1 · Save your draft</h4>
        <p>Keeps this league and gameweek in your drafts, so you can come back and change it later.</p>
        <button type="button" class="sh-btn sh-btn--primary" data-sh-save>${icon("save", 18)}Save draft</button>
        <p class="sh-saved" data-sh-saved role="status"></p>
      </div>
      <div class="sh-finish__card">
        <h4>${icon("download", 20)}2 · Export the picture</h4>
        <p>Downloads a high-quality PNG (3240 × 4050 px), ready to post. On a phone you can share it straight to your group.</p>
        <button type="button" class="sh-btn sh-btn--primary" data-sh-export>${icon("download", 18)}Export PNG</button>
      </div>
      <div class="sh-finish__card sh-finish__card--quiet">
        <h4>${icon("reset", 20)}Start again</h4>
        <p>Put every number and the look back to the league's original data.</p>
        <button type="button" class="sh-btn" data-sh-reset-inline>${icon("reset", 16)}Reset all changes</button>
      </div>`);
    return slide;
  }
  function storiesSlide() {
    return el("section", { class: "sh-slide", "data-sh-slide": "stories" }, `
      <div class="sh-finish__card">
        <h4>${icon("tour", 20)}Data Stories</h4>
        <p>Pick three or four short insights about your league's week. They fill the last block of the poster.</p>
        <button type="button" class="sh-btn sh-btn--primary" data-sh-stories>Choose Data Stories</button>
        <p class="sh-muted" data-sh-stories-state></p>
        <p class="sh-required" data-sh-required hidden></p>
      </div>`);
  }

  function ensureSlides() {
    if (!fields) return;
    if (!$('[data-sh-slide="stories"]', fields) && steps.some(step => step.id === "stories")) fields.append(storiesSlide());
    if (!$('[data-sh-slide="finish"]', fields)) fields.append(finishSlide());
    $$("details", fields).forEach(details => { if (!details.open) details.open = true; });
  }
  function applyStep() {
    if (!fields) return;
    const step = steps[current];
    fields.dataset.direction = direction > 0 ? "forward" : "back";
    $$("details", fields).forEach(details => { details.toggleAttribute("data-active", details.dataset.section === step.id); });
    $$("[data-sh-slide]", fields).forEach(slide => { slide.toggleAttribute("data-active", slide.dataset.shSlide === step.id); });
    const preview = $(".preview-shell");
    if (preview) preview.dataset.focus = step.focus || step.id;
    const state = $("[data-sh-stories-state]", fields);
    if (state) state.textContent = safe(() => cfg.storiesState()) || "";
    nav.querySelector("[data-sh-back]").disabled = current === 0;
    const next = nav.querySelector("[data-sh-next]");
    const gated = locked();
    const required = $("[data-sh-required]", fields);
    if (required) { required.hidden = !gated; required.textContent = gated ? cfg.gate.message : ""; }
    next.disabled = gated && current === viaIndex;
    next.title = next.disabled ? cfg.gate.message : "";
    next.hidden = current === finishIndex;
    nav.classList.toggle("sh-nav--last", current === finishIndex);
  }
  function blockedNotice() {
    safe(() => window.toast && window.toast(cfg.gate.message));
    const card = $('[data-sh-slide="stories"] .sh-finish__card', fields);
    if (card) { card.classList.remove("sh-flash"); void card.offsetWidth; card.classList.add("sh-flash"); }
  }
  function go(index) {
    let target = Math.max(0, Math.min(finishIndex, index));
    let blocked = false;
    if (gateIndex >= 0 && target >= gateIndex && locked()) { target = viaIndex; blocked = true; }
    if (target === current) { if (blocked) blockedNotice(); return; }
    direction = target > current ? 1 : -1;
    current = target;
    ensureSlides();
    applyStep();
    renderStepper();
    if (fields) fields.scrollTop = 0;
    $(".editor-inner")?.scrollTo?.({ top: 0 });
    if (matchMedia("(max-width: 900px)").matches) safe(() => window.scrollTo({ top: 0, behavior: "auto" }));
    if (blocked) blockedNotice();
  }
  if (fields) {
    // The page closes every other section when one opens; here every section stays open and the steps choose which one shows.
    fields.addEventListener("toggle", event => event.stopPropagation(), true);
    ensureSlides();
    applyStep();
    renderStepper();
    // The page rebuilds the editor after many edits; put the steps back each time.
    let busy = false;
    new MutationObserver(() => {
      if (busy) return; busy = true;
      queueMicrotask(() => { ensureSlides(); applyStep(); busy = false; });
    }).observe(fields, { childList: true });
    fields.addEventListener("click", event => {
      if (event.target.closest("[data-sh-save]")) {
        safe(() => cfg.saveDraft());
        const note = $("[data-sh-saved]", fields);
        if (note) note.textContent = "Draft saved. You can find it under Menu → My drafts.";
      }
      if (event.target.closest("[data-sh-export]")) safe(() => cfg.exportPng());
      if (event.target.closest("[data-sh-stories]")) safe(() => cfg.openStories());
      if (event.target.closest("[data-sh-reset-inline]")) askReset();
    });
  }
  // Keyboard: Alt + arrows move between steps.
  document.addEventListener("keydown", event => {
    if (!event.altKey || tourOpen()) return;
    if (event.key === "ArrowRight") { go(current + 1); event.preventDefault(); }
    if (event.key === "ArrowLeft") { go(current - 1); event.preventDefault(); }
  });
  // The preview keeps the page's own size (fitted to its width). Kept as a no-op so the tour can still call it.
  function fitPosterToHeight() {}
  setInterval(() => {
    const now = locked();
    if (now !== lastLocked) { lastLocked = now; applyStep(); renderStepper(); }
  }, 500);
  const mobileExport = $("#mobileExportGraphicButton");
  if (mobileExport) mobileExport.addEventListener("click", event => {
    // On a phone "Export" leads to the Save & Export step (or to Stories first, while that is still needed).
    event.stopImmediatePropagation(); event.preventDefault();
    safe(() => window.setMobileView && window.setMobileView("edit"));
    go(locked() ? viaIndex : finishIndex);
  }, true);
  // The button beside the slider hides the editor. Say so on hover, and say the opposite once it is hidden.
  const mini = $("#previewMiniButton");
  function syncMini() {
    if (!mini) return;
    const hidden = document.body.dataset.workspaceMode === "preview";
    const text = hidden ? "Show the editing panel again" : "Minimise the editing panel and see only the graphic";
    mini.dataset.tip = text; mini.title = text; mini.setAttribute("aria-label", text);
  }
  if (mini) { syncMini(); new MutationObserver(syncMini).observe(document.body, { attributes: true, attributeFilter: ["data-workspace-mode"] }); }

  // For the tour's preview step: show the whole graphic at once, then hand sizing back to the page.
  function fitForTour(on) {
    const stage = $("#stage"), scaler = $("#posterScaler");
    const preview = $(".preview-shell");
    if (preview) { if (on) preview.setAttribute("data-sh-clear", ""); else preview.removeAttribute("data-sh-clear"); }
    if (!stage || !scaler) return;
    if (!on) { safe(() => window.fitPoster && window.fitPoster()); return; }
    if (matchMedia("(max-width: 900px)").matches) return;
    const widthScale = parseFloat(scaler.style.transform.replace("scale(", "").replace(")", ""));
    const top = stage.getBoundingClientRect().top + window.scrollY;
    const scale = Math.max(0.25, Math.min(widthScale || 1, (window.innerHeight - top - 28 - 36) / 1350));
    scaler.style.transform = `scale(${scale})`;
    scaler.style.marginRight = `${-1080 * (1 - scale)}px`;
    scaler.style.marginBottom = `${-1350 * (1 - scale)}px`;
  }
  if (window.visualViewport) {
    const syncKeyboard = () => document.documentElement.classList.toggle("sh-keyboard", window.innerHeight - window.visualViewport.height > 150);
    window.visualViewport.addEventListener("resize", syncKeyboard);
    syncKeyboard();
  }
  window.StudioShell = { fitForTour, locked, fitPosterToHeight, go, steps: () => steps, current: () => current, openMenu: openDrawer, startTour: () => startTour(), askReset };

  /* ---------- Guided tour ---------- */
  let tourEl = null;
  let tourIndex = 0;
  const tourOpen = () => !!tourEl;

  function targetRect(selector) {
    const target = selector ? $(selector) : null;
    if (!target) return null;
    const rect = target.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return null;
    return { left: rect.left, top: rect.top, width: rect.width, height: rect.height, node: target };
  }

  function startTour(auto = false) {
    if (tourEl) return;
    const list = cfg.tour;
    if (!list || !list.length) return;
    tourIndex = 0;
    tourEl = el("div", { class: "sh-tour", role: "dialog", "aria-modal": "true", "aria-label": "Quick tour" }, `
      <div class="sh-spot" aria-hidden="true"></div>
      <div class="sh-cursor" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24"><path d="M5 3l14 8-6.3 1.6L9.8 19 5 3Z" fill="#fff" stroke="#07101d" stroke-width="1.4" stroke-linejoin="round"/></svg><i></i></div>
      <div class="sh-card" tabindex="-1"></div>`);
    document.body.append(tourEl);
    document.body.classList.add("sh-touring");
    window.addEventListener("resize", placeTour);
    document.addEventListener("keydown", tourKeys, true);
    showTourStep(0, true);
    tourEl.dataset.auto = auto ? "1" : "0";
  }

  function endTour(markSeen = true) {
    if (!tourEl) return;
    safe(() => { const old = cfg.tour[tourIndex]; if (old && old.leave) old.leave(); });
    tourEl.remove(); tourEl = null;
    document.body.classList.remove("sh-touring");
    window.removeEventListener("resize", placeTour);
    document.removeEventListener("keydown", tourKeys, true);
    if (markSeen) safe(() => localStorage.setItem(cfg.tourKey, "1"));
  }

  function tourKeys(event) {
    if (!tourEl) return;
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); endTour(); }
    else if (event.key === "ArrowRight" || event.key === "Enter") { if (event.target.closest?.(".sh-card button")) return; event.preventDefault(); nextTour(); }
    else if (event.key === "ArrowLeft") { event.preventDefault(); showTourStep(tourIndex - 1); }
  }
  function nextTour() { if (tourIndex >= cfg.tour.length - 1) endTour(); else showTourStep(tourIndex + 1); }

  function showTourStep(index, first = false) {
    if (!tourEl) return;
    safe(() => { const old = cfg.tour[tourIndex]; if (!first && old && old.leave) old.leave(); });
    tourIndex = Math.max(0, Math.min(cfg.tour.length - 1, index));
    const step = cfg.tour[tourIndex];
    safe(() => step.before && step.before());
    const card = $(".sh-card", tourEl);
    const last = tourIndex === cfg.tour.length - 1;
    card.innerHTML = `
      <p class="sh-card__count">${tourIndex + 1} of ${cfg.tour.length}</p>
      <h3>${esc(step.title)}</h3>
      <p>${esc(step.text)}</p>
      <div class="sh-card__dots" aria-hidden="true">${cfg.tour.map((_, i) => `<i ${i === tourIndex ? 'class="on"' : ""}></i>`).join("")}</div>
      <div class="sh-card__foot">
        <button type="button" class="sh-btn sh-btn--ghost" data-tour-exit>${last ? "Close" : "Exit"}</button>
        <span class="sh-card__spacer"></span>
        ${tourIndex > 0 ? `<button type="button" class="sh-btn" data-tour-back>Back</button>` : ""}
        <button type="button" class="sh-btn sh-btn--primary" data-tour-next>${last ? "Start editing" : "Next"}</button>
      </div>`;
    card.onclick = event => {
      if (event.target.closest("[data-tour-exit]")) endTour();
      else if (event.target.closest("[data-tour-back]")) showTourStep(tourIndex - 1);
      else if (event.target.closest("[data-tour-next]")) nextTour();
    };
    // Give the page a moment to finish what `before` did (switching a tab or a step), then point at the feature.
    setTimeout(() => { placeTour(first); card.querySelector("[data-tour-next]")?.focus({ preventScroll: true }); }, first ? 60 : step.delay ?? 280);
  }

  function placeTour(first) {
    if (!tourEl) return;
    const step = cfg.tour[tourIndex];
    const spot = $(".sh-spot", tourEl), cursor = $(".sh-cursor", tourEl), card = $(".sh-card", tourEl);
    const rect = targetRect(typeof step.target === "function" ? step.target() : step.target);
    const pad = 8;
    const vw = innerWidth, vh = innerHeight;
    if (rect) {
      const node = rect.node;
      { const box = node.getBoundingClientRect(); if (!first && (box.top < 0 || box.bottom > vh) && node.scrollIntoView) node.scrollIntoView({ block: "center", inline: "nearest", behavior: "auto" }); }
      const r = node.getBoundingClientRect();
      const left = Math.max(4, r.left - pad), topPos = Math.max(4, r.top - pad);
      const width = Math.min(vw - 8, r.width + pad * 2), height = Math.min(vh - 8, r.height + pad * 2);
      Object.assign(spot.style, { left: left + "px", top: topPos + "px", width: width + "px", height: height + "px", opacity: "1" });
      tourEl.classList.remove("sh-tour--center");
      // Card: below if there is room, else above, else beside; always inside the screen.
      const cw = Math.min(340, vw - 24);
      card.style.width = cw + "px";
      const ch = card.offsetHeight || 190;
      let cx = left + width / 2 - cw / 2, cy;
      if (topPos + height + 16 + ch <= vh) cy = topPos + height + 16;
      else if (topPos - 16 - ch >= 0) cy = topPos - 16 - ch;
      else { cy = Math.max(12, Math.min(vh - ch - 12, topPos + 12)); cx = left + width + 16 + cw <= vw ? left + width + 16 : left - 16 - cw; }
      card.style.left = Math.max(12, Math.min(vw - cw - 12, cx)) + "px";
      card.style.top = Math.max(12, Math.min(vh - ch - 12, cy)) + "px";
      // The pointer glides to the feature and "clicks" it.
      const px = left + Math.min(width - 14, Math.max(14, width * 0.5)), py = topPos + Math.min(height - 10, Math.max(14, height * 0.5));
      cursor.style.transform = `translate(${px}px, ${py}px)`;
      cursor.classList.remove("sh-cursor--click"); void cursor.offsetWidth; cursor.classList.add("sh-cursor--click");
      cursor.style.opacity = "1";
    } else {
      // No target: a centred card over a dimmed page.
      Object.assign(spot.style, { left: vw / 2 + "px", top: vh / 2 + "px", width: "0px", height: "0px", opacity: "1" });
      tourEl.classList.add("sh-tour--center");
      const cw = Math.min(380, vw - 24);
      card.style.width = cw + "px";
      const ch = card.offsetHeight || 220;
      card.style.left = (vw - cw) / 2 + "px";
      card.style.top = Math.max(12, (vh - ch) / 2) + "px";
      cursor.style.opacity = "0";
    }
  }

  /* ---------- First visit ---------- */
  function maybeAutoTour() {
    if (safe(() => localStorage.getItem(cfg.tourKey))) return;
    if (document.documentElement.classList.contains("entering")) return;
    const gate = $("#leagueGate");
    if (gate && !gate.hidden) return;
    startTour(true);
  }
  const gate = $("#leagueGate");
  if (gate) {
    const watch = new MutationObserver(() => {
      if (gate.hidden) setTimeout(() => { if (!document.documentElement.classList.contains("entering")) maybeAutoTour(); }, 900);
    });
    watch.observe(gate, { attributes: true, attributeFilter: ["hidden"] });
    if (gate.hidden) setTimeout(maybeAutoTour, 900);
  }
})();
