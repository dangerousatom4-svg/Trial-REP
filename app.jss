(() => {
  const STORAGE_KEY = "nypo_r3_sandbox_state_v1";
  const canvas = document.getElementById("bg-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;

  const bumpBtn = document.getElementById("bump-btn");
  const burstBtn = document.getElementById("burst-btn");
  const resetBtn = document.getElementById("reset-btn");
  const themeToggle = document.getElementById("theme-toggle");
  const inspectorToggle = document.getElementById("inspector-toggle");
  const inspectorPanel = document.getElementById("inspector-panel");
  const noteForm = document.getElementById("note-form");
  const customNoteInput = document.getElementById("custom-note-input");
  const particleSlider = document.getElementById("particle-slider");
  const densityReadout = document.getElementById("density-readout");
  const logFilterInput = document.getElementById("log-filter-input");
  const clearLogBtn = document.getElementById("clear-log-btn");
  const pulseCountEl = document.getElementById("pulse-count");
  const statusReadoutEl = document.getElementById("status-readout");
  const eventLogEl = document.getElementById("event-log");

  const defaultState = {
    pulses: 0,
    altAccent: false,
    density: 42,
    collapsed: false,
    logs: ["Ready: Studio interactive sandbox active."]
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
        density: Math.min(110, Math.max(12, Number(parsed.density) || 42)),
        collapsed: Boolean(parsed.collapsed),
        logs: Array.isArray(parsed.logs) && parsed.logs.length ? parsed.logs.slice(0, 25) : [...defaultState.logs]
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
    state.logs = [`[${time}] ${message}`, ...state.logs].slice(0, 25);
    saveState();
    renderUI();
  }

  function renderUI() {
    document.body.classList.toggle("alt-accent", state.altAccent);
    if (pulseCountEl) pulseCountEl.textContent = `Pulses: ${state.pulses}`;
    if (particleSlider) particleSlider.value = String(state.density);
    if (densityReadout) densityReadout.textContent = `${state.density} nodes`;
    if (inspectorPanel) inspectorPanel.classList.toggle("is-collapsed", state.collapsed);
    if (inspectorToggle) inspectorToggle.setAttribute("aria-expanded", String(!state.collapsed));

    const query = (logFilterInput?.value || "").trim().toLowerCase();
    const visibleLogs = query
      ? state.logs.filter((item) => item.toLowerCase().includes(query))
      : state.logs;

    if (eventLogEl) {
      eventLogEl.innerHTML = "";
      if (!visibleLogs.length) {
        const empty = document.createElement("li");
        empty.textContent = "No matching events for current filter.";
        eventLogEl.appendChild(empty);
        return;
      }
      visibleLogs.forEach((entry) => {
        const li = document.createElement("li");
        li.textContent = entry;
        eventLogEl.appendChild(li);
      });
    }
  }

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

  function makeParticle() {
    return {
      x: Math.random() * (width || 1200),
      y: Math.random() * (height || 800),
      vx: (Math.random() - 0.5) * 0.75,
      vy: (Math.random() - 0.5) * 0.75,
      r: 1.5 + Math.random() * 2.2
    };
  }

  function syncParticles() {
    while (particles.length < state.density) {
      particles.push(makeParticle());
    }
    if (particles.length > state.density) {
      particles.length = state.density;
    }
  }

  function tick() {
    if (canvas && ctx) {
      ctx.clearRect(0, 0, width, height);
      const rgb = state.altAccent ? "16, 185, 129" : "59, 130, 246";
      const speedBoost = 1 + shockwave * 2.4;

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
      statusReadoutEl.textContent = `Active pulse #${state.pulses} — Studio interactive controls live.`;
    }
    addLog(`Triggered pulse #${state.pulses}`);
  });

  burstBtn?.addEventListener("click", () => {
    state.pulses += 5;
    shockwave = 1.6;
    if (statusReadoutEl) {
      statusReadoutEl.textContent = `5x Burst executed — total pulses now ${state.pulses}.`;
    }
    addLog(`Fired 5x pulse burst (total: ${state.pulses})`);
  });

  noteForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = (customNoteInput?.value || "").trim();
    if (!text) return;
    addLog(`Note: ${text}`);
    customNoteInput.value = "";
  });

  document.querySelectorAll(".chip[data-preset]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const preset = chip.getAttribute("data-preset") || "";
      if (preset) addLog(preset);
    });
  });

  particleSlider?.addEventListener("input", () => {
    state.density = Math.min(110, Math.max(12, Number(particleSlider.value) || 42));
    syncParticles();
    saveState();
    renderUI();
  });

  logFilterInput?.addEventListener("input", renderUI);

  clearLogBtn?.addEventListener("click", () => {
    state.logs = ["Log cleared."];
    saveState();
    renderUI();
  });

  inspectorToggle?.addEventListener("click", () => {
    state.collapsed = !state.collapsed;
    saveState();
    renderUI();
  });

  themeToggle?.addEventListener("click", () => {
    state.altAccent = !state.altAccent;
    saveState();
    addLog(`Switched accent theme to ${state.altAccent ? "emerald" : "blue"}`);
  });

  resetBtn?.addEventListener("click", () => {
    state = { ...defaultState, logs: ["State reset to defaults."] };
    shockwave = 0;
    if (logFilterInput) logFilterInput.value = "";
    if (statusReadoutEl) {
      statusReadoutEl.textContent = "Small test change: GitHub repository push and GitHub Pages check.";
    }
    syncParticles();
    saveState();
    renderUI();
  });

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  syncParticles();
  renderUI();
  tick();
})();
