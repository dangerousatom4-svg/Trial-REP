(() => {
  const STORAGE_KEY = "nypo_r3_sandbox_state_v1";
  const canvas = document.getElementById("bg-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;

  const bumpBtn = document.getElementById("bump-btn");
  const resetBtn = document.getElementById("reset-btn");
  const themeToggle = document.getElementById("theme-toggle");
  const pulseCountEl = document.getElementById("pulse-count");
  const statusReadoutEl = document.getElementById("status-readout");
  const eventLogEl = document.getElementById("event-log");

  const defaultState = {
    pulses: 0,
    altAccent: false,
    logs: ["Ready: vanilla HTML/CSS/JS background active."]
  };

  let state = loadState();
  let shockwave = 0;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaultState, logs: [...defaultState.logs] };
      const parsed = JSON.parse(raw);
      return {
        pulses: Number(parsed.pulses) || 0,
        altAccent: Boolean(parsed.altAccent),
        logs: Array.isArray(parsed.logs) && parsed.logs.length ? parsed.logs.slice(0, 20) : [...defaultState.logs]
      };
    } catch {
      return { ...defaultState, logs: [...defaultState.logs] };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota/restriction errors
    }
  }

  function addLog(message) {
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    state.logs = [`[${time}] ${message}`, ...state.logs].slice(0, 20);
    saveState();
    renderUI();
  }

  function renderUI() {
    document.body.classList.toggle("alt-accent", state.altAccent);
    if (pulseCountEl) pulseCountEl.textContent = `Pulses: ${state.pulses}`;
    if (eventLogEl) {
      eventLogEl.innerHTML = "";
      state.logs.forEach((entry) => {
        const li = document.createElement("li");
        li.textContent = entry;
        eventLogEl.appendChild(li);
      });
    }
  }

  // Canvas background particles
  let width = 0;
  let height = 0;
  let dpr = 1;
  const particles = [];

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initParticles() {
    particles.length = 0;
    const count = 42;
    for (let i = 0; i < count; i += 1) {
      particles.push({
        x: Math.random() * (width || 1200),
        y: Math.random() * (height || 800),
        vx: (Math.random() - 0.5) * 0.7,
        vy: (Math.random() - 0.5) * 0.7,
        r: 1.5 + Math.random() * 2.2
      });
    }
  }

  function tick() {
    if (canvas && ctx) {
      ctx.clearRect(0, 0, width, height);
      const rgb = state.altAccent ? "16, 185, 129" : "59, 130, 246";
      const speedBoost = 1 + shockwave * 2.2;

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.x += p.vx * speedBoost;
        p.y += p.vy * speedBoost;

        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, 0.55)`;
        ctx.fill();
      }

      if (shockwave > 0.01) {
        shockwave *= 0.93;
      } else {
        shockwave = 0;
      }
    }
    requestAnimationFrame(tick);
  }

  bumpBtn?.addEventListener("click", () => {
    state.pulses += 1;
    shockwave = 1;
    if (statusReadoutEl) {
      statusReadoutEl.textContent = `Active pulse #${state.pulses} — styled with vanilla CSS & animated canvas.`;
    }
    addLog(`Triggered pulse #${state.pulses}`);
  });

  themeToggle?.addEventListener("click", () => {
    state.altAccent = !state.altAccent;
    saveState();
    addLog(`Switched accent theme to ${state.altAccent ? "emerald" : "blue"}`);
  });

  resetBtn?.addEventListener("click", () => {
    state = { ...defaultState, logs: ["State reset to defaults."] };
    shockwave = 0;
    if (statusReadoutEl) {
      statusReadoutEl.textContent = "Small test change: GitHub repository push and GitHub Pages check.";
    }
    saveState();
    renderUI();
  });

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  initParticles();
  renderUI();
  tick();
})();
