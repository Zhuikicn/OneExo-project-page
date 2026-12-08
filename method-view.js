const sections = [...document.querySelectorAll("[data-mechanism]")];
const toggle = document.getElementById("motion-method");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let paused = reduced.matches;

const unit = x => Math.max(0, Math.min(1, x));

function dot(path, circle, amount) {
  if (!path || !circle) return;
  const pt = path.getPointAtLength(path.getTotalLength() * unit(amount));
  circle.setAttribute("cx", pt.x);
  circle.setAttribute("cy", pt.y);
}

function training(el, t) {
  const flowTiming = {
    0: [0.08, 0.65], // Egocentric K,V -> Cross-View Imaginator
    2: [0.08, 0.65], // Body pose Q -> Cross-View Imaginator
    4: [0.82, 1.14], // Cross-View Imaginator -> Predicted features
    1: [0.16, 0.80]  // Masked exocentric -> Target features
  };

  el.querySelectorAll("[data-flow]").forEach(line => {
    const idx = Number(line.dataset.flow);
    const [start, end] = flowTiming[idx] || [0, 0.65];
    const p = unit((t - start) / (end - start));
    const circle = el.querySelector(`[data-signal="${idx}"]`);
    dot(line, circle, p);
    if (circle) circle.style.opacity = p > 0.02 && p < 0.98 ? "1" : "0";
  });

  const box = el.querySelector("#imaginator-box");
  if (box) {
    const active = t >= 0.58 && t <= 1.00
      ? Math.sin(((t - 0.58) / 0.42) * Math.PI)
      : 0;
    box.setAttribute("stroke-width", (1.45 + 0.65 * active).toFixed(2));
  }

  const fadeOut = 1 - unit((t - 3.85) / 0.50);

  // Progressive token light-up & patch-wise alignment sweep across all 6 blocks
  el.querySelectorAll("[data-index]").forEach(part => {
    const i = Number(part.dataset.index);
    const aligned = unit((t - 1.78 - i * 0.18) / 0.20) * fadeOut;
    if (part.classList.contains("pair")) {
      part.style.opacity = (0.24 + 0.76 * aligned).toFixed(2);
      part.style.stroke = aligned > 0.15 && t < 3.70 ? "#e7a12b" : "#9a9b96";
      part.style.strokeWidth = aligned > 0.15 && aligned < 0.98 ? "2.1" : "1.5";
    } else {
      const delay = part.classList.contains("target") ? 0.80 : 1.12;
      const lit = unit((t - delay - i * 0.09) / 0.20) * fadeOut;
      part.style.opacity = (0.20 + 0.80 * lit).toFixed(2);
    }
  });

  el.querySelectorAll("[data-glow]").forEach(glow => {
    const i = Number(glow.dataset.glow);
    const start = 1.78 + i * 0.18;
    const pulse = Math.max(0, Math.sin(((t - start) / 0.30) * Math.PI));
    const active = t >= start && t <= start + 0.30 ? pulse * 0.28 : 0;
    glow.setAttribute("opacity", active.toFixed(2));
  });
}

function deployment(el, t) {
  const deployTiming = {
    0: [0.08, 0.64],
    1: [0.08, 0.58],
    2: [1.30, 1.85]
  };
  el.querySelectorAll("[data-deploy-flow]").forEach(line => {
    const idx = Number(line.dataset.deployFlow);
    const [start, end] = deployTiming[idx] || [0, 0.6];
    const p = unit((t - start) / (end - start));
    const circle = el.querySelector(`[data-deploy-signal="${idx}"]`);
    dot(line, circle, p);
    if (circle) circle.style.opacity = p > 0.02 && p < 0.98 ? "1" : "0";
  });

  const fadeOut = 1 - unit((t - 2.85) / 0.50);
  el.querySelectorAll("[data-feature]").forEach((patch, i) => {
    const lit = unit((t - 0.64 - i * 0.10) / 0.20) * fadeOut;
    patch.style.opacity = (0.20 + 0.80 * lit).toFixed(2);
  });
}

const render = { training, deployment };
const cycleDuration = { training: 4.4, deployment: 3.4 };
const staticTime = { training: 3.4, deployment: 2.3 };
const times = new Map();
const visible = new Set();
let frame = 0;
let last = 0;

function step(now) {
  const delta = last ? Math.min((now - last) / 1000, 0.1) : 0;
  last = now;
  for (const el of visible) {
    const key = el.dataset.mechanism;
    const fn = render[key];
    if (!fn) continue;
    const dur = cycleDuration[key] || 4.4;
    const t = ((times.get(el) || 0) + delta) % dur;
    times.set(el, t);
    fn(el, t);
  }
  frame = requestAnimationFrame(step);
}

function schedule() {
  for (const panel of sections) {
    for (const video of panel.querySelectorAll("video")) {
      if (visible.has(panel) && !paused && !document.hidden) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    }
  }
  cancelAnimationFrame(frame);
  last = 0;
  if (visible.size && !paused && !document.hidden) {
    frame = requestAnimationFrame(step);
  }
  if (toggle) {
    toggle.textContent = paused ? "Play animations" : "Pause animations";
  }
}

const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) visible.add(entry.target);
    else visible.delete(entry.target);
  }
  schedule();
}, { threshold: 0.3 });

for (const el of sections) {
  const key = el.dataset.mechanism;
  const fn = render[key];
  if (fn) fn(el, paused ? (staticTime[key] || 3.4) : 0);
  observer.observe(el);
}

if (toggle) {
  toggle.addEventListener("click", () => {
    paused = !paused;
    schedule();
  });
}

document.addEventListener("visibilitychange", schedule);
reduced.addEventListener("change", () => {
  paused = reduced.matches;
  if (paused) {
    sections.forEach(el => {
      const key = el.dataset.mechanism;
      const fn = render[key];
      if (fn) fn(el, staticTime[key] || 3.4);
    });
  }
  schedule();
});
schedule();
