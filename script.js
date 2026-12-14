(() => {
  "use strict";

  /* =========================================================
     1. NEON PINK BLOOMING FLOWERS CANVAS ENGINE
     ========================================================= */
  const canvas = document.getElementById("bloom-canvas");
  const ctx = canvas.getContext("2d");

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const pointer = { x: 0.5, y: 0.5, targetX: 0.5, targetY: 0.5 };

  const PINK_PALETTES = [
    { outer: "#ff1e8a", mid: "#ff69b4", inner: "#ffd1eb", core: "#fff5fb", glow: "rgba(255, 30, 138, 0.75)" },
    { outer: "#e60073", mid: "#ff4da6", inner: "#ffb3dc", core: "#fff0f8", glow: "rgba(255, 77, 166, 0.75)" },
    { outer: "#ff3399", mid: "#ff85c2", inner: "#ffe0f0", core: "#ffffff", glow: "rgba(255, 51, 153, 0.7)" },
    { outer: "#c7006b", mid: "#ff2a95", inner: "#ff99ce", core: "#ffe6f3", glow: "rgba(255, 42, 149, 0.75)" },
  ];

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  class NeonFlower {
    constructor(options = {}) {
      this.reset(true, options);
    }

    reset(initial = false, options = {}) {
      this.x = options.x ?? rand(-60, width + 60);
      this.y = options.y ?? (initial ? rand(-40, height + 40) : height + rand(40, 140));
      this.baseSize = options.size ?? rand(26, 74);
      this.petals = options.petals ?? Math.floor(rand(5, 9));
      this.layers = options.layers ?? (this.baseSize > 45 ? 3 : 2);
      this.palette = PINK_PALETTES[Math.floor(Math.random() * PINK_PALETTES.length)];
      this.rotation = rand(0, Math.PI * 2);
      this.rotSpeed = rand(-0.004, 0.004);

      // Gentle upward & horizontal drifting motion
      this.vx = rand(-0.28, 0.28);
      this.vy = options.vy ?? rand(-0.48, -0.14);
      this.swayAmp = rand(0.25, 0.85);
      this.swayFreq = rand(0.006, 0.014);
      this.phase = rand(0, Math.PI * 2);

      // Bloom lifecycle: opens smoothly, breathes at full bloom, then gently fades/recycles
      this.bloomProgress = options.startOpen ? rand(0.65, 1) : 0.04;
      this.bloomTarget = 1;
      this.bloomSpeed = options.bloomSpeed ?? rand(0.008, 0.016);
      this.depth = rand(0.45, 1); // Parallax depth
      this.alpha = options.startOpen ? rand(0.55, 0.92) : 0.05;
      this.age = 0;
      this.burst = Boolean(options.burst);
    }

    update(time) {
      this.age += 1;

      if (!prefersReducedMotion) {
        this.x += this.vx + Math.sin(time * this.swayFreq + this.phase) * this.swayAmp * 0.45;
        this.y += this.vy;
        this.rotation += this.rotSpeed;
      }

      // Smoothly open petals (blooming animation)
      if (this.bloomProgress < this.bloomTarget) {
        this.bloomProgress = Math.min(1, this.bloomProgress + this.bloomSpeed);
      }

      const targetAlpha = 0.55 + this.depth * 0.38;
      if (this.alpha < targetAlpha) {
        this.alpha = Math.min(targetAlpha, this.alpha + 0.02);
      }

      // Recycle flower once it drifts above the viewport
      if (this.y < -this.baseSize * 2.4 || this.x < -this.baseSize * 3 || this.x > width + this.baseSize * 3) {
        if (this.burst) {
          return false; // Remove transient click-spawned flowers after they drift out
        }
        this.reset(false);
      }
      return true;
    }

    draw(time) {
      // Subtle breathing pulse while bloomed
      const breathe = 1 + Math.sin(time * 0.02 + this.phase) * 0.06;
      const openFactor = easeOutBack(this.bloomProgress);
      const scale = Math.max(0.05, openFactor * breathe);

      // Parallax shift toward pointer
      const px = (pointer.x - 0.5) * 32 * this.depth;
      const py = (pointer.y - 0.5) * 24 * this.depth;

      ctx.save();
      ctx.translate(this.x + px, this.y + py);
      ctx.rotate(this.rotation);
      ctx.globalAlpha = this.alpha * (0.4 + 0.6 * Math.min(1, this.bloomProgress * 1.4));

      // Neon aura behind the flower
      const haloRadius = this.baseSize * scale * 1.45;
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, haloRadius);
      halo.addColorStop(0, this.palette.glow);
      halo.addColorStop(0.55, "rgba(255, 30, 138, 0.16)");
      halo.addColorStop(1, "rgba(255, 30, 138, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      // Draw multi-layered petals from outer to inner
      for (let layer = 0; layer < this.layers; layer++) {
        const layerRatio = 1 - layer * 0.27;
        const layerOpen = Math.max(0.08, Math.min(1, openFactor * (1.15 - layer * 0.14)));
        const petalLen = this.baseSize * layerRatio * scale * (0.55 + 0.45 * layerOpen);
        const petalWidth = petalLen * (0.42 + layer * 0.05);
        const layerAngleOffset = layer * (Math.PI / this.petals);

        ctx.save();
        ctx.rotate(layerAngleOffset);

        for (let i = 0; i < this.petals; i++) {
          const angle = (i * Math.PI * 2) / this.petals;
          ctx.save();
          ctx.rotate(angle);

          const grad = ctx.createLinearGradient(0, 0, 0, -petalLen);
          if (layer === 0) {
            grad.addColorStop(0, this.palette.mid);
            grad.addColorStop(1, this.palette.outer);
          } else if (layer === 1) {
            grad.addColorStop(0, this.palette.inner);
            grad.addColorStop(1, this.palette.mid);
          } else {
            grad.addColorStop(0, this.palette.core);
            grad.addColorStop(1, this.palette.inner);
          }

          ctx.fillStyle = grad;
          ctx.strokeStyle = "rgba(255, 224, 244, 0.65)";
          ctx.lineWidth = 1.1;

          // Organic curved blossom petal
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(
            -petalWidth * 0.72,
            -petalLen * 0.34,
            -petalWidth * 0.56,
            -petalLen * 0.88,
            0,
            -petalLen
          );
          ctx.bezierCurveTo(
            petalWidth * 0.56,
            -petalLen * 0.88,
            petalWidth * 0.72,
            -petalLen * 0.34,
            0,
            0
          );
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Delicate central petal vein
          ctx.beginPath();
          ctx.moveTo(0, -petalLen * 0.12);
          ctx.lineTo(0, -petalLen * 0.72);
          ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
          ctx.lineWidth = 0.8;
          ctx.stroke();

          ctx.restore();
        }

        ctx.restore();
      }

      // Glowing flower core / stamen
      const coreRadius = Math.max(3, this.baseSize * 0.13 * scale);
      const coreGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, coreRadius * 2.1);
      coreGrad.addColorStop(0, "#ffffff");
      coreGrad.addColorStop(0.45, this.palette.core);
      coreGrad.addColorStop(1, "rgba(255, 77, 166, 0)");

      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(0, 0, coreRadius * 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Tiny stamen dots
      const stamenCount = 6;
      const stamenDist = coreRadius * 1.15;
      ctx.fillStyle = "#ffe6f5";
      for (let s = 0; s < stamenCount; s++) {
        const sa = (s * Math.PI * 2) / stamenCount;
        ctx.beginPath();
        ctx.arc(Math.cos(sa) * stamenDist, Math.sin(sa) * stamenDist, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  class DriftingPetal {
    constructor(initial = false) {
      this.reset(initial);
    }

    reset(initial = false) {
      this.x = rand(0, width);
      this.y = initial ? rand(0, height) : rand(-40, -10);
      this.size = rand(5, 12);
      this.vx = rand(-0.4, 0.65);
      this.vy = rand(0.45, 1.25);
      this.angle = rand(0, Math.PI * 2);
      this.spin = rand(-0.025, 0.025);
      this.wobble = rand(0, Math.PI * 2);
      this.alpha = rand(0.3, 0.78);
      this.isSparkle = Math.random() < 0.35;
    }

    update(time) {
      if (!prefersReducedMotion) {
        this.x += this.vx + Math.sin(time * 0.015 + this.wobble) * 0.45;
        this.y += this.vy;
        this.angle += this.spin;
      }
      if (this.y > height + 30 || this.x < -30 || this.x > width + 30) {
        this.reset(false);
      }
    }

    draw() {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
      ctx.globalAlpha = this.alpha;

      if (this.isSparkle) {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, this.size);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(0.4, "#ff77c2");
        g.addColorStop(1, "rgba(255, 30, 138, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, this.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const g = ctx.createLinearGradient(0, -this.size, 0, this.size);
        g.addColorStop(0, "#ffc2e5");
        g.addColorStop(1, "#ff2a95");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(0, 0, this.size * 0.48, this.size, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  let flowers = [];
  let petals = [];

  function initScene() {
    resizeCanvas();
    const flowerCount = Math.max(12, Math.min(26, Math.floor((width * height) / 52000)));
    const petalCount = Math.max(24, Math.min(55, Math.floor((width * height) / 24000)));

    flowers = Array.from({ length: flowerCount }, () => new NeonFlower({ startOpen: true }));
    petals = Array.from({ length: petalCount }, () => new DriftingPetal(true));
  }

  // Click anywhere outside the login card to bloom a new neon flower
  window.addEventListener("pointermove", (e) => {
    pointer.targetX = e.clientX / Math.max(1, width);
    pointer.targetY = e.clientY / Math.max(1, height);
  });

  window.addEventListener("click", (e) => {
    if (e.target.closest(".login-card")) return;
    flowers.push(
      new NeonFlower({
        x: e.clientX,
        y: e.clientY,
        size: rand(38, 76),
        bloomSpeed: 0.026,
        vy: rand(-0.38, -0.15),
        burst: true,
      })
    );
    if (flowers.length > 42) {
      const idx = flowers.findIndex((f) => f.burst);
      if (idx !== -1) flowers.splice(idx, 1);
    }
  });

  window.addEventListener("resize", () => {
    resizeCanvas();
  });

  let tick = 0;
  function animate() {
    tick += 1;
    pointer.x += (pointer.targetX - pointer.x) * 0.06;
    pointer.y += (pointer.targetY - pointer.y) * 0.06;

    ctx.clearRect(0, 0, width, height);

    // Draw drifting petals & sparkles behind main flowers
    for (let i = 0; i < petals.length; i++) {
      petals[i].update(tick);
      petals[i].draw();
    }

    // Update & draw blooming neon flowers
    flowers = flowers.filter((flower) => {
      const alive = flower.update(tick);
      if (alive) flower.draw(tick);
      return alive;
    });

    requestAnimationFrame(animate);
  }

  initScene();
  animate();

  /* =========================================================
     2. LOGIN / SIGN-UP INTERACTIVE FORM LOGIC
     ========================================================= */
  const modeTabsContainer = document.querySelector(".mode-tabs");
  const modeTabs = document.querySelectorAll(".mode-tab");
  const nameGroup = document.getElementById("name-group");
  const fullnameInput = document.getElementById("fullname");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const togglePasswordBtn = document.getElementById("toggle-password");
  const eyeOpen = togglePasswordBtn.querySelector(".eye-open");
  const eyeClosed = togglePasswordBtn.querySelector(".eye-closed");
  const subtitleEl = document.getElementById("form-subtitle");
  const submitBtn = document.getElementById("submit-btn");
  const btnText = submitBtn.querySelector(".btn-text");
  const btnSpinner = submitBtn.querySelector(".btn-spinner");
  const statusBanner = document.getElementById("status-banner");
  const authForm = document.getElementById("auth-form");
  const forgotLink = document.getElementById("forgot-link");
  const socialBtns = document.querySelectorAll(".social-btn");

  let currentMode = "signin";

  function setError(inputEl, errorId, message) {
    const errorEl = document.getElementById(errorId);
    const shell = inputEl.closest(".input-shell");
    errorEl.textContent = message;
    if (message) {
      shell.classList.add("invalid");
    } else {
      shell.classList.remove("invalid");
    }
  }

  function clearAllErrors() {
    setError(fullnameInput, "fullname-error", "");
    setError(emailInput, "email-error", "");
    setError(passwordInput, "password-error", "");
    statusBanner.classList.add("hidden");
    statusBanner.textContent = "";
  }

  function switchMode(mode) {
    currentMode = mode;
    const isSignup = mode === "signup";

    modeTabs.forEach((tab) => {
      const active = tab.dataset.mode === mode;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });

    modeTabsContainer.classList.toggle("signup-active", isSignup);
    nameGroup.classList.toggle("hidden", !isSignup);
    fullnameInput.required = isSignup;
    forgotLink.classList.toggle("hidden", isSignup);
    passwordInput.autocomplete = isSignup ? "new-password" : "current-password";

    subtitleEl.textContent = isSignup
      ? "Plant your roots in the neon garden"
      : "Welcome back, step into the glow";
    btnText.textContent = isSignup ? "Create Account" : "Log In";

    clearAllErrors();
  }

  modeTabs.forEach((tab) => {
    tab.addEventListener("click", () => switchMode(tab.dataset.mode));
  });

  togglePasswordBtn.addEventListener("click", () => {
    const showing = passwordInput.type === "text";
    passwordInput.type = showing ? "password" : "text";
    togglePasswordBtn.setAttribute("aria-pressed", String(!showing));
    togglePasswordBtn.setAttribute("aria-label", showing ? "Show password" : "Hide password");
    eyeOpen.classList.toggle("hidden", !showing);
    eyeClosed.classList.toggle("hidden", showing);
  });

  [fullnameInput, emailInput, passwordInput].forEach((input) => {
    input.addEventListener("input", () => {
      const errorId = `${input.id}-error`;
      setError(input, errorId, "");
    });
  });

  forgotLink.addEventListener("click", (e) => {
    e.preventDefault();
    statusBanner.textContent = "Password reset link flow can be connected to your backend endpoint.";
    statusBanner.classList.remove("hidden");
  });

  socialBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const provider = btn.dataset.provider;
      statusBanner.textContent = `${provider} OAuth selected — ready to connect to your auth provider.`;
      statusBanner.classList.remove("hidden");
    });
  });

  function validateForm() {
    let valid = true;

    if (currentMode === "signup") {
      if (fullnameInput.value.trim().length < 2) {
        setError(fullnameInput, "fullname-error", "Please enter your full name.");
        valid = false;
      }
    }

    const emailVal = emailInput.value.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(emailVal)) {
      setError(emailInput, "email-error", "Please enter a valid email address.");
      valid = false;
    }

    if (passwordInput.value.length < 6) {
      setError(passwordInput, "password-error", "Password must be at least 6 characters.");
      valid = false;
    }

    return valid;
  }

  authForm.addEventListener("submit", (e) => {
    e.preventDefault();
    statusBanner.classList.add("hidden");

    if (!validateForm()) return;

    submitBtn.disabled = true;
    btnSpinner.classList.remove("hidden");
    btnText.textContent = currentMode === "signup" ? "Blooming account..." : "Signing in...";

    setTimeout(() => {
      submitBtn.disabled = false;
      btnSpinner.classList.add("hidden");
      btnText.textContent = currentMode === "signup" ? "Create Account" : "Log In";

      const displayName =
        currentMode === "signup"
          ? fullnameInput.value.trim()
          : emailInput.value.trim().split("@")[0];

      statusBanner.textContent =
        currentMode === "signup"
          ? `Welcome, ${displayName}! Your account is ready.`
          : `Welcome back, ${displayName}! You are signed in.`;
      statusBanner.classList.remove("hidden");

      // Spawn a celebratory cluster of blooming flowers around the card
      const cardRect = document.querySelector(".login-card").getBoundingClientRect();
      for (let i = 0; i < 5; i++) {
        flowers.push(
          new NeonFlower({
            x: rand(cardRect.left - 50, cardRect.right + 50),
            y: rand(cardRect.top - 20, cardRect.bottom + 20),
            size: rand(35, 65),
            bloomSpeed: 0.03,
            vy: rand(-0.6, -0.25),
            burst: true,
          })
        );
      }
    }, 900);
  });
})();
