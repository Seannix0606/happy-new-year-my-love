(() => {
  "use strict";

  const CFG = window.NEWYEAR || {};
  const MEM = CFG.memories || [];
  const N = MEM.length;
  const YEAR = CFG.year || 2026;
  const HER = CFG.herName || "love";
  const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const $ = (id) => document.getElementById(id);
  const TOUCH = window.matchMedia && matchMedia("(pointer: coarse)").matches;

  // ---------- personal text ----------
  document.querySelectorAll(".js-her-name").forEach((el) => (el.textContent = CFG.herName || "My Love"));
  document.querySelectorAll(".js-from-name").forEach((el) => (el.textContent = CFG.fromName || "Me"));
  document.querySelectorAll(".js-year").forEach((el) => (el.textContent = YEAR));
  document.querySelectorAll(".js-next-year").forEach((el) => (el.textContent = YEAR + 1));
  document.querySelectorAll(".js-count").forEach((el) => (el.textContent = N));
  document.querySelectorAll(".js-controls").forEach((el) => {
    el.textContent = TOUCH
      ? "Hold your finger anywhere on the screen and the ball rolls towards it."
      : "Move your cursor and the ball rolls towards it. Arrow keys or WASD work too.";
  });
  $("score-n").textContent = N;
  String(CFG.finaleNote || "").split("\n").forEach((line) => {
    const p = document.createElement("p");
    p.textContent = line;
    $("finale-note").appendChild(p);
  });
  MEM.forEach((m) => { const im = new Image(); im.src = m.photo; });

  // ---------- sound (synthesised, no files) ----------
  let actx = null, muted = false;
  function audio() {
    if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) actx = new AC(); }
    if (actx && actx.state === "suspended") actx.resume();
    return actx;
  }
  function tone(freq, dur, type, vol, slideTo, delay) {
    const a = audio(); if (!a || muted) return;
    const t = a.currentTime + (delay || 0);
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, freq, delay) {
    const a = audio(); if (!a || muted) return;
    const t = a.currentTime + (delay || 0);
    const len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const s = a.createBufferSource(); s.buffer = buf;
    const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = freq || 1200;
    const g = a.createGain(); g.gain.value = vol || 0.3;
    s.connect(f).connect(g).connect(a.destination);
    s.start(t);
  }
  const sfx = {
    pock(v) { tone(820, 0.09, "triangle", 0.35 * (v || 1), 360); noise(0.04, 0.25 * (v || 1), 3000); },
    thud(v) { tone(180, 0.12, "sine", 0.25 * v, 90); },
    chime(i) {
      const base = [523, 587, 659, 698, 784, 880, 988][i % 7];
      tone(base, 0.5, "sine", 0.16, null, 0.08);
      tone(base * 1.5, 0.6, "sine", 0.1, null, 0.16);
      tone(base * 2, 0.7, "sine", 0.06, null, 0.24);
    },
    serve() { tone(400, 0.12, "triangle", 0.3, 900); tone(900, 0.25, "sine", 0.12, 1400, 0.1); },
    fanfare() { [523, 659, 784, 1047].forEach((f, k) => tone(f, 0.5, "triangle", 0.15, null, k * 0.12)); },
    boom() { noise(0.9, 0.35, 500); tone(110, 0.5, "sine", 0.2, 40); },
    crackle() { for (let i = 0; i < 6; i++) noise(0.05, 0.08, 6000, 0.25 + Math.random() * 0.4); },
  };
  $("mute").addEventListener("click", () => {
    muted = !muted;
    $("mute").textContent = muted ? "🔇" : "🔊";
    $("mute").setAttribute("aria-label", muted ? "Unmute sound" : "Mute sound");
  });

  // ---------- the world ----------
  const WORLD = 2800;
  const HOME = { x: WORLD / 2, y: WORLD / 2 };
  const R = 28;          // ball radius
  const PAD_R = 46;      // paddle hit radius

  // paddles spiral outwards from home, so following the arrow is a little journey
  const paddles = MEM.map((m, i) => {
    const a = -Math.PI / 2 + i * 0.95;
    const r = 320 + i * 76;
    return { i, x: HOME.x + Math.cos(a) * r, y: HOME.y + Math.sin(a) * r, hit: false, t: 0, bump: -1e9 };
  });

  // pickleball courts on a grid
  const CELL = 700, CW = 300, CH = 540;
  const courts = [];
  for (let gy = 0; gy < 4; gy++) for (let gx = 0; gx < 4; gx++) {
    courts.push({ x: gx * CELL + (CELL - CW) / 2, y: gy * CELL + (CELL - CH) / 2, label: "" });
  }
  courts.forEach((c, k) => (c.label = k < 12 ? MONTHS[k] : "♥"));
  const onCourt = (x, y, pad) => courts.some((c) => x > c.x - pad && x < c.x + CW + pad && y > c.y - pad && y < c.y + CH + pad);

  let seed = 20261231;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const trees = [];
  for (let k = 0; k < 400 && trees.length < 70; k++) {
    const x = 60 + rnd() * (WORLD - 120), y = 60 + rnd() * (WORLD - 120);
    if (Math.hypot(x - HOME.x, y - HOME.y) < 260) continue;
    if (onCourt(x, y, 50)) continue;
    if (paddles.some((p) => Math.hypot(p.x - x, p.y - y) < 150)) continue;
    if (trees.some((t) => Math.hypot(t.x - x, t.y - y) < 90)) continue;
    trees.push({ x, y, r: 24 + rnd() * 18, hue: 120 + rnd() * 30 });
  }
  const flowers = [];
  for (let k = 0; k < 900 && flowers.length < 260; k++) {
    const x = rnd() * WORLD, y = rnd() * WORLD;
    if (onCourt(x, y, 10)) continue;
    flowers.push({ x, y, c: ["#ff9ec0", "#fff", "#ffd36b", "#c9a6ff"][Math.floor(rnd() * 4)] });
  }
  const stars = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + 0.3, p: Math.random() * 6 }));

  // ---------- canvas ----------
  const cv = $("game");
  const ctx = cv.getContext("2d");
  let W, H;
  function layout() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  addEventListener("resize", layout);
  layout();

  // ---------- drawing helpers ----------
  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function heart(x, y, s, color) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s / 16, s / 16);
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.bezierCurveTo(-14, -4, -8, -16, 0, -8);
    ctx.bezierCurveTo(8, -16, 14, -4, 0, 5);
    ctx.fillStyle = color; ctx.fill(); ctx.restore();
  }
  const HOLES = [[0, 0], [0.55, 0.1], [-0.5, 0.25], [0.15, -0.6], [-0.3, -0.45], [0.3, 0.6], [-0.15, 0.7], [0.7, -0.4], [-0.75, -0.1], [-0.6, 0.6], [0.75, 0.45]];

  // the pickleball (her!)
  function drawBall(g, x, y, r, angle, opts) {
    opts = opts || {};
    const sq = opts.squash || 0;
    g.save();
    g.translate(x, y);
    g.scale(1 + sq * 0.25, 1 - sq * 0.25);
    const grad = g.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    grad.addColorStop(0, "#f6ff8a"); grad.addColorStop(0.6, "#d8ea2a"); grad.addColorStop(1, "#a6b812");
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = grad; g.fill();
    g.save();
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.clip();
    g.rotate(angle);
    g.fillStyle = "rgba(110, 124, 10, .45)";
    for (const [hx, hy] of HOLES) { g.beginPath(); g.arc(hx * r, hy * r, r * 0.11, 0, Math.PI * 2); g.fill(); }
    g.restore();
    const happy = opts.happy;
    g.fillStyle = "#2b2210"; g.strokeStyle = "#2b2210"; g.lineCap = "round";
    const ex = r * 0.3, ey = -r * 0.08, lx = opts.lookX || 0, ly = opts.lookY || 0;
    if (happy) {
      g.lineWidth = r * 0.09;
      for (const s of [-1, 1]) { g.beginPath(); g.arc(s * ex, ey + r * 0.05, r * 0.11, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    } else {
      for (const s of [-1, 1]) {
        const px = s * ex + lx * r * 0.08, py = ey + ly * r * 0.06;
        g.beginPath(); g.ellipse(px, py, r * 0.085, r * 0.12, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#fff"; g.beginPath(); g.arc(px + r * 0.03, py - r * 0.04, r * 0.03, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#2b2210";
      }
    }
    g.fillStyle = "rgba(255, 105, 140, .55)";
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * r * 0.5, r * 0.18, r * 0.14, r * 0.08, 0, 0, Math.PI * 2); g.fill(); }
    g.lineWidth = r * 0.08;
    g.beginPath();
    if (happy) { g.arc(0, r * 0.18, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI); g.fillStyle = "#7a1f3d"; g.fill(); }
    else { g.arc(0, r * 0.14, r * 0.16, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
    // tiny bow
    g.fillStyle = "#ff4f8b";
    g.save(); g.translate(r * 0.45, -r * 0.82); g.rotate(0.35);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(-r * 0.28, -r * 0.16); g.lineTo(-r * 0.28, r * 0.16); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(0, 0); g.lineTo(r * 0.28, -r * 0.16); g.lineTo(r * 0.28, r * 0.16); g.closePath(); g.fill();
    g.beginPath(); g.arc(0, 0, r * 0.08, 0, Math.PI * 2); g.fillStyle = "#e0245e"; g.fill();
    g.restore();
    g.restore();
  }

  function drawPaddle(p, now, isNext) {
    const m = MEM[p.i];
    const since = now - (p.hit ? Math.max(p.t, p.bump) : p.bump);
    const wob = since < 900 ? Math.sin(since / 60) * Math.exp(-since / 250) * 0.35 : Math.sin(now / 600 + p.i) * 0.05;
    const pop = p.hit && now - p.t < 300 ? 1 + Math.sin(((now - p.t) / 300) * Math.PI) * 0.25 : 1;
    const bob = isNext ? Math.sin(now / 250) * 4 : 0;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    // ground shadow
    ctx.fillStyle = "rgba(0,0,0,.2)";
    ctx.beginPath(); ctx.ellipse(0, 62 - bob, 40, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(wob);
    ctx.scale(pop, pop);
    ctx.translate(0, -10);
    ctx.fillStyle = "#3b2a2f"; roundRect(ctx, -9, 44, 18, 40, 6); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.18)";
    for (let k = 0; k < 3; k++) ctx.fillRect(-9, 52 + k * 10, 18, 3);
    const fg = ctx.createLinearGradient(0, -50, 0, 50);
    if (p.hit) { fg.addColorStop(0, "#ffe08a"); fg.addColorStop(1, "#f2a516"); }
    else { fg.addColorStop(0, "#ff7aa8"); fg.addColorStop(1, "#e0245e"); }
    roundRect(ctx, -40, -48, 80, 94, 28); ctx.fillStyle = fg; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = "#fff"; ctx.stroke();
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    if (p.hit) heart(0, 0, 32, "#fff");
    else {
      ctx.font = "32px 'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif";
      ctx.fillText(m.emoji || "💌", 0, -6);
      ctx.font = "800 12px system-ui, sans-serif"; ctx.fillStyle = "rgba(255,255,255,.95)";
      ctx.fillText("#" + (p.i + 1), 0, 28);
    }
    ctx.restore();
  }

  function drawCourt(c) {
    ctx.fillStyle = "#2f6fd6"; ctx.fillRect(c.x - 20, c.y - 20, CW + 40, CH + 40);
    ctx.fillStyle = "#3a7be0"; ctx.fillRect(c.x, c.y, CW, CH);
    const k = CH * 0.13, my = c.y + CH / 2;
    ctx.fillStyle = "rgba(95,160,58,.45)"; ctx.fillRect(c.x, my - k, CW, k * 2);   // the kitchen
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 4;
    ctx.strokeRect(c.x, c.y, CW, CH);
    ctx.beginPath();
    ctx.moveTo(c.x, my - k); ctx.lineTo(c.x + CW, my - k);
    ctx.moveTo(c.x, my + k); ctx.lineTo(c.x + CW, my + k);
    ctx.moveTo(c.x + CW / 2, c.y); ctx.lineTo(c.x + CW / 2, my - k);
    ctx.moveTo(c.x + CW / 2, my + k); ctx.lineTo(c.x + CW / 2, c.y + CH);
    ctx.stroke();
    ctx.fillStyle = "rgba(20,20,30,.55)"; ctx.fillRect(c.x - 14, my - 4, CW + 28, 8);
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1;
    for (let x = c.x - 14; x < c.x + CW + 14; x += 8) { ctx.beginPath(); ctx.moveTo(x, my - 4); ctx.lineTo(x + 4, my + 4); ctx.stroke(); }
    ctx.fillStyle = "#fff"; ctx.fillRect(c.x - 14, my - 5, CW + 28, 2);
    ctx.fillStyle = "#ddd"; ctx.fillRect(c.x - 20, my - 9, 6, 18); ctx.fillRect(c.x + CW + 14, my - 9, 6, 18);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = "900 62px system-ui, sans-serif"; ctx.fillStyle = "rgba(255,255,255,.16)";
    ctx.fillText(c.label, c.x + CW / 2, c.y + CH * 0.25);
    ctx.fillText(c.label, c.x + CW / 2, c.y + CH * 0.75);
  }

  function drawHome(now) {
    ctx.save(); ctx.translate(HOME.x, HOME.y);
    if (!allDone()) {
      ctx.fillStyle = "rgba(255,255,255,.18)";
      ctx.beginPath(); ctx.arc(0, 0, 95, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.arc(0, 0, 95, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.font = "900 20px system-ui, sans-serif"; ctx.fillText("START · " + YEAR, 0, 70);
    } else {
      const pulse = 1 + Math.sin(now / 300) * 0.06;
      const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 170);
      glow.addColorStop(0, "rgba(255,214,110,.7)"); glow.addColorStop(1, "rgba(255,214,110,0)");
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 170, 0, Math.PI * 2); ctx.fill();
      ctx.scale(pulse, pulse);
      ctx.lineWidth = 14; ctx.strokeStyle = "#ffc94a"; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(0, 10, 80, Math.PI, 0); ctx.moveTo(-80, 10); ctx.lineTo(-80, 70); ctx.moveTo(80, 10); ctx.lineTo(80, 70); ctx.stroke();
      ctx.lineWidth = 4; ctx.strokeStyle = "#fff";
      ctx.beginPath(); ctx.arc(0, 10, 80, Math.PI, 0); ctx.stroke();
      for (let k = 0; k < 9; k++) {
        const a = Math.PI + (k / 8) * Math.PI;
        ctx.fillStyle = `hsl(${(now / 10 + k * 40) % 360}, 100%, 70%)`;
        ctx.beginPath(); ctx.arc(Math.cos(a) * 80, 10 + Math.sin(a) * 80, 6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = "900 46px system-ui, sans-serif"; ctx.fillStyle = "#fff";
      ctx.shadowColor = "#ffc94a"; ctx.shadowBlur = 20;
      ctx.fillText(String(YEAR + 1), 0, 20);
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }

  // ---------- particles ----------
  const parts = [], fw = [], rockets = [];
  function burstHearts(x, y) {
    const cols = ["#ff4f8b", "#ffc94a", "#ffffff", "#d8ea2a", "#ff9ec0"];
    for (let k = 0; k < 30; k++) {
      const a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 5;
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, life: 1, c: cols[k % cols.length], s: 8 + Math.random() * 10, h: k % 3 === 0 });
    }
  }
  function firework(x, y) {
    const hue = Math.floor(Math.random() * 360);
    for (let k = 0; k < 70; k++) {
      const a = (k / 70) * Math.PI * 2, sp = 2 + Math.random() * 4.5;
      fw.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, c: `hsl(${hue + Math.random() * 40}, 100%, ${60 + Math.random() * 20}%)` });
    }
    sfx.boom(); sfx.crackle();
  }
  function launch() {
    rockets.push({ x: W * (0.15 + Math.random() * 0.7), y: H + 10, vy: -(H / 55) - Math.random() * 4, ty: H * (0.12 + Math.random() * 0.35) });
  }

  // ---------- state ----------
  const ball = { x: HOME.x, y: HOME.y + 10, vx: 0, vy: 0, angle: 0 };
  let camX = ball.x - W / 2, camY = ball.y - H / 2;
  let started = false, paused = false, finaleOn = false, hits = 0, moved = 0;
  let happyUntil = 0, squashT = -1e9, lastFw = 0, lastWallSound = 0, lastNear = 0;
  const allDone = () => hits >= N;
  const nextTarget = () => paddles.find((p) => !p.hit) || HOME;

  // ---------- input ----------
  const keys = {};
  const KEYMAP = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r" };
  addEventListener("keydown", (e) => {
    if (!started) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("serve").click(); } return; }
    if (paused && (e.key === "Enter" || e.key === " " || e.key === "Escape")) { e.preventDefault(); closeCard(); return; }
    if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; e.preventDefault(); audio(); }
  });
  addEventListener("keyup", (e) => { if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false; });
  addEventListener("blur", () => { for (const k in keys) keys[k] = false; pointer.active = false; });

  const pointer = { x: 0, y: 0, active: false, mouse: true };
  cv.addEventListener("pointermove", (e) => {
    pointer.x = e.clientX; pointer.y = e.clientY;
    pointer.mouse = e.pointerType === "mouse";
    if (pointer.mouse) pointer.active = true;
  });
  cv.addEventListener("pointerdown", (e) => {
    pointer.x = e.clientX; pointer.y = e.clientY;
    pointer.mouse = e.pointerType === "mouse";
    pointer.active = true; audio();
    if (!pointer.mouse) cv.setPointerCapture(e.pointerId);
  });
  const release = (e) => { if (e.pointerType !== "mouse") pointer.active = false; };
  cv.addEventListener("pointerup", release);
  cv.addEventListener("pointercancel", release);
  cv.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") pointer.active = false; });

  // ---------- memory card ----------
  const card = $("card"), cardImg = $("card-img");
  function openCard(i) {
    const m = MEM[i];
    paused = true;
    ball.vx = ball.vy = 0;
    pointer.active = pointer.mouse ? pointer.active : false;
    cardImg.src = m.photo;
    cardImg.alt = m.title || "Memory " + (i + 1);
    $("card-kicker").textContent = "Memory " + (i + 1) + " of " + N;
    $("card-title").textContent = m.title || "";
    $("card-msg").textContent = m.message || "";
    $("card-close").textContent = hits >= N ? "Take me to " + (YEAR + 1) + " 🎆" : "Keep rolling 🥎";
    card.classList.toggle("flip-right", i % 2 === 1);
    card.classList.add("show");
    document.body.classList.add("reading");
    setTimeout(() => $("card-close").focus({ preventScroll: true }), 300);
  }
  function closeCard() {
    if (!paused) return;
    paused = false;
    card.classList.remove("show");
    document.body.classList.remove("reading");
    for (const k in keys) keys[k] = false;
    if (allDone()) toast("All " + N + " memories found! 💛 Follow the arrow home to " + (YEAR + 1));
    else if (hits === 1) toast("Follow the arrow to the next paddle ➜");
  }
  $("card-close").addEventListener("click", closeCard);
  card.addEventListener("click", (e) => { if (e.target === card) closeCard(); });

  let toastTimer = 0;
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 3800);
  }

  function collect(p, now) {
    p.hit = true; p.t = now; hits++;
    happyUntil = now + 1600; squashT = now;
    burstHearts(p.x, p.y);
    sfx.pock(); sfx.chime(p.i);
    if (navigator.userActivation && navigator.userActivation.hasBeenActive && navigator.vibrate) { try { navigator.vibrate(25); } catch (_) {} }
    setTimeout(() => openCard(p.i), 420);
  }

  function startFinale() {
    finaleOn = true;
    paused = true;
    ball.vx = ball.vy = 0;
    sfx.fanfare();
    $("finale").classList.add("show");
    document.body.classList.add("at-end");
    for (let k = 0; k < 6; k++) setTimeout(launch, k * 200);
  }

  // ---------- physics ----------
  function step(dt, now) {
    const f = Math.min(2.5, dt / 16.67);
    let ix = 0, iy = 0;
    if (!paused) {
      ix = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
      iy = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
      if (ix || iy) { const l = Math.hypot(ix, iy); ix /= l; iy /= l; }
      else if (pointer.active) {
        const dx = pointer.x - (ball.x - camX), dy = pointer.y - (ball.y - camY);
        const d = Math.hypot(dx, dy);
        if (d > R * 0.9) { const m = Math.min(1, (d - R * 0.9) / 150); ix = (dx / d) * m; iy = (dy / d) * m; }
      }
    }
    ball.vx += ix * 0.7 * f; ball.vy += iy * 0.7 * f;
    const fr = Math.pow(0.93, f);
    ball.vx *= fr; ball.vy *= fr;
    const sp = Math.hypot(ball.vx, ball.vy), MAX = 8.5;
    if (sp > MAX) { ball.vx *= MAX / sp; ball.vy *= MAX / sp; }
    ball.x += ball.vx * f; ball.y += ball.vy * f;
    moved += Math.hypot(ball.vx, ball.vy) * f;
    ball.angle += (ball.vx >= 0 ? 1 : -1) * (Math.hypot(ball.vx, ball.vy) * f) / R;

    // fences around the park
    const wall = (impact) => { if (impact > 2 && now - lastWallSound > 120) { sfx.thud(Math.min(1, impact / 8)); lastWallSound = now; } };
    if (ball.x < R) { wall(-ball.vx); ball.x = R; ball.vx = Math.abs(ball.vx) * 0.6; }
    if (ball.x > WORLD - R) { wall(ball.vx); ball.x = WORLD - R; ball.vx = -Math.abs(ball.vx) * 0.6; }
    if (ball.y < R) { wall(-ball.vy); ball.y = R; ball.vy = Math.abs(ball.vy) * 0.6; }
    if (ball.y > WORLD - R) { wall(ball.vy); ball.y = WORLD - R; ball.vy = -Math.abs(ball.vy) * 0.6; }

    // round obstacles: trees and paddles
    const bounceOff = (ox, oy, rr) => {
      const dx = ball.x - ox, dy = ball.y - oy, d = Math.hypot(dx, dy);
      if (d >= rr + R || d === 0) return 0;
      const nx = dx / d, ny = dy / d;
      ball.x = ox + nx * (rr + R); ball.y = oy + ny * (rr + R);
      const vn = ball.vx * nx + ball.vy * ny;
      if (vn < 0) { ball.vx -= 1.7 * vn * nx; ball.vy -= 1.7 * vn * ny; }
      return -vn;
    };
    for (const t of trees) {
      if (Math.abs(t.x - ball.x) > 120 || Math.abs(t.y - ball.y) > 120) continue;
      const imp = bounceOff(t.x, t.y, t.r * 0.8);
      if (imp > 2 && now - lastWallSound > 120) { sfx.thud(Math.min(1, imp / 8)); lastWallSound = now; }
    }
    if (!paused) {
      for (const p of paddles) {
        const imp = bounceOff(p.x, p.y, PAD_R);
        if (imp === 0 && Math.hypot(ball.x - p.x, ball.y - p.y) > PAD_R + R + 1) continue;
        if (!p.hit) { collect(p, now); break; }
        if (imp > 1.5 && now - p.bump > 250) { p.bump = now; sfx.pock(0.5); }
      }
      if (allDone() && !finaleOn && Math.hypot(ball.x - HOME.x, ball.y - HOME.y) < 75) startFinale();
    }

    // camera follows her
    const tx = ball.x - W / 2, ty = ball.y - H / 2;
    camX += (tx - camX) * Math.min(1, 0.12 * f);
    camY += (ty - camY) * Math.min(1, 0.12 * f);
    const M = 120;
    camX = W > WORLD + 2 * M ? (WORLD - W) / 2 : Math.max(-M, Math.min(WORLD - W + M, camX));
    camY = H > WORLD + 2 * M ? (WORLD - H) / 2 : Math.max(-M, Math.min(WORLD - H + M, camY));
  }

  // ---------- render ----------
  function draw(now) {
    const vis = (x, y, m) => x > camX - m && x < camX + W + m && y > camY - m && y < camY + H + m;
    ctx.fillStyle = "#1f5c3a"; ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(-Math.round(camX), -Math.round(camY));

    // grass with mowing stripes
    ctx.fillStyle = "#2a8a54"; ctx.fillRect(0, 0, WORLD, WORLD);
    ctx.fillStyle = "rgba(255,255,255,.045)";
    for (let x = Math.floor(camX / 160) * 160; x < camX + W; x += 160) if (x >= 0 && x < WORLD) ctx.fillRect(x, Math.max(0, camY), 80, Math.min(WORLD, camY + H) - Math.max(0, camY));
    // fence
    ctx.strokeStyle = "#6b4b2e"; ctx.lineWidth = 10; ctx.strokeRect(-5, -5, WORLD + 10, WORLD + 10);
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2; ctx.strokeRect(-5, -5, WORLD + 10, WORLD + 10);

    for (const c of courts) if (vis(c.x + CW / 2, c.y + CH / 2, CH)) drawCourt(c);
    for (const fl of flowers) if (vis(fl.x, fl.y, 10)) { ctx.fillStyle = fl.c; ctx.beginPath(); ctx.arc(fl.x, fl.y, 3, 0, Math.PI * 2); ctx.fill(); }
    drawHome(now);

    // controls hint near the start
    if (started && moved < 260) {
      ctx.globalAlpha = 1 - moved / 260;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = "800 18px system-ui, sans-serif"; ctx.fillStyle = "#fff";
      ctx.fillText(TOUCH ? "Hold your finger where you want to go 👆" : "Move your cursor to roll 🖱️  (or arrow keys)", HOME.x, HOME.y - 120);
      ctx.globalAlpha = 1;
    }

    const target = nextTarget();
    for (const p of paddles) if (vis(p.x, p.y, 120)) drawPaddle(p, now, p === target);

    // trees on top of the ground
    for (const t of trees) {
      if (!vis(t.x, t.y, 80)) continue;
      ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.beginPath(); ctx.ellipse(t.x + 8, t.y + t.r * 0.6, t.r, t.r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `hsl(${t.hue}, 45%, 26%)`; ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `hsl(${t.hue}, 45%, 34%)`; ctx.beginPath(); ctx.arc(t.x - t.r * 0.25, t.y - t.r * 0.25, t.r * 0.65, 0, Math.PI * 2); ctx.fill();
    }

    // cursor target and guide line
    const steering = started && !paused && pointer.active;
    if (steering) {
      const wx = pointer.x + camX, wy = pointer.y + camY;
      ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 2; ctx.setLineDash([4, 8]);
      ctx.beginPath(); ctx.moveTo(ball.x, ball.y); ctx.lineTo(wx, wy); ctx.stroke(); ctx.setLineDash([]);
      const pr = 14 + Math.sin(now / 150) * 3;
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(wx, wy, pr, 0, Math.PI * 2); ctx.stroke();
      heart(wx, wy + 2, 12, "#ff4f8b");
    }

    // ball
    const sp = Math.hypot(ball.vx, ball.vy);
    for (let k = 1; k <= 5 && sp > 2; k++) {
      ctx.fillStyle = `rgba(216, 234, 42, ${0.22 - k * 0.04})`;
      ctx.beginPath(); ctx.arc(ball.x - ball.vx * k * 2.2, ball.y - ball.vy * k * 2.2, R * (1 - k * 0.1), 0, Math.PI * 2); ctx.fill();
    }
    const st = (now - squashT) / 1000;
    const squash = st < 0.6 ? Math.sin(st * 30) * Math.exp(-st * 7) * 0.9 : 0;
    ctx.fillStyle = "rgba(0,0,0,.25)";
    ctx.beginPath(); ctx.ellipse(ball.x + 4, ball.y + R * 0.85, R * 0.9, R * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    const look = sp > 0.3 ? { lookX: ball.vx / Math.max(sp, 1), lookY: ball.vy / Math.max(sp, 1) } : {};
    const ballOpts = Object.assign({ happy: now < happyUntil || finaleOn, squash }, look);
    drawBall(ctx, ball.x, ball.y, R, ball.angle, ballOpts);
    if (started && moved < 200) {
      ctx.globalAlpha = 1 - moved / 200;
      ctx.font = "800 14px system-ui, sans-serif"; ctx.fillStyle = "#fff"; ctx.textAlign = "center";
      ctx.fillText("↑ that's you, " + HER + " 💛", ball.x, ball.y + R + 24);
      ctx.globalAlpha = 1;
    }

    // hearts
    for (let i = parts.length - 1; i >= 0; i--) {
      const q = parts[i];
      q.x += q.vx; q.y += q.vy; q.vy += 0.15; q.vx *= 0.98; q.life -= 0.018;
      if (q.life <= 0) { parts.splice(i, 1); continue; }
      ctx.globalAlpha = q.life;
      if (q.h) heart(q.x, q.y, q.s, q.c);
      else { ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(q.x, q.y, q.s * 0.25, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // the year turns to night as she collects memories
    const night = finaleOn ? 0.8 : (hits / N) * 0.62;
    const bsx = ball.x - camX, bsy = ball.y - camY;
    if (night > 0.01) {
      const g = ctx.createRadialGradient(bsx, bsy, 60, bsx, bsy, Math.max(W, H) * 0.75);
      g.addColorStop(0, `rgba(13, 18, 51, ${night * 0.25})`);
      g.addColorStop(1, `rgba(13, 18, 51, ${night})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (const s of stars) {
        ctx.globalAlpha = night * 0.8 * (0.5 + 0.5 * Math.sin(now / 600 + s.p));
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // glowing beacons on paddles still to find, and on the gate
      ctx.globalCompositeOperation = "lighter";
      const glowAt = (x, y, col, r) => {
        const sx = x - camX, sy = y - camY;
        if (sx < -r || sx > W + r || sy < -r || sy > H + r) return;
        const gg = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
        gg.addColorStop(0, col); gg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
      };
      for (const p of paddles) if (!p.hit) glowAt(p.x, p.y, `rgba(255, 79, 139, ${0.35 * night + 0.1})`, 90);
      if (allDone()) glowAt(HOME.x, HOME.y, "rgba(255, 201, 74, .5)", 200);
      glowAt(ball.x, ball.y, `rgba(216, 234, 42, ${0.25 * night})`, 80);
      ctx.globalCompositeOperation = "source-over";
    }

    // direction arrow
    if (started && !finaleOn) drawDirections(target, bsx, bsy, now);
    if (started) drawMinimap(target, now);

    // fireworks
    if (finaleOn && now - lastFw > 1000 + Math.random() * 900) { lastFw = now; launch(); }
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.y += r.vy;
      ctx.fillStyle = "#ffe9a0"; ctx.beginPath(); ctx.arc(r.x, r.y, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,233,160,.35)"; ctx.fillRect(r.x - 1, r.y, 2, 18);
      if (r.y <= r.ty) { firework(r.x, r.y); rockets.splice(i, 1); }
    }
    ctx.globalCompositeOperation = "lighter";
    for (let i = fw.length - 1; i >= 0; i--) {
      const q = fw[i];
      q.x += q.vx; q.y += q.vy; q.vy += 0.05; q.vx *= 0.985; q.vy *= 0.985; q.life -= 0.012;
      if (q.life <= 0) { fw.splice(i, 1); continue; }
      ctx.globalAlpha = q.life; ctx.fillStyle = q.c;
      ctx.beginPath(); ctx.arc(q.x, q.y, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  }

  function arrowShape(x, y, ang, size, fill) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(size, 0); ctx.lineTo(-size * 0.6, -size * 0.7); ctx.lineTo(-size * 0.25, 0); ctx.lineTo(-size * 0.6, size * 0.7);
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = "#fff"; ctx.stroke();
    ctx.restore();
  }

  function drawDirections(target, bsx, bsy, now) {
    const dx = target.x - ball.x, dy = target.y - ball.y, d = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    const isHome = target === HOME;
    const col = isHome ? "#ffc94a" : "#ff4f8b";
    if (d > PAD_R + R + 30) {
      const orbit = R + 26 + Math.sin(now / 180) * 4;
      arrowShape(bsx + Math.cos(ang) * orbit, bsy + Math.sin(ang) * orbit, ang, 14, col);
    }
    // edge marker when the target is off screen
    const sx = target.x - camX, sy = target.y - camY;
    const top = 64, m = 34;
    const pad = isHome ? 60 : 50; // the paddle/gate itself is still partly visible within this margin
    if (sx < -pad + m || sx > W + pad - m || sy < top - pad || sy > H + pad - m) {
      const cx = W / 2, cy = (H + top) / 2;
      const vx = sx - cx, vy = sy - cy;
      const sc = Math.min(Math.abs((W / 2 - m) / (vx || 1e-6)), Math.abs(((H - top) / 2 - m) / (vy || 1e-6)));
      const ex = cx + vx * sc, ey = cy + vy * sc;
      ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.arc(ex + 2, ey + 3, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(ex, ey, 24, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = "#fff"; ctx.stroke();
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = "22px 'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif";
      ctx.fillText(isHome ? "🎆" : MEM[target.i].emoji || "💌", ex, ey + 1);
      const a2 = Math.atan2(vy, vx);
      arrowShape(ex + Math.cos(a2) * 32, ey + Math.sin(a2) * 32, a2, 9, col);
      ctx.font = "800 12px system-ui, sans-serif"; ctx.fillStyle = "#fff";
      ctx.fillText(Math.round(d / 10) + " m", ex - Math.cos(a2) * 40, ey - Math.sin(a2) * 40);
    }
    // HUD text
    const label = isHome ? "Head home to " + (YEAR + 1) + " 🎆" : "Next: " + (MEM[target.i].emoji || "") + " #" + (target.i + 1) + " · " + Math.round(d / 10) + " m";
    if ($("hud-next").textContent !== label) $("hud-next").textContent = label;
  }

  function drawMinimap(target, now) {
    const size = Math.min(110, W * 0.26), x0 = W - size - 12, y0 = 62, s = size / WORLD;
    ctx.save();
    ctx.globalAlpha = paused ? 0.35 : 0.92;
    ctx.fillStyle = "rgba(20, 60, 40, .85)"; roundRect(ctx, x0 - 4, y0 - 4, size + 8, size + 8, 10); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "rgba(58, 123, 224, .7)";
    for (const c of courts) ctx.fillRect(x0 + c.x * s, y0 + c.y * s, CW * s, CH * s);
    ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 1;
    ctx.strokeRect(x0 + camX * s, y0 + camY * s, W * s, H * s);
    for (const p of paddles) {
      ctx.fillStyle = p.hit ? "#ffc94a" : "#ff4f8b";
      const r = p === target ? 3.5 + Math.sin(now / 200) * 1.2 : 2.5;
      ctx.beginPath(); ctx.arc(x0 + p.x * s, y0 + p.y * s, r, 0, Math.PI * 2); ctx.fill();
    }
    if (allDone()) { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x0 + HOME.x * s, y0 + HOME.y * s, 4 + Math.sin(now / 200), 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = "#d8ea2a"; ctx.strokeStyle = "#000"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x0 + ball.x * s, y0 + ball.y * s, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // ---------- loop ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(50, now - last); last = now;
    if (started) step(dt, now);
    draw(now);
    $("hud-fill").style.width = ((hits / N) * 100).toFixed(1) + "%";
    $("hud-count").textContent = "💌 " + hits + "/" + N;
    requestAnimationFrame(frame);
  }

  // ---------- start screen ball preview ----------
  const pv = $("ball-preview"), pctx = pv.getContext("2d");
  function preview(now) {
    if (started) return;
    pctx.clearRect(0, 0, 220, 220);
    const bounce = Math.abs(Math.sin(now / 380));
    pctx.fillStyle = "rgba(0,0,0,.12)";
    pctx.beginPath(); pctx.ellipse(110, 196, 50 - bounce * 16, 10, 0, 0, Math.PI * 2); pctx.fill();
    drawBall(pctx, 110, 140 - bounce * 60, 56, now / 900, { squash: bounce < 0.12 ? 0.5 * (1 - bounce / 0.12) : 0, happy: Math.floor(now / 2200) % 3 === 2 });
    requestAnimationFrame(preview);
  }
  requestAnimationFrame(preview);

  // ---------- buttons ----------
  $("serve").addEventListener("click", () => {
    if (window.__isLocked && window.__isLocked()) return;
    audio(); sfx.serve();
    started = true;
    document.body.classList.add("started");
    const st = $("start");
    st.classList.add("leaving");
    setTimeout(() => { st.hidden = true; }, 750);
    ball.vy = -3;
  });
  $("replay").addEventListener("click", () => {
    paddles.forEach((p) => { p.hit = false; p.bump = -1e9; });
    hits = 0; moved = 0; finaleOn = false; paused = false;
    ball.x = HOME.x; ball.y = HOME.y + 10; ball.vx = ball.vy = 0;
    $("finale").classList.remove("show");
    document.body.classList.remove("at-end");
  });
  $("boom").addEventListener("click", () => { for (let k = 0; k < 5; k++) setTimeout(launch, k * 180); });

  // ---------- countdown ----------
  const midnight = new Date(YEAR + 1, 0, 1, 0, 0, 0);
  let celebrated = false;
  function tick() {
    const ms = midnight - new Date();
    const el = $("countdown");
    if (ms <= 0) {
      el.textContent = "🎉 It's " + (YEAR + 1) + "! Happy New Year 🎉";
      if (!celebrated && finaleOn) { celebrated = true; for (let k = 0; k < 10; k++) setTimeout(launch, k * 150); }
    } else {
      const h = Math.floor(ms / 3.6e6), mi = Math.floor((ms % 3.6e6) / 6e4), s = Math.floor((ms % 6e4) / 1000);
      const pad = (n) => String(n).padStart(2, "0");
      el.textContent = h < 24
        ? "⏳ " + pad(h) + ":" + pad(mi) + ":" + pad(s) + " until " + (YEAR + 1)
        : "⏳ " + Math.ceil(ms / 8.64e7) + " days until " + (YEAR + 1);
    }
  }
  tick(); setInterval(tick, 1000);

  // ---------- midnight lock ----------
  // Until 12:00 AM on Jan 1 (by her phone's clock) only the lock screen shows; it opens by itself at midnight.
  const lockEl = $("lock");
  let locked = new Date() < midnight;
  if (locked) {
    lockEl.hidden = false;
    $("start").setAttribute("aria-hidden", "true");
    const starBox = lockEl.querySelector(".lock-stars");
    for (let k = 0; k < 70; k++) {
      const i = document.createElement("i");
      i.style.left = Math.random() * 100 + "%"; i.style.top = Math.random() * 100 + "%";
      i.style.animationDelay = (Math.random() * 3).toFixed(2) + "s";
      starBox.appendChild(i);
    }
    const pad = (n) => String(n).padStart(2, "0");
    const lockTick = () => {
      const ms = midnight - new Date();
      if (ms <= 0) { unlock(); return; }
      const d = Math.floor(ms / 8.64e7), h = Math.floor((ms % 8.64e7) / 3.6e6), m = Math.floor((ms % 3.6e6) / 6e4), sec = Math.floor((ms % 6e4) / 1000);
      $("lock-clock").textContent = (d ? d + "d " : "") + pad(h) + ":" + pad(m) + ":" + pad(sec);
    };
    const lockTimer = setInterval(lockTick, 250);
    lockTick();
    function unlock() {
      if (!locked) return;
      locked = false;
      clearInterval(lockTimer);
      $("lock-icon").textContent = "🔓";
      $("lock-clock").textContent = "Happy New Year! 🎉";
      sfx.fanfare();
      const em = ["🎆", "🎉", "✨", "💛", "🥎", "🎇", "💖"];
      for (let k = 0; k < 46; k++) {
        const b = document.createElement("span");
        b.className = "lock-burst";
        b.textContent = em[k % em.length];
        const a = Math.random() * Math.PI * 2, dist = 120 + Math.random() * Math.max(innerWidth, innerHeight) * 0.45;
        b.style.setProperty("--dx", Math.cos(a) * dist + "px");
        b.style.setProperty("--dy", Math.sin(a) * dist + "px");
        b.style.animationDelay = (Math.random() * 0.4).toFixed(2) + "s";
        lockEl.appendChild(b);
      }
      setTimeout(() => lockEl.classList.add("opening"), 1600);
      setTimeout(() => { lockEl.hidden = true; $("start").removeAttribute("aria-hidden"); }, 2900);
    }
  }
  window.__isLocked = () => locked;

  // test hook (harmless): lets an automated check teleport the ball
  window.__rally = { ball, paddles, HOME, get hits() { return hits; } };

  requestAnimationFrame(frame);
})();
