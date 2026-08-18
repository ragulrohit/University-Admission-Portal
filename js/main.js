/* ============================================================
   UNIVERSE ADMISSION PORTAL — Shared Engine (vanilla JS)
   Particles / Navbar / Reveal / Counters / Ripple / Toasts / etc.
   ============================================================ */
(function () {
  "use strict";

  /* ---------- Utility ---------- */
  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- Page loader ---------- */
  const loader = $("#page-loader");
  window.addEventListener("load", () => {
    if (loader) setTimeout(() => loader.classList.add("done"), 450);
  });
  setTimeout(() => { if (loader) loader.classList.add("done"); }, 3200);

  /* ---------- Page transition on nav clicks ---------- */
  const pTrans = $("#page-transition");
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-transition]");
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
    const href = a.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("javascript")) return;
    e.preventDefault();
    if (pTrans) {
      pTrans.classList.add("active");
      setTimeout(() => { window.location.href = href; }, 520);
    } else {
      window.location.href = href;
    }
  });

  /* ---------- Navbar: scroll / hide ---------- */
  const header = $(".site-header");
  let lastY = 0;
  const onScrollNav = () => {
    if (!header) return;
    const y = window.scrollY;
    header.classList.toggle("scrolled", y > 20);
    if (y > 260 && y > lastY && !$(".nav-drawer.open")) header.classList.add("hide-nav");
    else header.classList.remove("hide-nav");
    lastY = y;
  };
  window.addEventListener("scroll", onScrollNav, { passive: true });
  onScrollNav();

  /* ---------- Mobile drawer ---------- */
  const burger = $(".hamburger");
  const drawer = $(".nav-drawer");
  const mask = $(".drawer-backdrop");
  const toggleDrawer = (open) => {
    if (!drawer) return;
    const isOpen = open !== undefined ? open : !drawer.classList.contains("open");
    drawer.classList.toggle("open", isOpen);
    if (burger) burger.classList.toggle("open", isOpen);
    if (mask) mask.classList.toggle("show", isOpen);
    document.body.style.overflow = isOpen ? "hidden" : "";
  };
  if (burger) burger.addEventListener("click", () => toggleDrawer());
  if (mask) mask.addEventListener("click", () => toggleDrawer(false));
  const drawerClose = $(".drawer-close");
  if (drawerClose) drawerClose.addEventListener("click", () => toggleDrawer(false));
  $$(".nav-drawer a").forEach(a => a.addEventListener("click", () => toggleDrawer(false)));

  /* ---------- Active nav link ---------- */
  const path = window.location.pathname.split("/").pop() || "index.html";
  $$(".nav-links a, .nav-drawer a").forEach(a => {
    const href = a.getAttribute("href");
    if (href === path) a.classList.add("active");
    if ((path === "index.html") && href === "index.html") a.classList.add("active");
  });

  /* ---------- Particles canvas ---------- */
  function initParticles() {
    const canvas = $("#particles");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let W, H, parts = [];
    const COLORS = ["#1d3fd8", "#7c3aed", "#22d3ee", "#fb923c"];
    function resize() {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
      const n = Math.min(90, Math.floor(W * H / 16000));
      parts = Array.from({ length: n }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        r: Math.random() * 2.4 + 0.6,
        vx: (Math.random() - 0.5) * 0.5, vy: (Math.random() - 0.5) * 0.5,
        c: COLORS[Math.floor(Math.random() * COLORS.length)],
        a: Math.random() * 0.5 + 0.15,
        tw: Math.random() * 0.02
      }));
    }
    function tick() {
      ctx.clearRect(0, 0, W, H);
      parts.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.a += p.tw;
        if (p.a > 0.7 || p.a < 0.1) p.tw *= -1;
        if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
        if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.c;
        ctx.globalAlpha = Math.max(0.08, p.a);
        ctx.shadowColor = p.c; ctx.shadowBlur = 8;
        ctx.fill();
      });
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
      requestAnimationFrame(tick);
    }
    resize();
    window.addEventListener("resize", resize);
    tick();
  }
  initParticles();

  /* ---------- Scroll reveal ---------- */
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        en.target.classList.add("is-visible");
        revealObserver.unobserve(en.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  $$("[data-reveal]").forEach(el => revealObserver.observe(el));

  /* ---------- Animated counters ---------- */
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target;
      counterObserver.unobserve(el);
      const target = parseFloat(el.dataset.count || "0");
      const dec = el.dataset.decimals ? parseInt(el.dataset.decimals) : 0;
      const suffix = el.dataset.suffix || "";
      const dur = 1900;
      const t0 = performance.now();
      const easeOut = t => 1 - Math.pow(1 - t, 3);
      (function step(now) {
        const p = clamp((now - t0) / dur, 0, 1);
        const val = target * easeOut(p);
        el.textContent = val.toLocaleString("en-IN", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suffix;
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    });
  }, { threshold: 0.4 });
  $$("[data-count]").forEach(el => counterObserver.observe(el));

  /* ---------- Button ripple ---------- */
  document.addEventListener("pointerdown", (e) => {
    const btn = e.target.closest(".btn");
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const d = Math.max(rect.width, rect.height) * 1.2;
    const r = document.createElement("span");
    r.className = "btn-ripple";
    r.style.width = r.style.height = d + "px";
    r.style.left = (e.clientX - rect.left - d / 2) + "px";
    r.style.top = (e.clientY - rect.top - d / 2) + "px";
    btn.appendChild(r);
    setTimeout(() => r.remove(), 700);
  });

  /* ---------- Magnetic buttons ---------- */
  if (window.matchMedia("(pointer:fine)").matches) {
    $$(".btn-magnetic").forEach(btn => {
      btn.addEventListener("pointermove", (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.22;
        const y = (e.clientY - r.top - r.height / 2) * 0.3;
        btn.style.transform = `translate(${x}px, ${y}px)`;
      });
      btn.addEventListener("pointerleave", () => { btn.style.transform = ""; });
    });
  }

  /* ---------- Hero mouse parallax ---------- */
  const par = $("[data-parallax]");
  if (par && window.matchMedia("(pointer:fine)").matches) {
    const layers = $$("[data-depth]", par);
    document.addEventListener("pointermove", (e) => {
      const x = (e.clientX / window.innerWidth - 0.5);
      const y = (e.clientY / window.innerHeight - 0.5);
      layers.forEach(l => {
        const d = parseFloat(l.dataset.depth || "20");
        l.style.translate = `${(-x * d).toFixed(1)}px ${(-y * d).toFixed(1)}px`;
      });
    }, { passive: true });
  }

  /* ---------- Typing effect ---------- */
  function initTyping() {
    const el = $("[data-typing]");
    if (!el) return;
    const words = el.dataset.typing.split("|");
    let wi = 0, ci = 0, deleting = false;
    el.style.borderRight = "3px solid #7c3aed";
    el.style.paddingRight = "2px";
    (function type() {
      const word = words[wi];
      el.textContent = word.slice(0, ci);
      let delay = deleting ? 45 : 90;
      if (!deleting && ci === word.length) { delay = 1700; deleting = true; }
      else if (deleting && ci === 0) { deleting = false; wi = (wi + 1) % words.length; delay = 400; }
      ci += deleting ? -1 : 1;
      setTimeout(type, delay);
    })();
  }
  initTyping();

  /* ---------- Ticker duplicate for seamless loop ---------- */
  const tickerTrack = $(".ticker .ticker-track");
  if (tickerTrack) tickerTrack.innerHTML += tickerTrack.innerHTML;

  /* ---------- Marquee vertical ---------- */
  const mq = $(".marquee-v .mq-track");
  if (mq) mq.innerHTML += mq.innerHTML;

  /* ---------- Toast system ---------- */
  window.toast = function (msg, type) {
    let wrap = $(".toast-wrap");
    if (!wrap) { wrap = document.createElement("div"); wrap.className = "toast-wrap"; document.body.appendChild(wrap); }
    const t = document.createElement("div");
    t.className = "toast " + (type || "info");
    const icons = { success: "fa-check", error: "fa-xmark", info: "fa-circle-info", warn: "fa-triangle-exclamation" };
    t.innerHTML = `<span class="t-ico"><i class="fa-solid ${icons[type] || icons.info}"></i></span><span>${msg}</span>`;
    wrap.appendChild(t);
    setTimeout(() => { t.classList.add("hide"); setTimeout(() => t.remove(), 420); }, 3400);
  };

  /* ---------- Modal ---------- */
  window.openModal = (id) => { const m = $('#' + id); if (m) m.classList.add("show"); };
  window.closeModal = (id) => { const m = $('#' + id); if (m) m.classList.remove("show"); };
  document.addEventListener("click", (e) => {
    const close = e.target.closest("[data-close-modal]");
    if (close) closeModal(close.closest(".modal").id);
    const back = e.target.closest(".modal-backdrop");
    if (back) back.parentElement.classList.remove("show");
  });

  /* ---------- Confetti ---------- */
  window.confettiBurst = function () {
    const colors = ["#1d3fd8", "#7c3aed", "#22d3ee", "#fb923c", "#10b981", "#f43f5e"];
    for (let i = 0; i < 60; i++) {
      const c = document.createElement("div");
      c.className = "confetti";
      c.style.left = Math.random() * 100 + "vw";
      c.style.background = colors[Math.floor(Math.random() * colors.length)];
      c.style.animationDelay = Math.random() * 0.5 + "s";
      c.style.transform = "rotate(" + Math.random() * 360 + "deg)";
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 3600);
    }
  };

  /* ---------- Tabs ---------- */
  document.addEventListener("click", (e) => {
    const tab = e.target.closest("[data-tab-target]");
    if (!tab) return;
    const group = tab.closest(".tabs");
    $$(".tab", group).forEach(t => t.classList.remove("active"));
    tab.classList.add("active");
    const scope = tab.closest("[data-tabs-scope]") || document;
    const cardScope = scope.dataset.tabsScope ? document.getElementById(scope.dataset.tabsScope) : scope;
    const cards = cardScope ? $$('[data-cat]', cardScope) : [];
    if (cards.length) {
      const category = tab.dataset.tabTarget.replace(/-p$/, "");
      cards.forEach(card => { card.style.display = category === "all" || card.dataset.cat === category ? "" : "none"; });
      return;
    }
    $$("[data-tab-panel]", scope).forEach(p => {
      p.classList.toggle("hidden", p.id !== tab.dataset.tabTarget);
    });
  });

  /* ---------- Accordion ---------- */
  document.addEventListener("click", (e) => {
    const head = e.target.closest(".acc-head");
    if (!head) return;
    const item = head.closest(".acc-item");
    const body = $(".acc-body", item);
    const isOpen = item.classList.contains("open");
    $$(".acc-item.open").forEach(i => {
      if (i !== item) { i.classList.remove("open"); $(".acc-body", i).style.maxHeight = "0px"; }
    });
    item.classList.toggle("open", !isOpen);
    body.style.maxHeight = isOpen ? "0px" : body.scrollHeight + "px";
  });

  /* ---------- Lightbox ---------- */
  const lightbox = $("#lightbox");
  document.addEventListener("click", (e) => {
    const item = e.target.closest("[data-lightbox]");
    if (!item || !lightbox) return;
    const img = $(".lb-img", lightbox);
    img.src = item.dataset.lightbox || item.querySelector("img")?.src;
    lightbox.classList.add("show");
  });
  if (lightbox) {
    $(".lb-close", lightbox).addEventListener("click", () => lightbox.classList.remove("show"));
    lightbox.addEventListener("click", (e) => { if (e.target === lightbox) lightbox.classList.remove("show"); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") lightbox.classList.remove("show"); });
  }

  /* ---------- Tilt cards ---------- */
  if (window.matchMedia("(pointer:fine)").matches) {
    $$(".tilt").forEach(card => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-4px)`;
      });
      card.addEventListener("pointerleave", () => { card.style.transform = ""; });
    });
  }

  /* ---------- Dark / light toggle (admin) ---------- */
  window.toggleTheme = function () {
    document.body.classList.toggle("dark");
    localStorage.setItem("portal-theme", document.body.classList.contains("dark") ? "dark" : "light");
  };
  if (localStorage.getItem("portal-theme") === "dark") document.body.classList.add("dark");

  /* ---------- Auth helpers (demo) ---------- */
  window.fakeLogin = function (role, email) {
    const loginEmail = email || (role === "admin" ? "admin@universe.edu" : "student@universe.edu");
    const loginName = loginEmail.split("@")[0] || "Student";
    localStorage.setItem("portal-user", JSON.stringify({ name: loginName, email: loginEmail, role: role || "student", id: "STU2026" }));
    localStorage.setItem("portal-auth", "true");
  };
  window.requireAuth = function () {
    if (localStorage.getItem("portal-auth") !== "true") {
      window.location.href = "student-login.html";
    }
  };
  window.logout = function () {
    localStorage.removeItem("portal-auth");
    window.location.href = "index.html";
  };
  function showLogoutConfirm() {
    if ($("#logout-confirm")) { $("#logout-confirm").classList.add("show"); return; }
    const modal = document.createElement("div");
    modal.id = "logout-confirm";
    modal.className = "logout-confirm-overlay";
    modal.innerHTML = '<div class="logout-confirm-box"><h3>Logout</h3><p>Are you sure you want to logout?</p><div class="logout-confirm-actions"><button class="btn btn-glass" data-cancel-logout>Cancel</button><button class="btn btn-primary" data-confirm-logout>Confirm</button></div></div>';
    document.body.appendChild(modal);
  }
  const logoutBtns = $$("[data-logout]");
  logoutBtns.forEach(b => b.addEventListener("click", (e) => {
    e.preventDefault(); showLogoutConfirm();
  }));
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-cancel-logout]")) $("#logout-confirm")?.remove();
    if (e.target.closest("[data-confirm-logout]")) logout();
  });

  /* ---------- Dropdowns ---------- */
  document.addEventListener("click", (e) => {
    const dd = e.target.closest("[data-dropdown]");
    $$("[data-dropdown].dd-open").forEach(d => { if (d !== dd) d.classList.remove("dd-open"); });
    if (!dd) return;
    dd.classList.toggle("dd-open");
    if (dd.classList.contains("dd-open") && window.innerWidth <= 1024) {
      const menu = dd._dropdownMenu || dd.querySelector(".dd-menu");
      if (menu) {
        dd._dropdownMenu = menu;
        document.body.appendChild(menu);
        menu.classList.add("floating-menu");
        menu.style.position = "fixed";
        menu.style.top = "70px";
        menu.style.left = "auto";
        menu.style.right = "16px";
        menu.style.width = "300px";
        menu.style.maxWidth = "calc(100vw - 24px)";
      }
    } else if (dd._dropdownMenu && !dd.classList.contains("dd-open")) {
      dd.appendChild(dd._dropdownMenu);
      dd._dropdownMenu.classList.remove("floating-menu");
      dd._dropdownMenu.removeAttribute("style");
    }
  });

  /* ---------- Viewport-safe contact dropdowns ---------- */
  document.querySelectorAll("select.contact-select").forEach(select => {
    const wrap = document.createElement("div");
    wrap.className = "contact-select-wrap";
    select.parentNode.insertBefore(wrap, select);
    wrap.appendChild(select);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "contact-select-btn";
    button.innerHTML = '<span></span><i class="fa-solid fa-chevron-down"></i>';
    wrap.appendChild(button);
    const menu = document.createElement("div");
    menu.className = "contact-select-menu";
    Array.from(select.options).forEach(option => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "contact-select-option";
      item.textContent = option.textContent;
      item.addEventListener("click", () => {
        select.value = option.value;
        button.querySelector("span").textContent = option.textContent;
        menu.classList.remove("open");
      });
      menu.appendChild(item);
    });
    document.body.appendChild(menu);
    button.querySelector("span").textContent = select.options[select.selectedIndex]?.textContent || "Select";
    button.addEventListener("click", () => {
      const rect = button.getBoundingClientRect();
      menu.style.left = Math.max(12, rect.left + window.scrollX) + "px";
      menu.style.top = rect.bottom + window.scrollY + 6 + "px";
      menu.style.width = Math.min(rect.width, window.innerWidth - 24) + "px";
      menu.classList.toggle("open");
    });
  });

  /* ---------- Viewport-safe Settings language dropdown ---------- */
  document.querySelectorAll("select.settings-language-select").forEach(select => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "settings-language-button";
    button.setAttribute("aria-haspopup", "listbox");
    button.setAttribute("aria-expanded", "false");
    button.textContent = select.options[select.selectedIndex]?.textContent || "English";
    select.classList.add("native-hidden");
    select.parentNode.insertBefore(button, select);

    const menu = document.createElement("div");
    menu.className = "settings-language-menu";
    menu.setAttribute("role", "listbox");
    Array.from(select.options).forEach(option => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "settings-language-option";
      item.textContent = option.textContent;
      item.setAttribute("role", "option");
      item.addEventListener("click", () => {
        select.value = option.value;
        button.textContent = option.textContent;
        menu.classList.remove("open");
        button.classList.remove("open");
        button.setAttribute("aria-expanded", "false");
      });
      menu.appendChild(item);
    });
    document.body.appendChild(menu);

    const positionMenu = () => {
      const rect = button.getBoundingClientRect();
      const gap = 6;
      const padding = 12;
      const width = Math.min(rect.width, window.innerWidth - padding * 2);
      const roomBelow = Math.max(0, window.innerHeight - rect.bottom - gap - padding);
      const roomAbove = Math.max(0, rect.top - gap - padding);
      const maxHeight = Math.max(120, Math.min(220, Math.max(roomBelow, roomAbove)));
      menu.style.width = width + "px";
      menu.style.left = Math.max(padding, Math.min(rect.left, window.innerWidth - width - padding)) + "px";
      menu.style.maxHeight = maxHeight + "px";
      const menuHeight = Math.min(menu.offsetHeight, maxHeight);
      const openAbove = roomBelow < menuHeight && roomAbove > roomBelow;
      const top = openAbove ? rect.top - menuHeight - gap : rect.bottom + gap;
      menu.style.top = Math.max(padding, Math.min(top, window.innerHeight - menuHeight - padding)) + "px";
    };

    const closeMenu = () => {
      menu.classList.remove("open");
      button.classList.remove("open");
      button.setAttribute("aria-expanded", "false");
    };
    button.addEventListener("click", () => {
      const open = menu.classList.toggle("open");
      button.classList.toggle("open", open);
      button.setAttribute("aria-expanded", String(open));
      if (open) positionMenu();
    });
    document.addEventListener("click", e => {
      if (!button.contains(e.target) && !menu.contains(e.target)) closeMenu();
    });
    window.addEventListener("resize", () => { if (menu.classList.contains("open")) positionMenu(); });
    window.addEventListener("scroll", () => { if (menu.classList.contains("open")) positionMenu(); }, { passive: true });
  });

  document.addEventListener("click", (e) => {
    const social = e.target.closest(".footer-social a");
    if (social) {
      e.preventDefault();
      window.location.href = "404.html";
    }
  });

  /* ---------- Search fields: keep Enter on the current page ---------- */
  $$(".tb-search input").forEach(input => input.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    input.dispatchEvent(new Event("input", { bubbles: true }));
    if (typeof toast === "function") toast("Search results updated", "info");
  }));
  console.log("%c University Admission Portal %c ready", "background:#7c3aed;color:#fff;padding:4px 10px;border-radius:4px;font-weight:bold", "color:#7c3aed");
})();
