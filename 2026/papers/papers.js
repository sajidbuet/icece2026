/* ICECE 2026 paper archive: list (papers/index.html) and detail (papers/paper.html).
   Data: papers.json, built by scripts/build_papers.py. No backend. */
(() => {
  "use strict";

  const page = document.body.dataset.papersPage;
  if (!page) return;

  // ---------- helpers ----------
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();   // fold accents
  const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const $ = (sel, root = document) => root.querySelector(sel);

  const highlight = (text, terms) => {
    if (!terms.length) return esc(text);
    const re = new RegExp(terms.map(reEsc).join("|"), "gi");
    let out = "", last = 0, m;
    while ((m = re.exec(text))) {
      if (!m[0]) { re.lastIndex++; continue; }
      out += esc(text.slice(last, m.index)) + "<mark>" + esc(m[0]) + "</mark>";
      last = m.index + m[0].length;
    }
    return out + esc(text.slice(last));
  };

  const load = async () => {
    const res = await fetch("papers.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const d = await res.json();
    d.sessionMap = new Map(d.sessions.map((s) => [s.code, s]));
    d.dayMap = new Map(d.days.map((x) => [x.n, x]));
    d.papers.forEach((p, i) => {
      p.s = d.sessionMap.get(p.session);
      p.rank = i;
      p.affs = [...new Set(p.authors.map((a) => a.aff).filter(Boolean))];
      p.hay = norm([p.id, p.title, ...p.authors.map((a) => a.name), ...p.affs].join(" \u0001 "));
    });
    d.byId = new Map(d.papers.map((p) => [p.id, p]));
    return d;
  };

  const trackBadges = (d, s) =>
    s.tracks
      .map((tn) => `<span class="pp-track" data-tn="${esc(tn)}" title="Track ${esc(tn)}: ${esc(d.tracks[tn]?.name || "")}">T${esc(tn)}</span>`)
      .join("");
  const dayText = (d, s) => {
    const day = d.dayMap.get(s.day);
    return day ? `${day.label} · ${day.short}` : "";
  };
  const typeLabel = (s) => (s.type === "poster" ? "Poster" : "Oral");
  const programLink = (s) => `../#${encodeURIComponent(s.anchor)}`;
  const failMessage = (err) =>
    `<p class="pp-status">Could not load the paper data (${esc(err.message)}). Please reload the page, or see the <a href="../pdf/ICECE_2026_Paper_Schedule.pdf">paper schedule (PDF)</a>.</p>`;

  // =====================================================================
  // List page
  // =====================================================================
  // ---------- Program overlay (list page): the front-page program in embedded mode ----------
  // Opened by the Program button or #program in the URL; Close, Escape or Back closes it.
  const initProgramOverlay = () => {
    const box = $("#ppProgram");
    if (!box) return;
    const frame = box.querySelector("iframe");
    const closeBtn = box.querySelector("[data-pp-program-close]");
    let pushed = false, opener = null;

    // Load (or reload, if a stray Back emptied it) the program without adding a history entry:
    // on iOS, setting iframe.src pushes onto the shared session history, and the overlay's
    // history.back() then navigates the frame to a blank page instead of leaving #program.
    const loadFrame = () => {
      let blank = true;
      try { blank = frame.contentWindow.location.href === "about:blank"; } catch (_) { blank = false; }
      if (blank) frame.contentWindow.location.replace(new URL(frame.dataset.src, location.href).href);
    };
    const show = (on) => {
      if (on) loadFrame();
      if (on === !box.hidden) return;
      box.hidden = !on;
      document.documentElement.classList.toggle("pp-program-open", on);
      // Keyboard and screen readers stay inside the overlay while it is open.
      document.querySelectorAll("body > :not(#ppProgram):not(script)").forEach((el) => { el.inert = on; });
      if (on) closeBtn.focus({ preventScroll: true });
      else if (opener) opener.focus({ preventScroll: true });
    };
    const open = (btn) => {
      opener = btn;
      if (location.hash !== "#program") { history.pushState(null, "", "#program"); pushed = true; }
      show(true);
    };
    const close = () => {
      if (location.hash === "#program") {
        if (pushed) {
          pushed = false; history.back();                                // hashchange hides it
          // Safety net: if Back was absorbed by the frame's own history, close anyway.
          setTimeout(() => {
            if (box.hidden) return;
            if (location.hash === "#program") history.replaceState(null, "", location.pathname + location.search);
            show(false);
          }, 400);
          return;
        }
        history.replaceState(null, "", location.pathname + location.search);
      }
      show(false);
    };

    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-pp-program]");
      if (btn) open(btn);
      else if (e.target.closest("[data-pp-program-close]")) close();
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) close(); });
    // Escape pressed inside the program frame (sent by scripts.js in embedded mode).
    window.addEventListener("message", (e) => {
      if (e.origin === location.origin && e.data === "icece-program-close" && !box.hidden) close();
    });
    window.addEventListener("hashchange", () => {
      if (location.hash !== "#program") pushed = false;
      show(location.hash === "#program");
    });
    if (location.hash === "#program") show(true);
  };

  const initList = async () => {
    initProgramOverlay();
    const results = $("[data-pp-results]");
    const tracksEl = $("[data-pp-tracks]");
    const q = $("#pp-q"), daySel = $("#pp-day"), sessSel = $("#pp-session"), typeSel = $("#pp-type"), sortSel = $("#pp-sort");

    let d;
    try { d = await load(); } catch (err) { results.innerHTML = failMessage(err); return; }

    // URL parameters; unknown values fall back to "all" rather than leaving a blank control.
    const params = new URLSearchParams(location.search);
    const pick = (k, ok, dflt = "") => { const v = params.get(k) || ""; return ok(v) ? v : dflt; };
    const state = {
      q: params.get("q") || "",
      day: pick("day", (v) => d.days.some((x) => String(x.n) === v)),
      track: pick("track", (v) => v in d.tracks),
      session: pick("session", (v) => d.sessionMap.has(v)),
      type: pick("type", (v) => v === "oral" || v === "poster"),
      sort: pick("sort", (v) => v === "id" || v === "title", "schedule"),
    };

    $("[data-pp-intro]").innerHTML =
      `<span aria-live="polite" data-pp-count><b>${d.papers.length}</b> accepted papers</span><span><b>${d.sessions.length}</b> technical sessions</span><span><b>${d.days.length}</b> days</span>`;
    const countEl = $("[data-pp-count]");
    const gen = new Date(d.generated);
    if (!isNaN(gen)) $("[data-pp-updated]").textContent = `Data updated ${gen.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}.`;

    // Controls. Only tracks that have at least one published paper get a button (T9 has none now).
    const usedTracks = new Set(d.papers.flatMap((p) => p.s.tracks));
    if (state.track && !usedTracks.has(state.track)) state.track = "";
    tracksEl.innerHTML =
      '<span class="pp-tracks__label">Tracks</span>' +
      Object.entries(d.tracks)
        .filter(([tn]) => usedTracks.has(tn))
        .map(([tn, t]) => `<button type="button" class="pp-track-btn" data-tn="${esc(tn)}" aria-pressed="false" title="Track ${esc(tn)}: ${esc(t.name)}"><b>T${esc(tn)}</b> ${esc(t.short)}</button>`)
        .join("");
    daySel.insertAdjacentHTML("beforeend", d.days.map((x) => `<option value="${x.n}">${esc(x.label)} · ${esc(x.short)}</option>`).join(""));

    const fillSessions = () => {
      const opts = d.days
        .map((day) => {
          if (state.day && String(day.n) !== state.day) return "";
          const ss = d.sessions.filter((s) => s.day === day.n && s.papers.length && (!state.track || s.tracks.includes(state.track)));
          if (!ss.length) return "";
          return `<optgroup label="${esc(day.label)} · ${esc(day.short)}">` +
            ss.map((s) => `<option value="${esc(s.code)}">${esc(s.code)} · ${esc(s.abbr)} — ${esc(s.title)}</option>`).join("") +
            "</optgroup>";
        })
        .join("");
      sessSel.innerHTML = '<option value="">All sessions</option>' + opts;
      if (state.session && !sessSel.querySelector(`option[value="${CSS.escape(state.session)}"]`)) state.session = "";
      sessSel.value = state.session;
    };

    const syncControls = () => {
      q.value = state.q;
      daySel.value = state.day;
      typeSel.value = state.type;
      sortSel.value = state.sort;
      tracksEl.querySelectorAll("[data-tn]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tn === state.track)));
      fillSessions();
    };

    const writeUrl = () => {
      const p = new URLSearchParams();
      for (const k of ["q", "day", "track", "session", "type"]) if (state[k]) p.set(k, state[k]);
      if (state.sort !== "schedule") p.set("sort", state.sort);
      const qs = p.toString();
      history.replaceState(null, "", location.pathname + (qs ? `?${qs}` : "") + location.hash);
    };

    const terms = () => norm(state.q).split(/\s+/).filter(Boolean);

    const matches = (p, t) =>
      (!state.day || String(p.s.day) === state.day) &&
      (!state.track || p.s.tracks.includes(state.track)) &&
      (!state.session || p.session === state.session) &&
      (!state.type || p.s.type === state.type) &&
      t.every((x) => p.hay.includes(x));

    const card = (p, t, grouped) => {
      const s = p.s;
      const href = `paper?id=${encodeURIComponent(p.id)}`;
      // Grouped by session: the session header already says where and when.
      const meta = grouped
        ? ""
        : `${trackBadges(d, s)}<span class="pp-meta__sess"><b>${esc(s.code)}</b> ${esc(s.abbr)}</span>` +
          `<span>${esc(dayText(d, s))}</span><span>${esc(s.time)}</span><span class="pp-type pp-type--${s.type}">${typeLabel(s)}</span>`;
      return `<article class="pp-card" id="${esc(p.id)}" data-tn="${esc(s.tn)}">
  <a class="pp-card__id" href="${href}" aria-label="Paper ${esc(p.id)}">${highlight(p.id, t)}</a>
  <div class="pp-card__body">
    <h3 class="pp-card__title"><a href="${href}">${highlight(p.title, t)}</a></h3>
    <p class="pp-card__authors">${p.authors.map((a) => highlight(a.name, t)).join(", ")}</p>
    ${p.affs.length ? `<p class="pp-card__affs">${p.affs.map((a) => highlight(a, t)).join(" · ")}</p>` : ""}
    ${meta ? `<p class="pp-meta">${meta}</p>` : ""}
    ${p.abstract ? `<details class="pp-card__abs" data-abs="${esc(p.id)}"><summary>Abstract</summary></details>` : ""}
  </div>
</article>`;
    };

    const sessionHead = (s, n) => `<header class="pp-group__head" data-tn="${esc(s.tn)}">
  <p class="pp-group__line">${trackBadges(d, s)}<a class="pp-group__code" href="${programLink(s)}" title="Show this session in the program">${esc(s.code)}</a><span class="pp-group__abbr">${esc(s.abbr)}</span><span class="pp-type pp-type--${s.type}">${typeLabel(s)}</span></p>
  <h2 class="pp-group__title">${esc(s.title)}</h2>
  <p class="pp-group__when">${esc(dayText(d, s))} · ${esc(s.time)}${s.room ? " · " + esc(s.room) : ""}${s.chairs.length ? " · " + s.chairs.map((c) => `${esc(c.role)}: ${esc(c.names)}`).join("; ") : ""}${n !== s.papers.length ? ` · ${n} of ${s.papers.length} papers shown` : ""}</p>
</header>`;

    const render = () => {
      const t = terms();
      let list = d.papers.filter((p) => matches(p, t));
      if (state.sort === "id") list = [...list].sort((a, b) => Number(a.id) - Number(b.id));
      else if (state.sort === "title") list = [...list].sort((a, b) => a.title.localeCompare(b.title, "en", { sensitivity: "base" }));

      // "273 accepted papers", or "27 of 273 accepted papers" while searching/filtering.
      countEl.innerHTML = list.length === d.papers.length
        ? `<b>${d.papers.length}</b> accepted papers`
        : `<b>${list.length}</b> of ${d.papers.length} accepted papers`;

      if (!list.length) {
        results.innerHTML = '<p class="pp-status">No papers match these filters. <button type="button" class="pp-linkbtn" data-pp-clear>Clear all filters</button></p>';
        return;
      }
      if (state.sort === "schedule") {
        const groups = [];
        for (const p of list) {
          const g = groups[groups.length - 1];
          if (g && g.s === p.s) g.items.push(p); else groups.push({ s: p.s, items: [p] });
        }
        let lastDay = 0;
        results.innerHTML = groups
          .map((g) => {
            const dayHead = g.s.day !== lastDay ? `<h2 class="pp-day">${esc(d.dayMap.get(g.s.day)?.title || "")}</h2>` : "";
            lastDay = g.s.day;
            return `${dayHead}<section class="pp-group" data-tn="${esc(g.s.tn)}">${sessionHead(g.s, g.items.length)}${g.items.map((p) => card(p, t, true)).join("")}</section>`;
          })
          .join("");
      } else {
        results.innerHTML = list.map((p) => card(p, t, false)).join("");
      }
    };

    // #NN: scroll to that paper (clearing filters that hide it) and flash it.
    const goToHash = (smooth) => {
      let id = "";
      try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { return; }   // malformed hash
      if (!/^\d+$/.test(id) || !d.byId.has(id)) return;
      if (!document.getElementById(id)) {
        Object.assign(state, { q: "", day: "", track: "", session: "", type: "" });
        syncControls();
        writeUrl();
        render();
      }
      const el = document.getElementById(id);
      if (!el) return;
      // Below the sticky header (its height differs on phone and desktop). "instant" overrides the
      // site-wide `scroll-behavior: smooth` on first load.
      const header = document.querySelector(".site-header");
      const top = el.getBoundingClientRect().top + window.scrollY - (header ? header.offsetHeight : 0) - 12;
      window.scrollTo({ top: Math.max(0, top), behavior: smooth ? "smooth" : "instant" });
      el.classList.remove("is-target");
      void el.offsetWidth;
      el.classList.add("is-target");
    };

    const update = () => { writeUrl(); render(); };
    let timer;
    q.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => { state.q = q.value.trim(); update(); }, 150); });
    daySel.addEventListener("change", () => { state.day = daySel.value; fillSessions(); update(); });
    sessSel.addEventListener("change", () => { state.session = sessSel.value; update(); });
    typeSel.addEventListener("change", () => { state.type = typeSel.value; update(); });
    sortSel.addEventListener("change", () => { state.sort = sortSel.value; update(); });
    tracksEl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-tn]");
      if (!b) return;
      state.track = state.track === b.dataset.tn ? "" : b.dataset.tn;
      syncControls();
      update();
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest("[data-pp-clear]")) return;
      Object.assign(state, { q: "", day: "", track: "", session: "", type: "", sort: "schedule" });
      syncControls();
      update();
      q.focus();
    });
    window.addEventListener("hashchange", () => goToHash(true));
    // Abstracts are only in papers.json when include_abstracts is on (scripts/papers.yaml).
    // Their text is added on first open, so each re-render stays light.
    results.addEventListener("toggle", (e) => {
      const det = e.target;
      if (!det.open || !det.dataset.abs || det.dataset.filled) return;
      const p = d.byId.get(det.dataset.abs);
      if (p && p.abstract) det.insertAdjacentHTML("beforeend", p.abstract.split("\n\n").map((x) => `<p>${esc(x)}</p>`).join(""));
      det.dataset.filled = "1";
    }, true);

    // Filters stay folded away until the search box is used, or while any filter is active.
    const tools = $(".pp-tools");
    const filtersActive = () => !!(state.q || state.day || state.track || state.session || state.type || state.sort !== "schedule");
    const setOpen = (open) => {
      tools.classList.toggle("is-open", open);
      q.setAttribute("aria-expanded", String(open));
    };
    q.setAttribute("aria-controls", "pp-filters");
    q.addEventListener("focus", () => setOpen(true));
    q.addEventListener("click", () => setOpen(true));
    document.addEventListener("pointerdown", (e) => {
      if (!tools.contains(e.target) && !filtersActive()) setOpen(false);
    });
    // Keyboard: tabbing out of the toolbar folds it (relatedTarget is null for mouse clicks in some browsers).
    tools.addEventListener("focusout", (e) => {
      if (e.relatedTarget && !tools.contains(e.relatedTarget) && !filtersActive()) setOpen(false);
    });
    // Close button: fold the filters even when some are active (they stay applied).
    $("[data-pp-close]").addEventListener("click", () => { setOpen(false); q.blur(); });
    tools.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !filtersActive()) { setOpen(false); q.blur(); }
    });
    setOpen(filtersActive());
    // Arriving from the front-page search tile (?q=…, even empty): show the options and put the cursor in the box.
    if (params.has("q") && !location.hash) {
      setOpen(true);
      if (window.matchMedia("(pointer: fine)").matches) {   // desktop only: on phones focus opens the keyboard
        q.focus({ preventScroll: true });
        q.setSelectionRange(q.value.length, q.value.length);
      }
    }

    syncControls();
    render();
    // Wait for layout (fonts, header) before jumping to #NN on first load.
    if (location.hash) requestAnimationFrame(() => goToHash(false));
  };

  // =====================================================================
  // Detail page
  // =====================================================================
  const initDetail = async () => {
    const root = $("[data-pp-detail]");
    const jump = $("[data-pp-jump]");
    const id = (new URLSearchParams(location.search).get("id") || "").trim().replace(/^#/, "");

    jump.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = $("#pp-jump-q").value.trim().replace(/^#/, "");
      if (!v) return;
      location.href = /^\d+$/.test(v) && (!data || data.byId.has(v))
        ? `paper?id=${encodeURIComponent(v)}`
        : `./?q=${encodeURIComponent(v)}`;
    });

    let data;
    try { data = await load(); } catch (err) { root.innerHTML = failMessage(err); return; }
    const d = data;
    const p = d.byId.get(id);

    if (!p) {
      document.title = "Paper not found · ICECE 2026";
      root.innerHTML = `<div class="card pp-notfound">
  <h1>Paper not found</h1>
  <p>${id ? `There is no published paper with ID <b>${esc(id)}</b>.` : "No paper ID was given."} Browse <a href="./">all accepted papers</a> or search below.</p>
</div>`;
      return;
    }

    const s = p.s;
    document.title = `${p.title} · Paper ${p.id} · ICECE 2026`;
    const canon = document.createElement("link");
    canon.rel = "canonical";
    canon.href = `https://icece.org.bd/2026/papers/paper?id=${encodeURIComponent(p.id)}`;
    document.head.appendChild(canon);
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute("content", (p.abstract || `${p.title} — paper ${p.id} at ICECE 2026, session ${p.session}.`).slice(0, 200));

    // Authors with numbered affiliations (no numbers when everyone shares one).
    const affIndex = new Map(p.affs.map((a, i) => [a, i + 1]));
    const numbered = p.affs.length > 1;
    const authors = p.authors
      .map((a) => `<li>${esc(a.name)}${numbered && a.aff ? `<sup>${affIndex.get(a.aff)}</sup>` : ""}</li>`)
      .join("");
    const affs = p.affs.map((a, i) => `<li>${numbered ? `<sup>${i + 1}</sup>` : ""}${esc(a)}</li>`).join("");

    const day = d.dayMap.get(s.day);
    const sessPapers = s.papers.map((pid) => d.byId.get(pid)).filter(Boolean);
    const prev = d.papers[p.rank - 1], next = d.papers[p.rank + 1];
    const pagerLink = (q, cls, label) => q
      ? `<a class="talk-pager__link ${cls}" href="paper?id=${encodeURIComponent(q.id)}"><span>${label}</span><strong>${esc(q.id)} · ${esc(q.title)}</strong></a>`
      : "<span></span>";

    root.innerHTML = `<div class="pp-detail">
  <article class="card pp-paper" data-tn="${esc(s.tn)}">
    <p class="pp-eyebrow">${trackBadges(d, s)}<span>Paper ${esc(p.id)}</span><span class="pp-type pp-type--${s.type}">${typeLabel(s)} presentation</span></p>
    <h1 class="pp-paper__title">${esc(p.title)}</h1>
    <ul class="pp-authors">${authors}</ul>
    ${affs ? `<ul class="pp-affs">${affs}</ul>` : ""}
    ${p.abstract ? `<section class="pp-abstract" aria-label="Abstract">
      <h2>Abstract</h2>
      ${p.abstract.split("\n\n").map((x) => `<p>${esc(x)}</p>`).join("")}
    </section>` : ""}
  </article>

  <aside class="card pp-session" data-tn="${esc(s.tn)}" aria-label="Presentation session">
    <h2>Presentation</h2>
    <dl class="pp-dl">
      <dt>Session</dt><dd><b>${esc(s.code)}</b> · ${esc(s.abbr)}<br>${esc(s.title)}</dd>
      <dt>Track</dt><dd>${s.tracks.map((tn) => `<span class="pp-track" data-tn="${esc(tn)}">T${esc(tn)}</span> ${esc(d.tracks[tn]?.name || "")}`).join("<br>")}</dd>
      <dt>Date</dt><dd>${esc(day ? day.title : s.date)}</dd>
      <dt>Time</dt><dd>${esc(s.time)}</dd>
      ${s.room ? `<dt>Room</dt><dd>${esc(s.room)}</dd>` : ""}
      <dt>Format</dt><dd>${s.type === "poster" ? "Poster session" : "Oral session"}</dd>
      ${s.chairs.map((c) => `<dt>${esc(c.role)}</dt><dd>${esc(c.names)}</dd>`).join("")}
    </dl>
    <a class="pp-session__link" href="${programLink(s)}">View session in the program →</a>
    <h3>Papers in this session</h3>
    <ol class="pp-sesslist">
      ${sessPapers.map((q) => q === p
        ? `<li class="is-current" aria-current="page"><span class="pp-sesslist__id">${esc(q.id)}</span><span>${esc(q.title)}</span></li>`
        : `<li><a href="paper?id=${encodeURIComponent(q.id)}"><span class="pp-sesslist__id">${esc(q.id)}</span><span>${esc(q.title)}</span></a></li>`).join("")}
    </ol>
  </aside>
</div>

<nav class="talk-pager pp-pager" aria-label="Previous and next paper in the schedule">
  ${pagerLink(prev, "", "← Previous in schedule")}
  ${pagerLink(next, "talk-pager__link--next", "Next in schedule →")}
</nav>
<p class="pp-back"><a href="./#${encodeURIComponent(p.id)}">← Back to all accepted papers</a></p>`;
  };

  (page === "list" ? initList : initDetail)();
})();
