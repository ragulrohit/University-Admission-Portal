/* ============================================================
   Dashboard logic — sidebar, charts, exports, tables, drawer
   ============================================================ */
(function () {
  "use strict";
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));

  /* ---------- Sidebar toggle ---------- */
  const ham = $(".hamburger.sidebar-ham");
  const side = $(".sidebar");
  const back = $(".sidebar-backdrop");
  const toggleSide = (open) => {
    if (!side) return;
    const isOpen = open !== undefined ? open : !side.classList.contains("open");
    side.classList.toggle("open", isOpen);
    if (ham) ham.classList.toggle("open", isOpen);
    if (back) back.classList.toggle("show", isOpen);
  };
  if (ham) ham.addEventListener("click", () => toggleSide());
  if (back) back.addEventListener("click", () => toggleSide(false));
  $$(".side-nav a").forEach(a => a.addEventListener("click", () => toggleSide(false)));

  /* ---------- Active link ---------- */
  const path = window.location.pathname.split("/").pop() || "index.html";
  $$(".side-nav a").forEach(a => {
    if (a.getAttribute("href") === path) a.classList.add("active");
  });

  /* ---------- User display ---------- */
  const user = JSON.parse(localStorage.getItem("portal-user") || "null");
  const userNameEls = $$("[data-user-name]");
  userNameEls.forEach(el => { if (user) el.textContent = user.name; });
  const userIdEls = $$("[data-user-id]");
  userIdEls.forEach(el => { if (user) el.textContent = user.id; });
  const userEmailEls = $$("[data-user-email]");
  userEmailEls.forEach(el => { if (user) el.textContent = user.email || ""; });
  const initialsEls = $$("[data-user-initials]");
  initialsEls.forEach(el => {
    const localPart = (user?.email || "user").split("@")[0].replace(/[^a-z0-9]/gi, "");
    el.textContent = localPart.slice(0, 2).toUpperCase();
  });

  /* ---------- Theme toggle ---------- */
  $$("[data-theme-toggle]").forEach(b => b.addEventListener("click", () => toggleTheme()));

  /* ---------- Animated bar charts ---------- */
  function animateBars() {
    $$("[data-bars]").forEach(chart => {
      const bars = $$("[data-bar]", chart);
      const values = bars.map(b => parseFloat(b.dataset.bar));
      const max = Math.max(...values);
      bars.forEach(b => {
        const val = parseFloat(b.dataset.bar);
        b.style.height = (val / max * 100) + "%";
      });
    });
  }
  const chartObserver = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting) { animateBars(); chartObserver.disconnect(); }
    });
  }, { threshold: 0.2 });
  const firstChart = $("[data-bars]");
  if (firstChart) chartObserver.observe(firstChart);
  else animateBars();

  /* ---------- Animated donut ---------- */
  function animateDonuts() {
    $$("[data-donut]").forEach(d => {
      const pct = parseFloat(d.dataset.donut);
      const pctEl = $("[data-donut-pct]", d);
      const circle = $(".donut-ring", d);
      const C = 2 * Math.PI * 70;
      if (pctEl) pctEl.textContent = pct + "%";
      if (circle) {
        let cur = 0;
        const step = Math.max(1, pct / 60);
        const iv = setInterval(() => {
          cur = Math.min(cur + step, pct);
          circle.style.strokeDashoffset = C - (C * cur / 100);
          if (cur >= pct) clearInterval(iv);
        }, 16);
      }
    });
  }
  const donutObserver = new IntersectionObserver((entries) => {
    entries.forEach(en => { if (en.isIntersecting) { animateDonuts(); donutObserver.unobserve(en.target); } });
  }, { threshold: 0.3 });
  $$("[data-donut]").forEach(d => donutObserver.observe(d));

  /* ---------- Table row click preview ---------- */
  $$("[data-row-modal]").forEach(row => row.addEventListener("click", () => {
    const target = row.dataset.rowModal;
    if (target && window.openModal) openModal(target);
  }));

  /* ---------- Filter tables (search) ---------- */
  window.filterTable = function (input, tableId) {
    const q = input.value.toLowerCase();
    const rows = $$("#" + tableId + " tbody tr");
    rows.forEach(r => {
      r.style.display = r.textContent.toLowerCase().includes(q) ? "" : "none";
    });
  };

  window.filterDashboard = function (input) {
    const q = input.value.trim().toLowerCase();
    const items = $$(".content .widget, .content .panel, .content a.glass-card");
    items.forEach(item => {
      item.style.display = !q || item.textContent.toLowerCase().includes(q) ? "" : "none";
    });
  };
  /* ---------- Pagination ---------- */
  window.paginate = function (btn) {
    const wrap = btn.closest("[data-pagination]");
    $$(".page-btn", wrap).forEach(b => b.classList.toggle("active", b === btn));
    toast("Page " + btn.textContent + " loaded", "info");
  };

  /* ---------- Export helpers ---------- */
  function tableToCSV(tableId) {
    const rows = $$("#" + tableId + " tr");
    return rows.map(r => $$("th,td", r).map(c => '"' + c.textContent.trim().replace(/"/g, '""') + '"').join(",")).join("\r\n");
  }
  window.exportCSV = function (tableId, name) {
    const csv = tableToCSV(tableId);
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = (name || "export") + ".csv";
    a.click();
    URL.revokeObjectURL(a.href);
    toast("CSV exported successfully", "success");
  };
  window.exportPDF = function (name) {
    toast("Preparing PDF report — " + (name || "report"), "info");
    setTimeout(() => toast("PDF downloaded successfully", "success"), 1400);
  };

  /* ---------- Print / receipt ---------- */
  window.printArea = function (id) {
    const content = document.getElementById(id);
    if (!content) return;
    const win = window.open("", "_blank", "width=800,height=900");
    win.document.write(`<!DOCTYPE html><html><head><title>Receipt</title>
      <style>body{font-family:Segoe UI,Arial,sans-serif;padding:40px;color:#111}table{width:100%;border-collapse:collapse;margin:20px 0}td,th{padding:10px;border:1px solid #ddd;text-align:left}th{background:#f3f4ff}.header{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #7c3aed;padding-bottom:14px}.hdr-t{font-size:1.3rem;font-weight:800;color:#1d3fd8}.dashed{border-top:1px dashed #999;margin:18px 0}.total{font-size:1.1rem;font-weight:800}.footer{text-align:center;color:#777;font-size:.8rem;margin-top:24px}@media print{body{print-color-adjust:exact}}</style></head><body>`);
    win.document.write(`<div class="header"><div><div class="hdr-t">UNIVERSE UNIVERSITY</div><div style="font-size:.8rem;color:#555">Admission Portal · Official Receipt</div></div><div style="text-align:right"><div style="font-weight:700">Receipt Date: ${new Date().toLocaleDateString("en-IN")}</div><div style="font-size:.85rem;color:#555">Generated via portal</div></div></div>`);
    win.document.write(content.innerHTML);
    win.document.write('<div class="footer">This is a computer generated receipt. No signature required.</div>');
    win.document.write("</body></html>");
    win.document.close();
    setTimeout(() => win.print(), 600);
  };

  /* ---------- Confetti on success screens ---------- */
  const confettiTriggers = $$("[data-confetti]");
  confettiTriggers.forEach(t => {
    if (t.dataset.confetti === "auto" || t.classList.contains("hidden") === false) {
      // fire when visible
      const ob = new IntersectionObserver((ens) => {
        ens.forEach(en => { if (en.isIntersecting) { window.confettiBurst(); ob.disconnect(); } });
      }, { threshold: 0.4 });
      ob.observe(t);
    }
  });

  /* ---------- Tabs within dashboard ---------- */
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-dash-tab]");
    if (!t) return;
    const scope = t.closest("[data-dash-tabs]");
    if (!scope) return;
    $$("[data-dash-tab]", scope).forEach(x => x.classList.toggle("active", x === t));
    const target = t.dataset.dashTab;
    $$("[data-dash-panel]", scope).forEach(p => p.classList.toggle("hidden", p.id !== target));
  });

  /* ---------- Simple accordions inside dash ---------- */
  document.addEventListener("click", (e) => {
    const h = e.target.closest(".acc-head");
    if (!h) return;
    const item = h.closest(".acc-item");
    const body = $(".acc-body", item);
    const open = item.classList.contains("open");
    $$(".acc-item.open").forEach(i => { if (i !== item) { i.classList.remove("open"); $(".acc-body", i).style.maxHeight = "0px"; } });
    item.classList.toggle("open", !open);
    body.style.maxHeight = open ? "0px" : body.scrollHeight + "px";
  });
})();
