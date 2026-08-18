/* ============================================================
   Auth pages logic — validation, OTP, password meter, login
   ============================================================ */
(function () {
  "use strict";

  /* ---------- Password show / hide ---------- */
  document.addEventListener("click", (e) => {
    const eye = e.target.closest(".eye");
    if (!eye) return;
    const input = eye.closest(".float-field").querySelector("input");
    const isPw = input.type === "password";
    input.type = isPw ? "text" : "password";
    eye.classList.toggle("fa-eye", isPw);
    eye.classList.toggle("fa-eye-slash", !isPw);
  });

  /* ---------- Live validation ---------- */
  const validateRules = {
    fullname: (v) => v.trim().length >= 3 || "Enter your full name",
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || "Enter a valid email",
    studentid: (v) => /^[A-Za-z0-9]{4,12}$/.test(v) || "ID should be 4-12 letters/numbers",
    mobile: (v) => /^[6-9]\d{9}$/.test(v) || "Enter a valid 10-digit mobile",
    password: (v) => v.length >= 6 || "Minimum 6 characters",
    confirm: (v, form) => v === form.password.value || "Passwords do not match",
    dob: (v) => (v && new Date(v) < new Date() && new Date(v) > new Date("1900-01-01")) || "Enter a valid DOB",
    pincode: (v) => /^\d{6}$/.test(v) || "6-digit PIN code",
    required: (v) => (v && v.trim()) ? true : "This field is required"
  };

  const checkField = (input) => {
    if (!input || !input.name || !input.dataset.rule) return;
    const rule = validateRules[input.dataset.rule];
    if (!rule) return;
    const form = input.closest("form");
    const msgEl = input.closest(".float-field, .field")?.querySelector(".msg");
    const value = input.value;
    let ok = true, msg = "";
    if (value.trim() === "") { ok = false; msg = "This field is required"; }
    else { const r = rule(value, form); if (r !== true) { ok = false; msg = r; } }
    input.classList.toggle("invalid", !ok && input.value !== "");
    const roleButton = input.matches(".auth-role-select") ? input.parentElement.querySelector(".auth-role-button") : null;
    if (roleButton) roleButton.classList.toggle("invalid", !ok);
    input.classList.toggle("valid", ok && input.value !== "");
    if (msgEl) {
      msgEl.className = "msg " + (ok ? "ok" : "err");
      msgEl.innerHTML = ok ? '<i class="fa-solid fa-circle-check"></i> Looks good' : '<i class="fa-solid fa-circle-exclamation"></i> ' + msg;
    }
    return ok;
  };

  document.addEventListener("input", (e) => {
    const t = e.target;
    if (!t.closest("[data-login-form]") && t.matches("input[data-rule], select[data-rule], textarea[data-rule]")) checkField(t);
    if (t.dataset.rule === "password") renderStrength(t.value);
    if (t.dataset.rule === "password" && document.querySelector('[data-rule="confirm"]')) checkField(document.querySelector('[data-rule="confirm"]'));
  });
  document.addEventListener("blur", (e) => {
    if (!e.target.closest("[data-login-form]") && e.target.matches("input[data-rule], select[data-rule]")) checkField(e.target);
  }, true);

  /* ---------- Password strength meter ---------- */
  function renderStrength(pw) {
    const bar = document.querySelector("[data-pw-meter]");
    if (!bar) return;
    const bars = bar.querySelectorAll("span");
    const text = bar.parentElement.querySelector(".pw-strength-text");
    let score = 0;
    if (pw.length >= 6) score++;
    if (pw.length >= 10) score++;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
    if (/\d/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    const levels = [
      { n: 0, label: "", color: "" },
      { n: 1, label: "Weak", color: "#f43f5e" },
      { n: 2, label: "Fair", color: "#fb923c" },
      { n: 3, label: "Good", color: "#22d3ee" },
      { n: 4, label: "Strong", color: "#10b981" },
      { n: 5, label: "Very Strong", color: "#059669" }
    ];
    const lvl = levels[score];
    bars.forEach((b, i) => {
      b.style.background = i < score ? lvl.color : "#e2e8f0";
      b.style.boxShadow = i < score ? `0 0 12px ${lvl.color}` : "none";
    });
    if (text) { text.textContent = pw ? "Strength: " + lvl.label : ""; text.style.color = lvl.color || ""; }
  }

  /* ---------- OTP input behavior ---------- */
  function initOtp(container) {
    const boxes = container.querySelectorAll("input");
    boxes.forEach((box, i) => {
      box.addEventListener("input", () => {
        box.value = box.value.replace(/\D/g, "").slice(0, 1);
        box.classList.toggle("filled", box.value !== "");
        if (box.value && i < boxes.length - 1) boxes[i + 1].focus();
      });
      box.addEventListener("keydown", (e) => {
        if (e.key === "Backspace" && !box.value && i > 0) boxes[i - 1].focus();
      });
      box.addEventListener("paste", (e) => {
        e.preventDefault();
        const txt = (e.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, boxes.length);
        txt.split("").forEach((c, j) => { boxes[j].value = c; boxes[j].classList.add("filled"); });
        boxes[Math.min(txt.length, boxes.length - 1)].focus();
      });
    });
    const btn = container.querySelector("[data-otp-verify]");
    if (btn) btn.addEventListener("click", () => {
      const code = Array.from(boxes).map(b => b.value).join("");
      if (code.length !== boxes.length) return toast("Please enter the complete OTP", "warn");
      simulateOtp(code);
    });
  }
  function simulateOtp(code) {
    const overlay = document.querySelector(".otp-screen");
    const success = document.querySelector(".otp-success");
    if (!success) return;
    toast("Verifying OTP " + code + " ...", "info");
    setTimeout(() => {
      if (overlay) overlay.classList.add("hidden");
      if (success) success.classList.remove("hidden");
      confettiBurst();
      const finish = document.querySelector("[data-register-finish]");
      if (finish) finish.addEventListener("click", () => {
        fakeLogin("student");
        toast("Registration successful! Welcome aboard 🎓", "success");
        setTimeout(() => window.location.href = "student-dashboard.html", 900);
      });
    }, 1400);
  }

  document.addEventListener("DOMContentLoaded", () => {
    const otp = document.querySelector(".otp-screen");
    if (otp) initOtp(otp);
  });

  /* ---------- Viewport-safe role dropdown ---------- */
  document.querySelectorAll(".auth-role-select").forEach(select => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "auth-role-button";
    button.setAttribute("aria-haspopup", "listbox");
    button.setAttribute("aria-expanded", "false");
    button.textContent = select.options[select.selectedIndex]?.textContent || "Select Role";
    select.classList.add("native-hidden");
    select.parentElement.insertBefore(button, select);
    const menu = document.createElement("div");
    menu.className = "auth-role-menu";
    menu.setAttribute("role", "listbox");
    Array.from(select.options).filter(option => !option.disabled).forEach(option => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "auth-role-option";
      item.textContent = option.textContent;
      item.setAttribute("role", "option");
      item.addEventListener("click", () => {
        select.value = option.value;
        button.textContent = option.textContent;
        button.classList.add("selected");
        select.dispatchEvent(new Event("change", { bubbles: true }));
        checkField(select);
        closeMenu();
      });
      menu.appendChild(item);
    });
    document.body.appendChild(menu);
    const positionMenu = () => {
      const rect = button.getBoundingClientRect();
      const gap = 6;
      const viewportPadding = 12;
      const width = Math.min(rect.width, window.innerWidth - (viewportPadding * 2));
      const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));
      const roomBelow = Math.max(0, window.innerHeight - rect.bottom - gap - viewportPadding);
      const roomAbove = Math.max(0, rect.top - gap - viewportPadding);
      const availableHeight = Math.max(120, Math.min(240, Math.max(roomBelow, roomAbove)));
      menu.style.width = width + "px";
      menu.style.left = left + "px";
      menu.style.maxHeight = availableHeight + "px";

      // The menu is already visible when this runs, so use its real height.
      // This prevents a short menu from being positioned as if it were 240px tall.
      const menuHeight = Math.min(menu.offsetHeight, availableHeight);
      const openAbove = roomBelow < menuHeight && roomAbove > roomBelow;
      const top = openAbove
        ? Math.max(viewportPadding, rect.top - menuHeight - gap)
        : Math.min(window.innerHeight - menuHeight - viewportPadding, rect.bottom + gap);
      menu.style.top = Math.max(viewportPadding, top) + "px";
    };
    const closeMenu = () => {
      menu.classList.remove("open");
      button.classList.remove("open");
      button.setAttribute("aria-expanded", "false");
    };
    button.addEventListener("click", () => {
      const isOpen = menu.classList.toggle("open");
      button.classList.toggle("open", isOpen);
      button.setAttribute("aria-expanded", String(isOpen));
      if (isOpen) positionMenu();
    });
    document.addEventListener("click", e => {
      if (!button.contains(e.target) && !menu.contains(e.target)) closeMenu();
    });
    window.addEventListener("resize", () => { if (menu.classList.contains("open")) positionMenu(); });
    window.addEventListener("scroll", () => { if (menu.classList.contains("open")) positionMenu(); }, { passive: true });
  });
  window.checkRequiredField = (input) => {
    const value = String(input?.value || "");
    const form = input?.closest("form");
    const isEmpty = value.trim() === "";
    const isMismatch = input?.dataset.rule === "confirm"
      && !isEmpty
      && value !== String(form?.querySelector('[name="password"]')?.value || "");
    const ok = !isEmpty && !isMismatch;
    input?.classList.toggle("invalid", !ok);
    const msgEl = input?.closest(".float-field, .field")?.querySelector(".msg");
    if (msgEl) {
      msgEl.className = "msg " + (ok ? "" : "err");
      msgEl.innerHTML = ok ? "" : `<i class="fa-solid fa-circle-exclamation"></i> ${isMismatch ? "Passwords do not match" : "This field is required"}`;
    }
    const roleButton = input?.matches(".auth-role-select") ? input.parentElement.querySelector(".auth-role-button") : null;
    if (roleButton) roleButton.classList.toggle("invalid", !ok);
    return ok;
  };
  /* ---------- Login submit ---------- */
  const loginForms = document.querySelectorAll("[data-login-form]");
  loginForms.forEach(f => f.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = f.querySelector('[name="email"]');
    const pw = f.querySelector('[name="password"]');
    const roleField = f.querySelector('[name="role"]');
    const role = roleField?.value || f.dataset.loginForm;
    const fields = Array.from(f.querySelectorAll("[data-rule]"));
    const allOk = fields.every(field => checkRequiredField(field));
    if (!allOk) { toast("Please complete all required fields", "error"); return; }
    const remember = f.querySelector('[name="remember"]')?.checked;
    const btn = f.querySelector("button[type=submit]");
    btn.disabled = true;
    const orig = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Verifying...';
    setTimeout(() => {
      if (role === "admin") {
        fakeLogin("admin", email.value);
        btn.innerHTML = '<i class="fa-solid fa-check"></i> Success';
        toast("Welcome back, Administrator!", "success");
        setTimeout(() => window.location.href = "admin-dashboard.html", 700);
      } else {
        fakeLogin("student", email.value);
        btn.innerHTML = '<i class="fa-solid fa-check"></i> Success';
        toast("Login successful! Redirecting...", "success");
        setTimeout(() => window.location.href = "student-dashboard.html", 700);
      }
    }, 1200);
  }));

  /* ---------- Register submit ---------- */
  const regForm = document.querySelector("[data-register-form]");
  if (regForm) regForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const inputs = regForm.querySelectorAll("input[data-rule], select[data-rule]");
    let allOk = true;
    inputs.forEach(i => { if (!checkField(i)) allOk = false; });
    if (!allOk) { toast("Please complete all fields correctly", "error"); return; }
    const btn = regForm.querySelector("button[type=submit]");
    btn.disabled = true;
    const orig = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-envelope"></i> Sending OTP...';
    const step = document.querySelector("[data-step-otp]");
    setTimeout(() => {
      if (step) {
        step.classList.add("hidden");
        const otpScreen = document.querySelector(".otp-screen");
        if (otpScreen) { otpScreen.classList.remove("hidden"); initOtp(otpScreen); otpScreen.scrollIntoView({ behavior: "smooth" }); }
      }
      btn.disabled = false; btn.innerHTML = orig;
    }, 1100);
  });

  /* ---------- Resend OTP ---------- */
  document.addEventListener("click", (e) => {
    const resend = e.target.closest("[data-otp-resend]");
    if (!resend) return;
    const timer = document.querySelector("[data-otp-timer]");
    let t = 30;
    resend.disabled = true;
    const iv = setInterval(() => {
      if (timer) timer.textContent = "Resend OTP in " + t + "s";
      if (t-- <= 0) { clearInterval(iv); resend.disabled = false; if (timer) timer.textContent = ""; toast("New OTP sent to your email!", "success"); }
    }, 1000);
  });

  /* ---------- Upload photo preview ---------- */
  document.addEventListener("change", (e) => {
    const file = e.target.closest("[data-upload-preview]");
    if (!file || !file.files || !file.files[0]) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const target = document.querySelector(file.dataset.uploadPreview);
      if (target) {
        target.src = ev.target.result;
        target.parentElement.classList.add("has-image");
      }
      toast("File uploaded successfully", "success");
    };
    reader.readAsDataURL(file.files[0]);
  });
})();
