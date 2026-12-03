import {
  animate,
  scrambleText,
} from "./vendor/anime.esm.min.js";

const BOUND = "data-text-motion-bound";
const charSets = ["braille", "blocks", "numbers"];
const activeCleanups = new Set();
const pending = new Map();

function lockParent(parent) {
  const count = Number(parent.dataset.textMotionLocks || 0);
  if (count === 0 && getComputedStyle(parent).position === "static") {
    parent.dataset.textMotionStatic = "1";
    parent.style.position = "relative";
  }
  parent.dataset.textMotionLocks = String(count + 1);
}

function unlockParent(parent) {
  const count = Math.max(0, Number(parent.dataset.textMotionLocks || 1) - 1);
  if (count > 0) {
    parent.dataset.textMotionLocks = String(count);
    return;
  }

  delete parent.dataset.textMotionLocks;
  if (parent.dataset.textMotionStatic === "1") {
    parent.style.position = "";
    delete parent.dataset.textMotionStatic;
  }
}

function withOverlayClone(source, run) {
  const parent = source.parentElement;
  if (!parent || !source.isConnected) return;

  const sourceRect = source.getBoundingClientRect();
  const parentRect = parent.getBoundingClientRect();
  const clone = source.cloneNode(true);
  const originalVisibility = source.style.visibility;

  clone.removeAttribute("id");
  clone.removeAttribute(BOUND);
  clone.setAttribute("aria-hidden", "true");
  clone.classList.add("text-motion-clone");

  Object.assign(clone.style, {
    position: "absolute",
    left: `${sourceRect.left - parentRect.left + parent.scrollLeft}px`,
    top: `${sourceRect.top - parentRect.top + parent.scrollTop}px`,
    width: `${sourceRect.width}px`,
    minWidth: `${sourceRect.width}px`,
    margin: "0",
    visibility: "hidden",
    pointerEvents: "none",
    zIndex: "3",
  });

  lockParent(parent);
  parent.appendChild(clone);

  let active = false;
  let cleaned = false;

  const activate = () => {
    if (active || cleaned) return;
    active = true;
    clone.style.visibility = "visible";
    source.style.visibility = "hidden";
  };

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    activeCleanups.delete(cleanup);
    source.style.visibility = originalVisibility;
    clone.remove();
    unlockParent(parent);
  };

  activeCleanups.add(cleanup);

  try {
    run(clone, activate, cleanup);
  } catch (error) {
    cleanup();
    console.warn("[text-motion]", error);
  }
}

function animateHeading(source, chars) {
  withOverlayClone(source, (clone, activate, cleanup) => {
    animate(clone, {
      innerHTML: scrambleText({
        chars: chars,
      }),
      onUpdate: activate,
      onComplete: cleanup,
    });

    setTimeout(cleanup, 1800);
  });
}

const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      const animation = pending.get(entry.target);
      pending.delete(entry.target);
      animation?.();
    }
  },
  {
    rootMargin: "0px",
    threshold: 0.1,
  },
);

function playIfNear(source) {
  const rect = source.getBoundingClientRect();
  if (rect.bottom <= 0 || rect.top >= innerHeight * 0.95) return;

  observer.unobserve(source);
  const animation = pending.get(source);
  pending.delete(source);
  animation?.();
}

function scanPending() {
  for (const source of pending.keys()) playIfNear(source);
}

function bind(source, animation) {
  if (
    source.hasAttribute(BOUND) ||
    source.closest(".text-motion-clone") ||
    !source.textContent?.trim()
  ) {
    return;
  }

  source.setAttribute(BOUND, "1");
  pending.set(source, () => {
    if (source.isConnected) animation(source);
  });
  observer.observe(source);
  playIfNear(source);
}

function bindAll() {
  document
    .querySelectorAll("main h1, main h2, #team h2")
    .forEach((heading, index) =>
      bind(heading, (source) =>
        animateHeading(source, charSets[index % charSets.length]),
      ),
    );
}

function flush() {
  for (const cleanup of [...activeCleanups]) cleanup();
}

function boot() {
  bindAll();
  addEventListener("scroll", scanPending, { passive: true });

  const mutations = new MutationObserver((records) => {
    const hasContent = records.some((record) =>
      [...record.addedNodes].some(
        (node) =>
          node.nodeType === Node.ELEMENT_NODE &&
          !node.classList?.contains("text-motion-clone"),
      ),
    );
    if (hasContent) bindAll();
  });

  mutations.observe(document.body, { childList: true, subtree: true });

  document.addEventListener(
    "click",
    (event) => {
      const label = event.target?.closest("button")?.textContent?.trim();
      if (label === "EN" || label === "DE") flush();
    },
    true,
  );

  window.addEventListener("pagehide", flush);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}
