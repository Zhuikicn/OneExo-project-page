/* ---------------- Sticky Header & Active Section Nav ---------------- */
const siteHeader = document.getElementById("site-header");
const navLinks = [...document.querySelectorAll("[data-nav]")];
const trackedSections = navLinks
  .map(link => document.getElementById(link.dataset.nav))
  .filter(Boolean);

function syncHeader() {
  if (siteHeader) {
    siteHeader.classList.toggle("is-scrolled", window.scrollY > 44);
  }
  let activeId = "";
  if (window.scrollY >= 180) {
    for (const sec of trackedSections) {
      if (sec.getBoundingClientRect().top <= 240) {
        activeId = sec.id;
      }
    }
  }
  navLinks.forEach(a => a.classList.toggle("is-active", a.dataset.nav === activeId));
}
window.addEventListener("scroll", syncHeader, { passive: true });
syncHeader();

/* ---------------- Hero Video Controls (Play Only While In View) ---------------- */
const heroSection = document.querySelector(".hero");
const hero = document.getElementById("hero-video");
const motion = document.getElementById("motion");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let heroVisible = false;
let heroManualPause = reducedMotion.matches;

function showMotionState() {
  if (!hero || !motion) return;
  const paused = hero.paused;
  motion.textContent = paused ? "Play" : "Pause";
  motion.setAttribute("aria-label", paused ? "Play kick sequence" : "Pause kick sequence");
}

function syncHero() {
  if (!hero) return;
  const shouldPlay = heroVisible && !heroManualPause && !document.hidden;
  if (shouldPlay) hero.play().catch(showMotionState);
  else hero.pause();
  showMotionState();
}

if (hero && motion) {
  hero.addEventListener("play", showMotionState);
  hero.addEventListener("pause", showMotionState);
  motion.addEventListener("click", () => {
    heroManualPause = !hero.paused;
    syncHero();
  });
  if (heroSection) {
    new IntersectionObserver(([entry]) => {
      heroVisible = entry.isIntersecting;
      syncHero();
    }, { threshold: 0.25 }).observe(heroSection);
  } else {
    heroVisible = true;
    syncHero();
  }
  document.addEventListener("visibilitychange", syncHero);
  reducedMotion.addEventListener("change", () => {
    heroManualPause = reducedMotion.matches;
    syncHero();
  });
  showMotionState();
}

/* Pause Overview video automatically when scrolled out of view */
const overviewVideo = document.querySelector("#overview .main-video");
if (overviewVideo) {
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && !overviewVideo.paused) {
      overviewVideo.pause();
    }
  }, { threshold: 0.15 }).observe(overviewVideo);
}

/* ---------------- Simulation Success Benchmark ---------------- */
const simData = {
  gr: {
    name: "GR00T",
    tasks: [
      { title: "Pick and place", base: 72.75, baca: 79.00 },
      { title: "Water pouring", base: 71.50, baca: 76.25 },
      { title: "Trash throwing", base: 73.25, baca: 79.75 },
      { title: "Ball kicking", base: 80.50, baca: 87.50 }
    ]
  },
  psi: {
    name: "Ψ₀",
    tasks: [
      { title: "Pick and place", base: 76.25, baca: 81.50 },
      { title: "Water pouring", base: 75.75, baca: 83.25 },
      { title: "Trash throwing", base: 74.50, baca: 81.25 },
      { title: "Ball kicking", base: 89.75, baca: 94.00 }
    ]
  }
};

const simBarsRoot = document.getElementById("sim-bars");
function initSimBenchmark() {
  if (!simBarsRoot) return;
  simBarsRoot.innerHTML = simData.gr.tasks.map((item, idx) => `
    <div class="sim-row" data-sim-idx="${idx}">
      <div class="sim-row-head">
        <span class="sim-row-title">${item.title}</span>
        <span class="sim-row-gain" data-role="gain"></span>
      </div>
      <div class="sim-bar-line">
        <span class="sim-bar-tag">Without BACA</span>
        <span class="sim-bar-track"><i class="sim-bar-fill" data-role="base-fill" style="width:0%"></i></span>
        <span class="sim-bar-num" data-role="base-num"></span>
      </div>
      <div class="sim-bar-line is-with">
        <span class="sim-bar-tag">With BACA</span>
        <span class="sim-bar-track"><i class="sim-bar-fill" data-role="with-fill" style="width:0%"></i></span>
        <span class="sim-bar-num" data-role="with-num"></span>
      </div>
    </div>
  `).join("");
}

function renderSimModel(modelKey) {
  const model = simData[modelKey];
  if (!model || !simBarsRoot) return;

  const meanBase = model.tasks.reduce((acc, t) => acc + t.base, 0) / model.tasks.length;
  const meanWith = model.tasks.reduce((acc, t) => acc + t.baca, 0) / model.tasks.length;
  const meanDelta = meanWith - meanBase;

  document.getElementById("sim-backbone-label").textContent = model.name;
  document.getElementById("sim-mean-base").textContent = meanBase.toFixed(2) + "%";
  document.getElementById("sim-mean-with").textContent = meanWith.toFixed(2) + "%";
  document.getElementById("sim-mean-delta").textContent = "+" + meanDelta.toFixed(2) + "%";

  model.tasks.forEach((item, idx) => {
    const row = simBarsRoot.querySelector(`[data-sim-idx="${idx}"]`);
    if (!row) return;
    const gain = item.baca - item.base;
    row.querySelector('[data-role="gain"]').textContent = "+" + gain.toFixed(2) + "%";
    row.querySelector('[data-role="base-fill"]').style.width = item.base + "%";
    row.querySelector('[data-role="with-fill"]').style.width = item.baca + "%";
    row.querySelector('[data-role="base-num"]').textContent = item.base.toFixed(2) + "%";
    row.querySelector('[data-role="with-num"]').textContent = item.baca.toFixed(2) + "%";
  });
}

initSimBenchmark();
renderSimModel("gr");

const modelButtons = document.querySelectorAll(".sim-models button");
for (const button of modelButtons) {
  button.addEventListener("click", () => {
    if (button.getAttribute("aria-pressed") === "true") return;
    modelButtons.forEach(b => b.setAttribute("aria-pressed", String(b === button)));
    renderSimModel(button.dataset.model);
  });
}

/* Paired simulation rollout video controls */
for (const card of document.querySelectorAll(".sim-pairs article")) {
  const clips = [...card.querySelectorAll("video")];
  const button = card.querySelector("button");
  const titleEl = card.querySelector("h3");
  const taskLabel = titleEl ? titleEl.textContent.replace(/^\d+\s*/, "").trim() : "comparison";
  let visible = false;
  let manualPause = reducedMotion.matches;

  function playAll(fromStart = false) {
    for (const v of clips) {
      if (fromStart) v.currentTime = 0;
      v.play().catch(() => {});
    }
  }

  function sync() {
    const playing = visible && !manualPause && !document.hidden;
    if (playing) {
      const allEnded = clips.every(v => v.ended || (v.duration > 0 && v.currentTime >= v.duration - 0.08));
      if (allEnded) {
        playAll(true);
      } else {
        for (const v of clips) {
          if (!v.ended) v.play().catch(() => {});
        }
      }
    } else {
      for (const v of clips) v.pause();
    }
    button.textContent = playing ? "Pause pair" : "Play pair";
    button.setAttribute("aria-label", button.textContent + ": " + taskLabel);
  }

  button.addEventListener("click", () => {
    const currentlyPlaying = visible && !manualPause && !document.hidden;
    manualPause = currentlyPlaying;
    sync();
  });
  clips.forEach(v => v.addEventListener("ended", () => {
    const playing = visible && !manualPause && !document.hidden;
    if (playing && clips.every(clip => clip.ended || (clip.duration > 0 && clip.currentTime >= clip.duration - 0.08))) {
      playAll(true);
    }
  }));
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }, { threshold: 0.35 }).observe(card);
  document.addEventListener("visibilitychange", sync);
}

/* ---------------- Real-World Demonstrations & Segmented Hardware Meter ---------------- */
const tasks = {
  water: ["Water pouring", "The G1 approaches the table, grasps the bottle and pours water into the bowl.", 12, 14],
  pick: ["Pick and place", "The G1 walks to the table, grasps the object and places it in the gray box.", 9, 12],
  trash: ["Trash throwing", "The G1 picks up the item, walks to the bin and drops it inside.", 11, 14],
  kick: ["Ball kicking", "The G1 approaches the ball, adjusts its stance and kicks it.", 13, 16]
};

const clips = window.ONEEXO_TRIALS;
const gallery = document.getElementById("task-gallery");
const taskButtons = [...document.querySelectorAll("[data-task]")];
const matrixRoot = document.getElementById("hardware-overview-rows");

function playTrials(container) {
  container.querySelectorAll("video").forEach(video => {
    video.muted = true;
    video.play().catch(() => {});
  });
}

function buildSegments(count, activeClass) {
  let html = '<div class="seg-track" aria-hidden="true">';
  for (let i = 0; i < 20; i++) {
    html += `<i class="${i < count ? activeClass : ""}"></i>`;
  }
  html += "</div>";
  return html;
}

function renderHardwareMatrix(activeKey) {
  if (!matrixRoot) return;
  matrixRoot.innerHTML = Object.entries(tasks).map(([key, [name, , without, withBaca]]) => `
    <button type="button" class="matrix-row ${key === activeKey ? "is-current" : ""}" data-matrix-task="${key}">
      <span>${name}</span>
      <span class="matrix-row-vals">
        <span>${without * 5}%</span>
        <span aria-hidden="true">→</span>
        <strong>${withBaca * 5}%</strong>
        <span>(${withBaca}/20)</span>
      </span>
    </button>
  `).join("");

  matrixRoot.querySelectorAll("[data-matrix-task]").forEach(btn => {
    btn.addEventListener("click", () => showTask(btn.dataset.matrixTask, true));
  });
}

function showTask(key, play = false) {
  const [name, description, without, withBaca] = tasks[key];
  const deltaPct = (withBaca - without) * 5;

  document.getElementById("task-name").textContent = name;
  document.getElementById("task-description").textContent = description;

  document.getElementById("task-bars").innerHTML = [
    { n: without, label: "Without BACA", cls: "on-base", extra: "" },
    { n: withBaca, label: "With BACA", cls: "on-with", extra: `<em>+${deltaPct}%</em>` }
  ].map(({ n, label, cls, extra }) => `
    <div class="trial-meter-group">
      <div class="barlabel">
        <span>${label}</span>
        <strong>${n}/20 · ${n * 5}%${extra}</strong>
      </div>
      ${buildSegments(n, cls)}
    </div>
  `).join("");

  taskButtons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.task === key)));
  renderHardwareMatrix(key);

  gallery.querySelectorAll("video").forEach(v => v.pause());
  gallery.replaceChildren(...clips[key].map((clip, i) => {
    const figure = document.createElement("figure");
    const player = document.createElement("video");
    const caption = document.createElement("figcaption");
    player.controls = true;
    player.loop = true;
    player.muted = true;
    player.playsInline = true;
    player.preload = "none";
    player.poster = clip.poster;
    player.src = clip.video;
    player.setAttribute("aria-label", `${name}, trial ${i + 1}`);
    caption.textContent = `Trial ${i + 1}`;
    figure.append(player, caption);
    return figure;
  }));

  if (play) playTrials(gallery);
}

taskButtons.forEach(b => b.addEventListener("click", () => showTask(b.dataset.task, true)));
showTask("water");

/* ---------------- Generalization OOD Trials ---------------- */
const ood = document.getElementById("ood-video");
const selection = document.getElementById("ood-selector");

function showOod(index, play) {
  const clip = clips.generalization[index];
  ood.pause();
  ood.poster = clip.poster;
  ood.src = clip.video;
  ood.setAttribute("aria-label", `Ball kicking with unseen starting positions, trial ${index + 1}`);
  [...selection.children].forEach((el, i) => el.setAttribute("aria-pressed", String(i === index)));
  if (play) playTrials(ood.closest(".ood-player"));
}

clips.generalization.forEach((clip, i) => {
  const button = document.createElement("button");
  const thumb = document.createElement("img");
  const label = document.createElement("span");
  thumb.src = clip.poster;
  thumb.alt = "";
  thumb.loading = "lazy";
  label.textContent = `Trial ${i + 1}`;
  button.type = "button";
  button.append(thumb, label);
  button.addEventListener("click", () => showOod(i, true));
  selection.append(button);
});
showOod(0, false);

const visibleTrialContainers = new Set();

function syncTrialContainer(container) {
  const shouldPlay = visibleTrialContainers.has(container) && !reducedMotion.matches && !document.hidden;
  if (shouldPlay) {
    playTrials(container);
  } else {
    container.querySelectorAll("video").forEach(video => video.pause());
  }
}

const trialVisibility = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) visibleTrialContainers.add(entry.target);
    else visibleTrialContainers.delete(entry.target);
    syncTrialContainer(entry.target);
  }
}, { threshold: 0.25 });

const oodContainer = ood.closest(".ood-player");
trialVisibility.observe(gallery);
if (oodContainer) trialVisibility.observe(oodContainer);

document.addEventListener("visibilitychange", () => {
  syncTrialContainer(gallery);
  if (oodContainer) syncTrialContainer(oodContainer);
});

/* ---------------- Scroll Reveal Slide-Up ---------------- */
(function initScrollReveal() {
  if (reducedMotion.matches || !("IntersectionObserver" in window)) return;

  const groups = [
    ["#overview .overview-copy", "#overview .overview-video-frame"],
    ["#method .method-heading"],
    ...document.querySelectorAll("#method .mechanism")
      ? [...document.querySelectorAll("#method .mechanism")].map(el => [
          el.querySelector(".mechanism-copy"),
          el.querySelector("figure")
        ])
      : [],
    ["#simulation .section-head"],
    [...document.querySelectorAll("#simulation .sim-pairs .pair-card")],
    ["#simulation .sim-chart"],
    ["#real-world .section-head", "#real-world .task-switch"],
    ["#real-world #task-gallery", "#real-world .task-evidence"],
    ["#generalization .section-head"],
    ["#generalization .ood-player", "#generalization .ood-evidence"]
  ];

  const targets = [];
  for (const group of groups) {
    const resolved = group
      .map(item => (typeof item === "string" ? document.querySelector(item) : item))
      .filter(Boolean);
    resolved.forEach((el, idx) => {
      el.classList.add("reveal");
      el.style.setProperty("--reveal-delay", `${Math.min(idx * 90, 270)}ms`);
      targets.push(el);
    });
  }

  if (!targets.length) return;
  document.documentElement.classList.add("js-reveal");

  const revealEl = el => {
    el.classList.add("is-revealed");
    el.addEventListener("transitionend", () => {
      el.style.willChange = "auto";
    }, { once: true });
  };

  const revealObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        revealEl(entry.target);
        revealObserver.unobserve(entry.target);
      }
    }
  }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });

  // Immediately reveal anything already scrolled past (e.g. hash links or refresh mid-page)
  const vh = window.innerHeight || 800;
  for (const el of targets) {
    const rect = el.getBoundingClientRect();
    if (rect.top < vh * 0.88) {
      revealEl(el);
    } else {
      revealObserver.observe(el);
    }
  }
})();
