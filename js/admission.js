/* ============================================================
   Admission form logic — steps, autosave, validation, submit
   ============================================================ */
(function () {
  "use strict";
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const FORM_KEY = "admission-form-data";

  let currentStep = 0;
  const steps = $$(".form-section-card").filter(step => step.dataset.stepName === "personal");
  const track = $(".sp-track");
  const spSteps = $$(".sp-step");
  const progFill = track ? getComputedStyle(track, "::after") : null;

  function saveData() {
    const data = {};
    $$("[data-save]", document).forEach(el => { data[el.dataset.save] = el.value; });
    localStorage.setItem(FORM_KEY, JSON.stringify(data));
    const el = $("#autosave-ind");
    if (el) { el.classList.remove("hidden"); }
  }

  function loadData() {
    let data = {};
    try { data = JSON.parse(localStorage.getItem(FORM_KEY) || "{}"); } catch (e) {}
    $$("[data-save]", document).forEach(el => {
      if (data[el.dataset.save] !== undefined && el.value === "") {
        el.value = data[el.dataset.save];
        if (el.tagName === "INPUT" && el.type === "radio") el.checked = el.value === "on";
      }
    });
  }

  function validateStep(step) {
    // Only Personal Information is required. All other sections can be skipped.
    if (step.dataset.stepName !== "personal") return true;
    let ok = true;
    $$("[data-rule]", step).forEach(el => {
      const v = el.value.trim();
      let valid = true;
      if (el.dataset.rule === "required") valid = v !== "";
      else if (el.dataset.rule === "email") valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
      else if (el.dataset.rule === "mobile") valid = /^[6-9]\d{9}$/.test(v);
      else if (el.dataset.rule === "pincode") valid = /^\d{6}$/.test(v);
      else if (el.dataset.rule === "marks") valid = v !== "" && +v >= 0 && +v <= 100;
      else if (el.dataset.rule === "year") valid = /^(19|20)\d{2}$/.test(v);
      if (!valid) { el.classList.add("invalid"); ok = false; }
      else el.classList.remove("invalid");
    });
    const group = $(`input[name="${step.dataset.stepName}"]`);
    return ok;
  }

  function showStep(i) {
    currentStep = Math.max(0, Math.min(steps.length - 1, i));
    steps.forEach((s, idx) => {
      s.classList.toggle("hidden", idx !== currentStep);
      s.style.animation = "none";
      void s.offsetWidth;
      s.style.animation = "";
    });
    spSteps.forEach((sp, idx) => {
      sp.classList.toggle("active", idx === currentStep);
      sp.classList.toggle("done", idx < currentStep);
    });
    if (track) {
      const pct = (currentStep / (steps.length - 1)) * 100;
      track.style.setProperty("--sp-pct", pct + "%");
      const after = track.querySelector("::after");
      if (after) after.style.width = pct + "%";
      // set via inline style on a pseudo-compatible element: we can't. Use background-image on track?
      track.style.backgroundImage = `linear-gradient(90deg, #1d3fd8, #7c3aed 0 ${pct}%, #e7ebff ${pct}% 100%)`;
      const base = track.querySelector(".sp-base");
      if (base) base.style.width = pct + "%";
    }
    $("#prev-btn").classList.toggle("hidden", currentStep === 0);
    const last = currentStep === steps.length - 1;
    $("#next-btn").classList.toggle("hidden", last);
    $("#submit-btn").classList.toggle("hidden", !last);
    $("#step-count").textContent = "Step " + (currentStep + 1) + " of " + steps.length;
    $("#step-progress-bar").style.width = pct() + "%";
    $("#step-progress-bar").style.width = ((currentStep + 1) / steps.length * 100) + "%";
    steps[currentStep].scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function pct() { return (currentStep + 1) / steps.length * 100; }

  /* step nav events */
  const nextBtn = $("#next-btn"), prevBtn = $("#prev-btn");
  if (nextBtn) nextBtn.addEventListener("click", () => {
    if (!validateStep(steps[currentStep])) { toast("Please complete the highlighted fields", "error"); return; }
    saveData();
    showStep(currentStep + 1);
    toast("Section " + (currentStep) + " saved", "success");
  });
  if (prevBtn) prevBtn.addEventListener("click", () => { saveData(); showStep(currentStep - 1); });

  /* clickable progress steps */
  spSteps.forEach((sp, i) => sp.addEventListener("click", () => {
    if (i < currentStep || validateStep(steps[currentStep])) { showStep(i); }
  }));

  /* autosave on input */
  let saveTimer;
  document.addEventListener("input", (e) => {
    if (!e.target.closest("[data-save]")) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveData, 600);
  });

  /* submit */
  const submitBtn = $("#submit-btn");
  if (submitBtn) submitBtn.addEventListener("click", () => {
    if (!validateStep(steps[currentStep])) { toast("Please complete the highlighted fields", "error"); return; }
    saveData();
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting Application...';
    setTimeout(() => {
      const modal = $("#success-modal");
      if (modal) openModal("success-modal");
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Submit Application';
    }, 1600);
  });

  document.addEventListener("click", (e) => {
    const go = e.target.closest("[data-goto]");
    if (go) { showStep(+go.dataset.goto); }
  });

  /* file dropzones */
  $$(".dropzone").forEach(dz => {
    dz.addEventListener("click", () => dz.querySelector("input[type=file]")?.click());
    dz.addEventListener("dragover", (e) => { e.preventDefault(); dz.classList.add("drag"); });
    dz.addEventListener("dragleave", () => dz.classList.remove("drag"));
    dz.addEventListener("drop", (e) => {
      e.preventDefault(); dz.classList.remove("drag");
      handleFiles(dz, e.dataTransfer.files);
    });
    const inp = dz.querySelector("input[type=file]");
    if (inp) inp.addEventListener("change", () => handleFiles(dz, inp.files));
  });

  function handleFiles(dz, files) {
    const list = dz.querySelector(".file-list") || document.createElement("div");
    list.className = "file-list";
    Array.from(files).forEach((f, i) => {
      const chip = document.createElement("div");
      chip.className = "file-chip";
      chip.innerHTML = `<i class="fa-solid fa-file"></i><span><b>${f.name}</b> <span class="text-xs text-muted">${(f.size/1024).toFixed(0)} KB</span></span><span class="fc-ok"><i class="fa-solid fa-circle-check"></i></span><button type="button" class="fc-rm"><i class="fa-solid fa-trash"></i></button>`;
      chip.querySelector(".fc-rm").addEventListener("click", () => chip.remove());
      list.appendChild(chip);
    });
    if (!dz.querySelector(".file-list")) dz.parentElement.appendChild(list);
    toast(files.length + " file(s) added", "success");
  }

  function initCustomSelects() {
    $$(".form-section-card select").forEach(select => {
      if (select.parentElement.classList.contains("custom-select-wrap")) return;
      const wrap = document.createElement("div");
      wrap.className = "custom-select-wrap";
      select.parentNode.insertBefore(wrap, select);
      wrap.appendChild(select);
      select.classList.add("native-select-hidden");

      const button = document.createElement("button");
      button.type = "button";
      button.className = "custom-select-button";
      button.innerHTML = '<span></span><i class="fa-solid fa-chevron-down"></i>';
      wrap.appendChild(button);

      const menu = document.createElement("div");
      menu.className = "custom-select-menu";
      Array.from(select.options).forEach(option => {
        const item = document.createElement("button");
        item.type = "button";
        item.textContent = option.textContent;
        item.className = "custom-select-option";
        item.addEventListener("click", () => {
          select.value = option.value;
          button.querySelector("span").textContent = option.textContent;
          select.dispatchEvent(new Event("input", { bubbles: true }));
          select.dispatchEvent(new Event("change", { bubbles: true }));
          menu.classList.remove("open");
        });
        menu.appendChild(item);
      });
      document.body.appendChild(menu);
      button.querySelector("span").textContent = select.options[select.selectedIndex]?.textContent || "Select";
      button.addEventListener("click", () => {
        document.querySelectorAll(".custom-select-menu.open").forEach(m => m.classList.remove("open"));
        const rect = button.getBoundingClientRect();
        menu.style.position = "absolute";
        menu.style.left = Math.max(12, rect.left + window.scrollX) + "px";
        menu.style.width = Math.min(rect.width, window.innerWidth - 24) + "px";
        menu.style.top = (rect.bottom + window.scrollY + 6) + "px";
        menu.style.maxHeight = Math.max(120, window.innerHeight - rect.bottom - 18) + "px";
        menu.classList.add("open");
      });
    });
  }

  /* init */
  loadData();
  initCustomSelects();
  if (steps.length) showStep(0);
})();
