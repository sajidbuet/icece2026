// Storage can throw (blocked cookies / some private modes); never let it break the page.
const safeStorage = {
  get(key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } },
  set(key, value) { try { window.localStorage.setItem(key, value); } catch (e) { /* ignore */ } },
  remove(key) { try { window.localStorage.removeItem(key); } catch (e) { /* ignore */ } },
};

(() => {
  const root = document.documentElement;

  // -------- Color mode toggle (light / dark) --------
  const modeBtn = document.querySelector("[data-mode-toggle]");
  const storedMode = safeStorage.get("mode");

  const applyMode = (mode) => {
    if (mode === "light" || mode === "dark") {
      root.setAttribute("data-mode", mode);
    } else {
      root.setAttribute("data-mode", "auto");
    }

    if (modeBtn) {
      const current = root.getAttribute("data-mode") || "auto";
      const icon = modeBtn.querySelector(".mode-icon");

      modeBtn.setAttribute(
        "aria-label",
        current === "dark" ? "Switch to light mode" : "Switch to dark mode"
      );
      modeBtn.setAttribute(
        "title",
        current === "dark" ? "Light mode" : "Dark mode"
      );

      if (icon) {
        icon.textContent = current === "dark" ? "☀" : "☾";
      }
    }
  };

  applyMode(storedMode || "auto");

  if (modeBtn) {
    modeBtn.addEventListener("click", () => {
      const current = root.getAttribute("data-mode") || "auto";

      let next;
      if (current === "dark") {
        next = "light";
      } else {
        next = "dark";
      }

      root.setAttribute("data-mode", next);
      safeStorage.set("mode", next);
      applyMode(next);
    });
  }  

  function initMobileMenu() {
    const nav = document.querySelector(".nav");
    const navToggle = document.querySelector(".nav-toggle");
    const navPanel = document.getElementById("navPanel");
    const navLinks = document.getElementById("navLinks");
    const brand = document.querySelector(".site-header .brand");
    const modeToggle = navPanel?.querySelector(".mode-toggle");
    const announcementBtn = navPanel?.querySelector(".announcement-reopen");
    const navSubmit = navPanel?.querySelector(".nav-submit");
  
    if (!nav || !navToggle || !navPanel || !navLinks || !brand) return;
  
    const MOBILE_BREAKPOINT = 980;
    const isMobile = () => window.innerWidth <= MOBILE_BREAKPOINT;
  
    const originalParent = navPanel.parentNode;
    const originalNextSibling = navPanel.nextSibling;
    const originalNavExtraParent = navPanel.querySelector(".nav-extra");
  
    let panelHead = navPanel.querySelector(".nav-panel-head");
    if (!panelHead) {
      panelHead = document.createElement("div");
      panelHead.className = "nav-panel-head";
      navPanel.prepend(panelHead);
    }
  
    let closeBtn = navPanel.querySelector(".nav-panel-close");
    if (!closeBtn) {
      closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "nav-panel-close";
      closeBtn.setAttribute("aria-label", "Close menu");
      closeBtn.setAttribute("title", "Close menu");
      closeBtn.innerHTML = '<span aria-hidden="true">✕</span>';
    }
  
    let panelBrand = navPanel.querySelector(".nav-panel-brand");
    if (!panelBrand) {
      panelBrand = brand.cloneNode(true);
      panelBrand.classList.add("nav-panel-brand");
    }
  
    let panelControls = navPanel.querySelector(".nav-panel-controls");
    if (!panelControls) {
      panelControls = document.createElement("div");
      panelControls.className = "nav-panel-controls";
    }
  
    const toggleIcon = navToggle.querySelector("span[aria-hidden='true']");
  
    function mountMobileHeader() {
      panelHead.innerHTML = "";
  
      if (!panelBrand.isConnected) {
        panelHead.appendChild(panelBrand);
      } else {
        panelHead.appendChild(panelBrand);
      }
  
      panelControls.innerHTML = "";
  
      if (modeToggle) panelControls.appendChild(modeToggle);
      if (announcementBtn) panelControls.appendChild(announcementBtn);
      panelControls.appendChild(closeBtn);
  
      panelHead.appendChild(panelControls);
    }
  
    function restoreDesktopControls() {
      if (!originalNavExtraParent) return;
  
      if (modeToggle) originalNavExtraParent.prepend(modeToggle);
      if (announcementBtn) {
        if (navSubmit && navSubmit.parentNode === originalNavExtraParent) {
          originalNavExtraParent.insertBefore(announcementBtn, navSubmit);
        } else {
          originalNavExtraParent.appendChild(announcementBtn);
        }
      }
  
      if (closeBtn.parentNode) closeBtn.parentNode.removeChild(closeBtn);
    }
  
    function movePanelToBody() {
      if (navPanel.parentNode !== document.body) {
        document.body.appendChild(navPanel);
      }
      mountMobileHeader();
    }
  
    function movePanelBack() {
      restoreDesktopControls();
  
      if (navPanel.parentNode === originalParent) return;
  
      if (originalNextSibling && originalNextSibling.parentNode === originalParent) {
        originalParent.insertBefore(navPanel, originalNextSibling);
      } else {
        originalParent.appendChild(navPanel);
      }
    }
  
    function syncUI(isOpen) {
      navToggle.setAttribute("aria-expanded", String(isOpen));
      navToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
      navToggle.setAttribute("title", isOpen ? "Close menu" : "Open menu");
      document.body.classList.toggle("menu-open", isOpen);
  
      if (toggleIcon) {
        toggleIcon.textContent = isOpen ? "✕" : "☰";
      }
    }
  
    function openMenu() {
      if (!isMobile()) return;
      movePanelToBody();
      navPanel.classList.add("open");
      syncUI(true);
    }
  
    function closeMenu() {
      navPanel.classList.remove("open");
      syncUI(false);
  
      if (!isMobile()) {
        movePanelBack();
      }
    }
  
    function toggleMenu() {
      if (!isMobile()) return;
      navPanel.classList.contains("open") ? closeMenu() : openMenu();
    }
  
    function handleResize() {
      if (isMobile()) {
        movePanelToBody();
      } else {
        closeMenu();
        movePanelBack();
      }
    }
  
    navToggle.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleMenu();
    });
  
    closeBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeMenu();
    });
  
    navPanel.addEventListener("click", (e) => {
      const link = e.target.closest("a");
      if (link && isMobile()) {
        closeMenu();
      }
    });
  
    document.addEventListener("click", (e) => {
      if (!isMobile()) return;
      if (!navPanel.classList.contains("open")) return;
  
      const clickedInsidePanel = navPanel.contains(e.target);
      const clickedToggle = navToggle.contains(e.target);
  
      if (!clickedInsidePanel && !clickedToggle) {
        closeMenu();
      }
    });
  
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeMenu();
      }
    });
  
    window.addEventListener("resize", handleResize);
  
    handleResize();
    syncUI(false);
  }
  
  initMobileMenu();
  // -------- Back to top --------
  const toTopBtn = document.querySelector("[data-to-top]");
  const onScrollTop = () => {
    if (!toTopBtn) return;
    const show = window.scrollY > 650;
    toTopBtn.classList.toggle("show", show);
  };
  window.addEventListener("scroll", onScrollTop, { passive: true });
  onScrollTop();

  if (toTopBtn) {
    toTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // -------- Scroll progress bar --------
  const prog = document.querySelector(".scroll-progress span");
  const updateProgress = () => {
    if (!prog) return;
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    const pct = max > 0 ? (doc.scrollTop / max) * 100 : 0;
    prog.style.width = `${pct}%`;
  };
  window.addEventListener("scroll", updateProgress, { passive: true });
  updateProgress();

  // -------- Reveal animations (IntersectionObserver) --------
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion) {
    const reveals = document.querySelectorAll(".reveal");
    const io = new IntersectionObserver((entries) => {
      entries.forEach((ent) => {
        if (ent.isIntersecting) {
          ent.target.classList.add("in");
          io.unobserve(ent.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach((el) => io.observe(el));
  } else {
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("in"));
  }

// -------- Scroll spy --------
const sections = [...document.querySelectorAll("main section[data-nav][id]")];
const navAnchors = [...document.querySelectorAll(".nav-links a[href^='#']")];

const getSpyOffset = () => {
  const header = document.querySelector(".site-header");
  const announcementBar = document.getElementById("announcementBar");

  let offset = 12;
  if (header) offset += header.offsetHeight;
  if (announcementBar && !announcementBar.hidden) offset += announcementBar.offsetHeight;

  return offset;
};

const setActive = (id) => {
  navAnchors.forEach((a) => {
    const match = a.getAttribute("href") === `#${id}`;
    a.classList.toggle("active", match);
  });
};

const spy = () => {
  if (!sections.length) return;

  const offset = getSpyOffset();
  const probeY = offset + 8;

  let current = sections[0].id;

  for (const sec of sections) {
    const rect = sec.getBoundingClientRect();

    if (rect.top <= probeY) {
      current = sec.id;
    }
  }

  // If the last section is near viewport top, keep it active reliably
  for (const sec of sections) {
    const rect = sec.getBoundingClientRect();
    if (rect.top <= probeY && rect.bottom > probeY) {
      current = sec.id;
      break;
    }
  }

  setActive(current);
};

window.addEventListener("scroll", spy, { passive: true });
window.addEventListener("resize", spy);
window.addEventListener("load", spy);
spy();

  // -------- Tabs (Program) --------
  const tabsRoot = document.querySelector("[data-tabs]");
  if (tabsRoot) {
    const tabs = [...tabsRoot.querySelectorAll("[role='tab']")];
    const panels = [...tabsRoot.querySelectorAll("[role='tabpanel']")];

    const activate = (tab) => {
      tabs.forEach((t) => t.setAttribute("aria-selected", t === tab ? "true" : "false"));
      panels.forEach((p) => (p.hidden = p.id !== tab.getAttribute("aria-controls")));
      tab.focus({ preventScroll: true });
    };

    tabs.forEach((t) => {
      t.addEventListener("click", () => activate(t));
      t.addEventListener("keydown", (e) => {
        const idx = tabs.indexOf(t);
        if (e.key === "ArrowRight") activate(tabs[(idx + 1) % tabs.length]);
        if (e.key === "ArrowLeft") activate(tabs[(idx - 1 + tabs.length) % tabs.length]);
      });
    });
  }


  // -------- Program: type filters + live "Now" marker --------
  const program = document.querySelector("[data-program]");
  if (program) {
    const items = [...program.querySelectorAll(".prog-item")];
    const chips = [...document.querySelectorAll("[data-program-filters] [data-filter]")];
    // "overview" = compact one-line-per-slot view (default with JS); others = full detail, optionally filtered.
    const applyFilter = (chip) => {
      const filter = chip.dataset.filter;
      chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
      program.dataset.view = filter === "overview" ? "overview" : "detail";
      items.forEach((li) => {
        li.hidden = filter !== "all" && filter !== "overview" && !li.dataset.cat.split(" ").includes(filter);
      });
    };
    chips.forEach((chip) => chip.addEventListener("click", () => applyFilter(chip)));
    const overviewChip = chips.find((c) => c.dataset.filter === "overview");
    if (overviewChip) applyFilter(overviewChip);

    // Quick links in the page header open the program with a filter already chosen.
    document.querySelectorAll("[data-program-filter]").forEach((link) => {
      link.addEventListener("click", () => {
        const chip = chips.find((c) => c.dataset.filter === link.dataset.programFilter);
        if (chip) chip.click();
      });
    });

    // Track highlight: dim sessions of other tracks, show per-day session counts on the day tabs.
    const trackBar = document.querySelector("[data-track-filters]");
    if (trackBar) {
      trackBar.hidden = false;
      const trackBtns = [...trackBar.querySelectorAll("[data-tn]")];
      const tagged = [...program.querySelectorAll(".prog-sess, .prog-summary abbr")];
      const dayTabs = [...program.querySelectorAll("[role='tab']")];
      const highlight = (tn) => {
        trackBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tn === tn)));
        if (tn) program.dataset.hl = tn; else delete program.dataset.hl;
        program.style.setProperty("--hl", tn ? `var(--t${tn})` : "");
        tagged.forEach((el) => el.classList.toggle("is-hl", !!tn && el.dataset.tracks.split(" ").includes(tn)));
        items.forEach((li) => {
          li.classList.toggle("no-hl", !!tn && !!li.querySelector(".prog-sess") && !li.querySelector(".prog-sess.is-hl"));
        });
        dayTabs.forEach((t) => {
          t.querySelector(".tab-count")?.remove();
          if (!tn) return;
          const n = document.getElementById(t.getAttribute("aria-controls")).querySelectorAll(".prog-sess.is-hl").length;
          t.querySelector(".tab-day").insertAdjacentHTML("beforeend", `<span class="tab-count" title="Sessions in Track ${tn} on this day">${n}</span>`);
        });
      };
      trackBtns.forEach((b) => b.addEventListener("click", () => highlight(b.getAttribute("aria-pressed") === "true" ? "" : b.dataset.tn)));
    }

    // Conference clock is Bangladesh time (UTC+6), whatever the visitor's time zone is.
    const dhakaNow = () => new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString();
    const markNow = () => {
      const iso = dhakaNow();
      const today = iso.slice(0, 10);
      const clock = iso.slice(11, 16);
      items.forEach((li) => {
        const day = li.closest("[data-date]").dataset.date;
        const on = day === today && clock >= li.dataset.start && clock < (li.dataset.end || "23:00");
        li.classList.toggle("is-now", on);
        const badge = li.querySelector(".prog-now");
        if (on && !badge) li.querySelector(".prog-meta").insertAdjacentHTML("beforeend", '<span class="prog-now">Now</span>');
        if (!on && badge) badge.remove();
      });
    };
    markNow();
    setInterval(markNow, 60 * 1000);

    // During the conference, open on today's tab (without moving keyboard focus).
    const todayPanel = program.querySelector(`[data-date="${dhakaNow().slice(0, 10)}"]`);
    if (todayPanel) {
      program.querySelectorAll("[role='tab']").forEach((t) => t.setAttribute("aria-selected", String(t.getAttribute("aria-controls") === todayPanel.id)));
      program.querySelectorAll("[role='tabpanel']").forEach((p) => { p.hidden = p !== todayPanel; });
    }

    // Links to one session (#session-…, used by the paper pages): open its day in the detailed view
    // and flash the session. Runs before the generic hash scroll, which then scrolls to it.
    const revealSession = () => {
      if (!/^#session-[\w-]+$/.test(location.hash)) return;
      const target = document.getElementById(location.hash.slice(1));
      if (!target || !program.contains(target)) return;
      const panel = target.closest("[role='tabpanel']");
      if (panel && panel.hidden) {
        program.querySelectorAll("[role='tab']").forEach((t) => t.setAttribute("aria-selected", String(t.getAttribute("aria-controls") === panel.id)));
        program.querySelectorAll("[role='tabpanel']").forEach((p) => { p.hidden = p !== panel; });
      }
      const item = target.closest(".prog-item");
      if (program.dataset.view === "overview" || (item && item.hidden)) {
        const allChip = chips.find((c) => c.dataset.filter === "all");
        if (allChip) applyFilter(allChip);
      }
      target.classList.remove("is-target");
      void target.offsetWidth; // restart the flash animation
      target.classList.add("is-target");
    };
    revealSession();
    window.addEventListener("hashchange", revealSession);
  }


  // -------- Dismissible announcement banner (disabled for now) --------
  /*
  const announcementBar = document.getElementById("announcementBar");
  const announcementText = document.getElementById("announcementText");
  const announcementTrack = document.getElementById("announcementTrack");
  const announcementClose = document.getElementById("announcementClose");
  const announcementReopen = document.getElementById("announcementReopen");

  const announcementVersion = "2026-student-project-competition-v1";
  const announcements = [
    "Student Project Registration open. See the Competition section for details.",
  ];

  if (announcementBar && announcementText && announcementTrack && announcementClose && announcementReopen && announcements.length) {
    const storageKey = `icece-announcement-dismissed-${announcementVersion}`;
    const reduceAnnouncementMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rotationDelay = reduceAnnouncementMotion ? 5000 : 7000;
    let messageIndex = 0;
    let rotationTimer = null;

    const announcementViewport = announcementTrack.parentElement;
    const marqueeSpeed = 70; // px per second
    const ease = "cubic-bezier(.2,.8,.2,1)";
    let paused = false;
    let marquee = null; // the running scroll animation (Web Animations API)
    let step = 0; // bumped on every pause/resume so stale async steps bail out

    const setX = (x) => { announcementTrack.style.transform = `translateX(${x}px)`; };
    const currentX = () => {
      const t = getComputedStyle(announcementTrack).transform;
      return t && t !== "none" ? new DOMMatrixReadOnly(t).m41 : 0;
    };
    const stopMarquee = () => {
      if (marquee) { marquee.onfinish = null; marquee.cancel(); marquee = null; }
    };

    // Scroll from startX out past the left edge at a steady speed, then loop
    // (in from the right edge) with the next message.
    const runMarquee = (startX) => {
      stopMarquee();
      const from = announcementViewport.clientWidth;
      const to = -announcementTrack.scrollWidth;
      const x0 = startX === undefined ? from : startX;
      setX(x0);
      marquee = announcementTrack.animate(
        [{ transform: `translateX(${x0}px)` }, { transform: `translateX(${to}px)` }],
        { duration: Math.max(1500, ((x0 - to) / marqueeSpeed) * 1000), easing: "linear" }
      );
      marquee.onfinish = () => {
        messageIndex = (messageIndex + 1) % announcements.length;
        renderAnnouncement();
      };
    };

    const renderAnnouncement = () => {
      announcementText.textContent = announcements[messageIndex];
      if (!reduceAnnouncementMotion && !paused) runMarquee();
    };

    // Animate the notice's height between one line and the full wrapped text.
    const animateHeight = (fromH, toH, duration) => {
      if (Math.abs(fromH - toH) < 1) return Promise.resolve();
      return announcementViewport.animate(
        [{ height: `${fromH}px` }, { height: `${toH}px` }],
        { duration, easing: ease }
      ).finished.catch(() => {});
    };

    // Hover / focus: ease the scrolling text to a stop at the left edge,
    // then smoothly open the bar to show the whole notice.
    const pauseTicker = async () => {
      const my = ++step;
      stopRotation();
      if (reduceAnnouncementMotion) { announcementBar.classList.add("is-paused"); return; }

      const x = currentX();
      stopMarquee();
      setX(x);
      if (Math.abs(x) <= announcementViewport.clientWidth / 3) {
        // Close to the start: glide the text to the left edge and let it settle.
        const glide = announcementTrack.animate(
          [{ transform: `translateX(${x}px)` }, { transform: "translateX(0px)" }],
          { duration: Math.min(600, Math.max(280, Math.abs(x) * 1.2)), easing: ease }
        );
        setX(0);
        await glide.finished.catch(() => {});
      } else {
        // Far from the start: a long slide would look odd, so fade out, reset, fade in.
        const fadeOut = announcementTrack.animate(
          [{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: "ease-out", fill: "forwards" }
        );
        await fadeOut.finished.catch(() => {});
        if (my !== step) { fadeOut.cancel(); return; }
        setX(0);
        announcementTrack.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-in" });
        fadeOut.cancel();
      }
      if (my !== step) return;

      const oneLine = announcementViewport.getBoundingClientRect().height;
      announcementBar.classList.add("is-paused");
      const full = announcementViewport.getBoundingClientRect().height;
      await animateHeight(oneLine, full, 320);
    };

    // Leave / blur: close back to one line, then carry on scrolling from where the text is.
    const resumeTicker = async () => {
      const my = ++step;
      if (reduceAnnouncementMotion) { announcementBar.classList.remove("is-paused"); startRotation(); return; }

      if (announcementBar.classList.contains("is-paused")) {
        const full = announcementViewport.getBoundingClientRect().height;
        announcementBar.classList.remove("is-paused");
        const oneLine = announcementViewport.getBoundingClientRect().height;
        await animateHeight(full, oneLine, 260);
        if (my !== step) return;
      }
      runMarquee(currentX());
      startRotation();
    };

    const setPaused = (value) => {
      if (paused === value) return;
      paused = value;
      if (value) pauseTicker(); else resumeTicker();
    };
    announcementViewport.setAttribute("tabindex", "0");
    announcementViewport.setAttribute("title", announcements.join("  •  "));
    announcementViewport.addEventListener("mouseenter", () => setPaused(true));
    announcementViewport.addEventListener("mouseleave", () => {
      if (!announcementViewport.contains(document.activeElement)) setPaused(false);
    });
    announcementViewport.addEventListener("focus", () => setPaused(true));
    announcementViewport.addEventListener("blur", () => setPaused(false));
    // Touch screens have no hover: a tap toggles between paused and scrolling.
    announcementViewport.addEventListener("click", (e) => {
      if (e.pointerType === "touch" || e.pointerType === "pen") setPaused(!paused);
    });
    window.addEventListener("resize", () => {
      if (!paused && !announcementBar.hidden) renderAnnouncement();
    });

    function stopRotation() {
      if (rotationTimer) {
        window.clearInterval(rotationTimer);
        rotationTimer = null;
      }
    }

    function startRotation() {
      stopRotation();
      // The scrolling ticker advances on its own; timed rotation is only for reduced motion.
      if (reduceAnnouncementMotion && announcements.length > 1) {
        rotationTimer = window.setInterval(() => {
          messageIndex = (messageIndex + 1) % announcements.length;
          renderAnnouncement();
        }, rotationDelay);
      }
    };

    const showAnnouncement = () => {
      announcementBar.hidden = false;
      announcementReopen.hidden = true;
      announcementReopen.setAttribute("aria-expanded", "true");
      renderAnnouncement();
      startRotation();
      safeStorage.remove(storageKey);
    };

    const hideAnnouncement = () => {
      announcementBar.hidden = true;
      announcementReopen.hidden = false;
      announcementReopen.setAttribute("aria-expanded", "false");
      paused = false;
      step++;
      stopMarquee();
      announcementBar.classList.remove("is-paused");
      stopRotation();
      safeStorage.set(storageKey, "1");
    };

    if (safeStorage.get(storageKey) === "1") {
      hideAnnouncement();
    } else {
      showAnnouncement();
    }

    announcementClose.addEventListener("click", hideAnnouncement);
    announcementReopen.addEventListener("click", showAnnouncement);
  }
  */

  // Contact form -> open user's email client (no backend)
const contact = document.getElementById("contactForm");
if (contact) {
  contact.addEventListener("submit", (e) => {
    e.preventDefault();

    const name = contact.querySelector("input[name='name']")?.value?.trim() || "";
    const email = contact.querySelector("input[name='email']")?.value?.trim() || "";
    const msg = contact.querySelector("textarea[name='message']")?.value?.trim() || "";

    // Build subject/body
    const to = "iceceorg@eee.buet.ac.bd";
    const subject = `ICECE 2026 Inquiry${name ? " — " + name : ""}`;
    const body =
`Hello ICECE Organizing Committee,

${msg || "[Write your message here]"}

—
Name: ${name || "[Your name]"}
Email: ${email || "[Your email]"}`;

    const mailto =
      `mailto:${encodeURIComponent(to)}` +
      `?subject=${encodeURIComponent(subject)}` +
      `&body=${encodeURIComponent(body)}`;

    // Open default email app
    window.location.href = mailto;
  });
}

})();

(function () {
  const hero = document.querySelector("[data-hero-slider]");
  // Embedded program (?embed=program): the hero is hidden, so don't run (or load) the slideshow.
  if (!hero || document.documentElement.classList.contains("embed-program")) return;

  const slides = Array.from(hero.querySelectorAll(".hero-slide"));
  const dotsWrap = hero.querySelector(".hero-dots");
  if (!slides.length || !dotsWrap) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const autoplayDelay = 5500;

  let current = 0;
  let timer = null;

  // Slides other than the first carry data-bg and are loaded on demand,
  // so the first paint only downloads one hero image.
  function loadSlide(slide) {
    const src = slide && slide.dataset.bg;
    if (!src) return;
    slide.style.backgroundImage = `url('${src}')`;
    delete slide.dataset.bg;
  }

  function setActive(index) {
    loadSlide(slides[index]);
    loadSlide(slides[(index + 1) % slides.length]); // prefetch the next slide
    slides.forEach((slide, i) => {
      slide.classList.toggle("is-active", i === index);
      slide.setAttribute("aria-hidden", i === index ? "false" : "true");
    });

    const dots = dotsWrap.querySelectorAll(".hero-dot");
    dots.forEach((dot, i) => {
      const active = i === index;
      dot.classList.toggle("is-active", active);
      dot.setAttribute("aria-current", active ? "true" : "false");
    });

    current = index;
  }

  function nextSlide() {
    const next = (current + 1) % slides.length;
    setActive(next);
  }

  function stopAutoplay() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  function startAutoplay() {
    stopAutoplay();
    if (reduceMotion.matches || slides.length < 2) return;
    timer = setInterval(nextSlide, autoplayDelay);
  }

  function restartAutoplay() {
    startAutoplay();
  }

  slides.forEach((slide, i) => {
    slide.setAttribute("aria-hidden", i === 0 ? "false" : "true");

    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "hero-dot" + (i === 0 ? " is-active" : "");
    dot.setAttribute("aria-label", `Go to slide ${i + 1}`);
    dot.setAttribute("aria-current", i === 0 ? "true" : "false");

    dot.addEventListener("click", function () {
      setActive(i);
      restartAutoplay();
    });

    dotsWrap.appendChild(dot);
  });

  hero.addEventListener("mouseenter", stopAutoplay);
  hero.addEventListener("mouseleave", startAutoplay);
  hero.addEventListener("focusin", stopAutoplay);
  hero.addEventListener("focusout", startAutoplay);

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      stopAutoplay();
    } else {
      startAutoplay();
    }
  });

  if (typeof reduceMotion.addEventListener === "function") {
    reduceMotion.addEventListener("change", function () {
      if (reduceMotion.matches) {
        stopAutoplay();
      } else {
        startAutoplay();
      }
    });
  } else if (typeof reduceMotion.addListener === "function") {
    reduceMotion.addListener(function () {
      if (reduceMotion.matches) {
        stopAutoplay();
      } else {
        startAutoplay();
      }
    });
  }

  setActive(0);
  startAutoplay();
})();

// -------- Load inline QR code fragment --------
(() => {
  const mount = document.getElementById("contactQrMount");
  if (!mount) return;

  fetch("qrcode.html")
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Failed to load qrcode.html: ${response.status}`);
      }
      return response.text();
    })
    .then((svgMarkup) => {
      mount.innerHTML = svgMarkup;
    })
    .catch((error) => {
      console.error(error);
      mount.innerHTML = `
        <span style="font-size:12px; color:var(--muted); text-align:center;">
          QR unavailable
        </span>
      `;
    });
})();

// Remove quick links whose section does not exist
(() => {
  document.querySelectorAll('.quick-links a[href^="#"]').forEach((a) => {
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) a.closest('li')?.remove();
  });
})();

// -------- Hero lead rotating highlight --------
(() => {
  const rotator = document.querySelector(".hero-rotator");
  if (!rotator) return;

  const words = Array.from(rotator.querySelectorAll(".hero-rotator-word"));
  if (words.length < 2) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) return;

  let index = words.findIndex((word) => word.classList.contains("is-active"));
  if (index < 0) index = 0;

  setInterval(() => {
    words[index].classList.remove("is-active");
    index = (index + 1) % words.length;
    words[index].classList.add("is-active");
  }, 2200);
})();


// -------- Open accordion from anchor links and scroll with header offset --------
(() => {
  const getHeaderOffset = () => {
    const header = document.querySelector(".site-header");
    const announcementBar = document.getElementById("announcementBar");

    let offset = 16;
    if (header) offset += header.offsetHeight;
    if (announcementBar && !announcementBar.hidden) offset += announcementBar.offsetHeight;

    return offset;
  };

  const scrollToWithOffset = (element) => {
    if (!element) return;

    const top = element.getBoundingClientRect().top + window.pageYOffset - getHeaderOffset();
    window.scrollTo({
      top: Math.max(0, top),
      behavior: "smooth"
    });
  };

  // "#178" (paper archive) is not a valid CSS selector, so look ids up directly.
  const findHashTarget = (hash) => {
    try { return document.getElementById(decodeURIComponent(hash.slice(1))); } catch (e) { return null; }
  };

  const openTargetAccordion = (target) => {
    if (!target) return false;

    // Direct target is a <details>
    if (target.matches("details")) {
      target.open = true;
      return true;
    }

    // Target is inside a <details>
    const parentDetails = target.closest("details");
    if (parentDetails) {
      parentDetails.open = true;
      return true;
    }

    return false;
  };

  const handleHashNavigation = (hash, smooth = true) => {
    if (!hash || hash === "#") return;

    const target = findHashTarget(hash);
    if (!target) return;

    // If target is or is inside an accordion, open it first
    openTargetAccordion(target);

    // If target is a summary, open its parent details and scroll to summary
    const scrollTarget = target.matches("summary")
      ? target
      : target.matches("details")
        ? target.querySelector("summary") || target
        : target;

    // Wait a frame so <details> expands before measuring position
    requestAnimationFrame(() => {
      if (smooth) {
        scrollToWithOffset(scrollTarget);
      } else {
        const top = scrollTarget.getBoundingClientRect().top + window.pageYOffset - getHeaderOffset();
        window.scrollTo(0, Math.max(0, top));
      }
    });
  };

  // Intercept in-page anchor clicks
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;

    const hash = link.getAttribute("href");
    if (!hash || hash === "#") return;

    const target = findHashTarget(hash);
    if (!target) return;

    e.preventDefault();

    // Update URL hash without default jump
    // In the embedded program (an iframe), don't add entries to the parent's session history.
    if (document.documentElement.classList.contains("embed-program")) history.replaceState(null, "", hash);
    else history.pushState(null, "", hash);

    handleHashNavigation(hash, true);
  });

  // Handle page load with a hash
  window.addEventListener("load", () => {
    if (window.location.hash) {
      handleHashNavigation(window.location.hash, false);
    }
  });

  // Handle back/forward hash changes
  window.addEventListener("hashchange", () => {
    handleHashNavigation(window.location.hash, true);
  });
})();

// -------- Quick Links search: options panel (track, day, session, format, sort) --------
// Built from the program on this page; submitting opens papers/index.html with the same URL
// parameters the paper list understands (q, track, day, session, type, sort).
(() => {
  const form = document.getElementById("qlinkSearchForm");
  const panel = document.getElementById("qlinkFilters");
  if (!form || !panel) return;

  const input = form.querySelector("input[name='q']");
  const trackBox = panel.querySelector("[data-qf-tracks]");
  const trackInput = panel.querySelector("[data-qf-track]");
  const daySel = panel.querySelector("[data-qf-day]");
  const sessSel = panel.querySelector("[data-qf-session]");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // Days from the program tabs; sessions (with papers) from the program list.
  const panels = [...document.querySelectorAll("#program [role='tabpanel']")];
  const days = panels.map((p, i) => {
    const tab = document.querySelector(`[role='tab'][aria-controls='${p.id}']`);
    const label = tab ? `${tab.querySelector(".tab-day")?.textContent.trim()} · ${tab.querySelector(".tab-date")?.textContent.trim()}` : `Day ${i + 1}`;
    return { n: String(i + 1), label, panel: p };
  });
  const sessions = days.flatMap((d) =>
    [...d.panel.querySelectorAll(".prog-sess")]
      .filter((s) => s.querySelector(".prog-papers li"))
      .map((s) => ({
        day: d.n,
        tracks: (s.dataset.tracks || s.dataset.tn || "").split(" "),
        code: s.querySelector(".prog-sess__code")?.textContent.trim() || "",
        abbr: s.querySelector(".prog-sess__abbr")?.textContent.trim() || "",
      }))
  );
  const usedTracks = new Set(sessions.flatMap((s) => s.tracks));

  trackBox.innerHTML = [...document.querySelectorAll("[data-track-filters] .prog-track[data-tn]")]
    .filter((b) => usedTracks.has(b.dataset.tn))
    .map((b) => `<button type="button" class="qf-track" data-tn="${esc(b.dataset.tn)}" aria-pressed="false" title="${esc(b.title)}">${b.innerHTML}</button>`)
    .join("");
  daySel.insertAdjacentHTML("beforeend", days.map((d) => `<option value="${d.n}">${esc(d.label)}</option>`).join(""));

  const fillSessions = () => {
    const keep = sessSel.value;
    const list = sessions.filter((s) => (!daySel.value || s.day === daySel.value) && (!trackInput.value || s.tracks.includes(trackInput.value)));
    sessSel.innerHTML = '<option value="">All sessions</option>' +
      list.map((s) => `<option value="${esc(s.code)}">${esc(s.code)} · ${esc(s.abbr)}</option>`).join("");
    sessSel.value = list.some((s) => s.code === keep) ? keep : "";
  };
  fillSessions();

  trackBox.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tn]");
    if (!b) return;
    trackInput.value = trackInput.value === b.dataset.tn ? "" : b.dataset.tn;
    trackBox.querySelectorAll("[data-tn]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.tn === trackInput.value)));
    fillSessions();
  });
  daySel.addEventListener("change", fillSessions);

  const hasChoice = () => [...panel.querySelectorAll("select, input")].some((el) => el.value);
  const setOpen = (open) => {
    panel.hidden = !open;
    input.setAttribute("aria-expanded", String(open));
  };
  input.setAttribute("aria-controls", panel.id);
  input.setAttribute("aria-expanded", "false");
  input.addEventListener("focus", () => setOpen(true));
  input.addEventListener("click", () => setOpen(true));
  panel.querySelector("[data-qf-close]").addEventListener("click", () => setOpen(false));
  document.addEventListener("pointerdown", (e) => {
    if (!panel.hidden && !form.contains(e.target) && !panel.contains(e.target) && !hasChoice() && !input.value) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panel.hidden && (form.contains(document.activeElement) || panel.contains(document.activeElement))) {
      setOpen(false);
      document.activeElement.blur(); // refocusing the box would reopen the panel
    }
  });

  // Leave out empty options so the URL stays short (q is always sent, so the list page opens its filters).
  form.addEventListener("submit", () => {
    panel.querySelectorAll("select, input").forEach((el) => { el.disabled = !el.value; });
    setTimeout(() => panel.querySelectorAll("select, input").forEach((el) => { el.disabled = false; }), 0);
  });
})();

// -------- "Add to Home Screen": install the ICECE 2026 papers app --------
// Chrome/Edge/Samsung (Android, desktop) give an install prompt; iPhone/iPad and others get short instructions.
(() => {
  const base = new URL(".", document.currentScript?.src || location.href);   // /2026/
  const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
  // Offline cache only on the live site, so local editing never serves stale files.
  if ("serviceWorker" in navigator && location.protocol === "https:" && !isLocal) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register(new URL("sw.js", base).href, { scope: base.pathname }).catch(() => {});
    });
  }

  const buttons = () => document.querySelectorAll("[data-install-app]");
  const standalone = () => window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  const hideAll = () => buttons().forEach((b) => { b.hidden = true; });
  if (standalone()) { hideAll(); return; }   // already running as the app

  let deferred = null;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; });
  window.addEventListener("appinstalled", () => { deferred = null; hideAll(); });

  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/.test(ua);
  const share = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" style="vertical-align:-3px"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M6 11H5v10h14V11h-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const steps = isIOS
    ? `<ol><li>Tap the <b>Share</b> button ${share} in Safari's toolbar.</li><li>Scroll down and tap <b>Add to Home Screen</b>.</li><li>Tap <b>Add</b>.</li></ol>`
    : isAndroid
      ? "<ol><li>Open the browser menu <b>⋮</b>.</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li></ol>"
      : "<ol><li>In Chrome or Edge, click the <b>install</b> icon in the address bar, or open the menu and choose <b>Install ICECE 2026</b>.</li><li>On a phone, open this page and use <b>Add to Home Screen</b>.</li></ol>";

  const showHelp = () => {
    let dlg = document.getElementById("installHelp");
    if (!dlg) {
      dlg = document.createElement("dialog");
      dlg.id = "installHelp";
      dlg.className = "install-help";
      dlg.setAttribute("aria-labelledby", "installHelpTitle");
      dlg.innerHTML = `<h2 id="installHelpTitle">Add ICECE 2026 to your home screen</h2>
<p>Opens the accepted papers and program like an app, and keeps working offline once opened.</p>${steps}
<form method="dialog"><button class="btn btn-primary btn-compact" type="submit">OK</button></form>`;
      dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });   // click on backdrop
      document.body.appendChild(dlg);
    }
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  };

  document.addEventListener("click", async (e) => {
    if (!e.target.closest("[data-install-app]")) return;
    if (deferred) {
      deferred.prompt();
      const { outcome } = await deferred.userChoice;
      deferred = null;
      if (outcome === "accepted") hideAll();
      return;
    }
    showHelp();
  });
})();

// -------- Embedded program (?embed=program): links leave the frame and open in the app window --------
(() => {
  if (!document.documentElement.classList.contains("embed-program")) return;
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    // Keep links that already open a new tab (PDFs); everything else replaces the papers page.
    if (a && !a.getAttribute("href").startsWith("#") && !a.target) a.target = "_top";
  }, true);
  // Escape inside the frame closes the overlay in the papers page.
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && window.parent !== window) window.parent.postMessage("icece-program-close", location.origin);
  });
})();

// -------- Venue graphics: inline SVG (follows colour mode) + zoomable viewer --------
(() => {
  const buttons = document.querySelectorAll("[data-venue-src]");
  if (!buttons.length) return;

  // Replace each <img> with the inline SVG so the site's light/dark variables apply.
  const svgs = new Map();
  const load = (btn) => {
    const src = btn.dataset.venueSrc;
    if (!svgs.has(src)) {
      svgs.set(src, fetch(src).then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
        .then((text) => new DOMParser().parseFromString(text, "image/svg+xml").documentElement)
        .then((svg) => (svg.nodeName === "svg" ? svg : Promise.reject("not svg"))));
    }
    return svgs.get(src);
  };
  const inline = (btn) => load(btn).then((svg) => {
    const img = btn.querySelector("img");
    const copy = document.importNode(svg, true);
    copy.setAttribute("aria-hidden", "true");          // the button's label and the img alt describe it
    copy.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
    copy.removeAttribute("aria-labelledby");
    if (img) img.replaceWith(copy);
  }).catch(() => { /* keep the <img> */ });
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { io.unobserve(e.target); inline(e.target); }
    }), { rootMargin: "400px" });
    buttons.forEach((b) => io.observe(b));
  } else buttons.forEach(inline);

  // Viewer
  let dlg, stage, content, help, s = 1, tx = 0, ty = 0, base = 1, lastFocus;
  const MAX = 8;
  const apply = () => { content.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`; };
  const clamp = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    const cw = content.offsetWidth * s, ch = content.offsetHeight * s;
    tx = cw <= w ? (w - cw) / 2 : Math.min(0, Math.max(w - cw, tx));
    ty = ch <= h ? (h - ch) / 2 : Math.min(0, Math.max(h - ch, ty));
  };
  const fit = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    content.style.width = w + "px";
    base = Math.min(1, h / Math.max(1, content.offsetHeight));   // whole drawing visible
    s = base; clamp(); apply();
  };
  const zoomAt = (factor, x, y) => {
    const ns = Math.min(base * MAX, Math.max(base, s * factor));
    tx = x - (x - tx) * (ns / s);
    ty = y - (y - ty) * (ns / s);
    s = ns; clamp(); apply();
  };
  const centre = () => [stage.clientWidth / 2, stage.clientHeight / 2];

  const build = () => {
    dlg = document.createElement("dialog");
    dlg.className = "vz";
    dlg.innerHTML = `<div class="vz-stage"><div class="vz-content"></div></div>
<div class="vz-tools">
  <button type="button" data-vz="in" aria-label="Zoom in">+</button>
  <button type="button" data-vz="out" aria-label="Zoom out">&minus;</button>
  <button type="button" data-vz="fit" aria-label="Fit to screen">&#x2922;</button>
  <button type="button" data-vz="close" aria-label="Close">&times;</button>
</div>
<p class="vz-help">Pinch, scroll or double-tap to zoom · drag to move</p>`;
    document.body.appendChild(dlg);
    stage = dlg.querySelector(".vz-stage");
    content = dlg.querySelector(".vz-content");
    help = dlg.querySelector(".vz-help");

    dlg.querySelector(".vz-tools").addEventListener("click", (e) => {
      const b = e.target.closest("[data-vz]");
      if (!b) return;
      const act = b.dataset.vz;
      if (act === "close") dlg.close();
      else if (act === "fit") fit();
      else zoomAt(act === "in" ? 1.6 : 1 / 1.6, ...centre());
    });
    dlg.addEventListener("close", () => {
      document.documentElement.classList.remove("vz-open");
      content.replaceChildren();
      if (lastFocus) lastFocus.focus();
    });
    window.addEventListener("resize", () => { if (dlg.open) fit(); });

    stage.addEventListener("wheel", (e) => {
      e.preventDefault();
      const r = stage.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0015)), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });

    // Pointer pan (one finger / mouse) and pinch (two fingers)
    const pts = new Map();
    let pinch = null, lastTap = 0;
    const pos = (e) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    stage.addEventListener("pointerdown", (e) => {
      stage.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, pos(e));
      stage.classList.add("is-dragging");
      help.hidden = true;
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s };
      }
      // double tap / double click
      if (pts.size === 1 && e.timeStamp - lastTap < 300) {
        const [x, y] = pos(e);
        s > base * 1.5 ? fit() : zoomAt(2.5, x, y);
        lastTap = 0;
      } else lastTap = e.timeStamp;
    });
    stage.addEventListener("pointermove", (e) => {
      if (!pts.has(e.pointerId)) return;
      const prev = pts.get(e.pointerId), cur = pos(e);
      pts.set(e.pointerId, cur);
      if (pts.size === 1) {
        tx += cur[0] - prev[0]; ty += cur[1] - prev[1]; clamp(); apply();
      } else if (pts.size === 2 && pinch) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        // pan with the midpoint, then zoom about it
        const pm = [(prev[0] + (a === cur ? b : a)[0]) / 2, (prev[1] + (a === cur ? b : a)[1]) / 2];
        tx += mx - pm[0]; ty += my - pm[1];
        zoomAt((pinch.s * d / pinch.d) / s, mx, my);
      }
    });
    const up = (e) => {
      pts.delete(e.pointerId);
      if (pts.size < 2) pinch = null;
      if (!pts.size) stage.classList.remove("is-dragging");
    };
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", up);
  };

  const open = (btn) => load(btn).then((svg) => {
    if (!dlg) build();
    lastFocus = btn;
    const copy = document.importNode(svg, true);
    copy.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
    copy.removeAttribute("aria-labelledby");
    copy.setAttribute("aria-label", btn.getAttribute("aria-label").replace(/^Enlarge /, ""));
    content.replaceChildren(copy);
    dlg.setAttribute("aria-label", copy.getAttribute("aria-label"));
    help.hidden = false;
    document.documentElement.classList.add("vz-open");
    dlg.showModal();
    requestAnimationFrame(fit);
  }).catch(() => window.open(btn.dataset.venueSrc, "_blank", "noopener"));

  buttons.forEach((b) => b.addEventListener("click", () => open(b)));
})();
