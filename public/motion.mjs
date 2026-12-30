const page = document.documentElement;
const hero = document.querySelector(".hero");
const toggle = document.getElementById("motion-toggle");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let paused = false;
let heroVisible = true;
let pointer;
let frameId = 0;

function fraction(value) {
  return Math.max(0, Math.min(1, value));
}

function renderMotion() {
  frameId = 0;
  if (page.dataset.motion !== "on") return;

  const scrollRange = Math.max(page.scrollHeight - window.innerHeight, 1);
  page.style.setProperty("--page-progress", fraction(window.scrollY / scrollRange));
  if (!heroVisible) return;

  const rect = hero.getBoundingClientRect();
  const scroll = fraction(-rect.top / rect.height);
  const x = pointer ? fraction((pointer.x - rect.left) / rect.width) - 0.5 : 0;
  const y = pointer ? fraction((pointer.y - rect.top) / rect.height) - 0.5 : 0;
  hero.style.setProperty("--art-x", (x * 24).toFixed(1) + "px");
  hero.style.setProperty("--art-y", (y * 16 + scroll * 26).toFixed(1) + "px");
  hero.style.setProperty("--card-x", (x * -9).toFixed(1) + "px");
  hero.style.setProperty("--card-y", (y * -7 - scroll * 12).toFixed(1) + "px");
}

function requestMotion() {
  if (!frameId && page.dataset.motion === "on") {
    frameId = requestAnimationFrame(renderMotion);
  }
}

function updatePreference() {
  const enabled = !paused && !reduceMotion.matches;
  page.dataset.motion = enabled ? "on" : "off";
  toggle.hidden = reduceMotion.matches;
  toggle.setAttribute("aria-pressed", String(enabled));
  toggle.title = enabled ? "Pause motion" : "Resume motion";

  if (enabled) {
    requestMotion();
  } else {
    cancelAnimationFrame(frameId);
    frameId = 0;
    pointer = undefined;
  }
}

toggle.addEventListener("click", () => {
  paused = !paused;
  updatePreference();
});
reduceMotion.addEventListener("change", updatePreference);

hero.addEventListener("pointermove", (event) => {
  if (event.pointerType === "touch" || page.dataset.motion !== "on") return;
  pointer = { x: event.clientX, y: event.clientY };
  requestMotion();
}, { passive: true });
hero.addEventListener("pointerleave", () => {
  pointer = undefined;
  requestMotion();
}, { passive: true });
window.addEventListener("scroll", requestMotion, { passive: true });
window.addEventListener("resize", requestMotion, { passive: true });
new ResizeObserver(requestMotion).observe(document.querySelector("main"));

const entranceObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (entry.target === hero) {
      heroVisible = entry.isIntersecting;
      hero.dataset.inView = String(heroVisible);
      requestMotion();
    } else if (entry.isIntersecting) {
      entry.target.classList.add("motion-revealed");
      entranceObserver.unobserve(entry.target);
    }
  }
}, { rootMargin: "0px 0px 6% 0px", threshold: 0.03 });

entranceObserver.observe(hero);
document.querySelectorAll("[data-reveal]").forEach((element) => entranceObserver.observe(element));
updatePreference();

export function revealAmount(element, amount, format) {
  const final = format(amount);
  if (page.dataset.motion !== "on" || amount === 0) {
    element.textContent = final;
    return;
  }

  const readable = document.createElement("span");
  readable.className = "sr-only";
  readable.textContent = final;

  const visual = document.createElement("span");
  visual.dataset.counting = "";
  visual.setAttribute("aria-hidden", "true");
  visual.textContent = format(0);
  element.replaceChildren(readable, visual);

  const start = performance.now();
  function draw(now) {
    if (!visual.isConnected) return;
    const progress = fraction((now - start) / 580);
    if (progress === 1 || page.dataset.motion !== "on" || element.closest("[hidden]")) {
      visual.textContent = final;
      delete visual.dataset.counting;
      return;
    }

    const eased = 1 - (1 - progress) ** 3;
    visual.textContent = format(Math.round(amount * eased));
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
