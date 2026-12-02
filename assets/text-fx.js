/**
 * Soft brand-palette text effects for produktor.io (Anime.js v4.5).
 * Overlay clones only — never mutate React-owned heading structure.
 *
 * Palette: ink #0a0a0a · navy #143a6f · mustard #f2c849 · cream #faf5ea
 */
import {
  animate,
  onScroll,
  scrambleText,
  splitText,
  stagger,
} from "./vendor/anime.esm.min.js";

const DONE = "data-fx-done";
const BOUND = "data-fx-bound";

/** Soft Latin scramble — no katakana / blocks / neon. */
const SOFT_CHARS = "uppercase";

function prefersReducedMotion() {
  return (
    typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function waitFor(selector, timeoutMs = 20000) {
  return new Promise((resolve, reject) => {
    const found = document.querySelector(selector);
    if (found) {
      resolve(found);
      return;
    }
    const started = Date.now();
    const observer = new MutationObserver(() => {
      const el = document.querySelector(selector);
      if (el) {
        observer.disconnect();
        resolve(el);
      } else if (Date.now() - started > timeoutMs) {
        observer.disconnect();
        reject(new Error(`timeout: ${selector}`));
      }
    });
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  });
}

function markDone(el, kind) {
  const prev = el.getAttribute(DONE) || "";
  const parts = new Set(prev.split("|").filter(Boolean));
  parts.add(kind || "1");
  el.setAttribute(DONE, [...parts].join("|"));
}

function isDone(el, kind) {
  const v = el.getAttribute(DONE);
  if (!v) return false;
  if (!kind) return true;
  return v.split("|").includes(kind);
}

function safeRevert(split) {
  try {
    if (split && typeof split.revert === "function") split.revert();
  } catch (_) {
    /* ignore */
  }
}

function withOverlayClone(el, fn, { plainText = false } = {}) {
  const parent = el.parentElement;
  if (!parent) return () => {};

  const prevPos = getComputedStyle(parent).position;
  if (prevPos === "static") parent.style.position = "relative";

  const rect = el.getBoundingClientRect();
  const parentRect = parent.getBoundingClientRect();
  const plain = (el.textContent || "").replace(/\s+/g, " ").trim();

  const clone = el.cloneNode(true);
  clone.setAttribute("aria-hidden", "true");
  clone.removeAttribute("id");
  clone.removeAttribute(DONE);
  clone.removeAttribute(BOUND);
  clone.classList.add("fx-overlay-clone");
  if (plainText) clone.textContent = plain;

  Object.assign(clone.style, {
    position: "absolute",
    left: `${rect.left - parentRect.left + parent.scrollLeft}px`,
    top: `${rect.top - parentRect.top + parent.scrollTop}px`,
    width: `${Math.max(rect.width, 4)}px`,
    margin: "0",
    zIndex: "2",
    pointerEvents: "none",
    color: getComputedStyle(el).color || "#0a0a0a",
  });

  el.style.opacity = "0";
  parent.appendChild(clone);

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    clone.remove();
    el.style.opacity = "";
    if (prevPos === "static") parent.style.position = "";
  };

  try {
    fn(clone, cleanup, plain);
  } catch (err) {
    cleanup();
    console.warn("[produktor text-fx] overlay", err);
  }

  return cleanup;
}

function onceInView(el, run, enter = "bottom-=40 top") {
  let fired = false;
  const fire = () => {
    if (fired) return;
    fired = true;
    run();
  };

  const rect = el.getBoundingClientRect();
  const vh = window.innerHeight || document.documentElement.clientHeight;
  if (rect.top < vh * 0.92 && rect.bottom > 0) {
    requestAnimationFrame(fire);
    return;
  }

  onScroll({
    target: el,
    enter,
    leave: "top bottom",
    repeat: false,
    onEnter: fire,
  });
}

function runSoftScramble(clone, { text, duration, revealRate, from }) {
  return animate(clone, {
    innerHTML: scrambleText({
      text,
      chars: SOFT_CHARS,
      cursor: "",
      revealRate: revealRate ?? 72,
      settleDuration: 220,
      settleRate: 48,
      from: from || "start",
      perturbation: 0.25,
    }),
    duration: duration ?? Math.max(700, Math.ceil((text?.length || 20) * 18)),
    ease: "linear",
  });
}

/** Hero: brief soft scramble, then branded HTML. */
function heroReveal(h1) {
  if (!h1 || isDone(h1, "hero")) return;

  withOverlayClone(
    h1,
    (clone, done, plain) => {
      const finish = () => {
        done();
        markDone(h1, "hero");
        underlineSweep(h1);
      };

      runSoftScramble(clone, {
        text: plain,
        revealRate: 64,
        from: "center",
        duration: 980,
      })
        .then(finish)
        .catch(finish);

      setTimeout(() => {
        if (!isDone(h1, "hero")) finish();
      }, 2000);
    },
    { plainText: true },
  );
}

/** Section h2: word mask-rise (no scramble). */
function maskRise(h2) {
  if (!h2 || isDone(h2, "mask")) return;

  onceInView(h2, () => {
    if (isDone(h2, "mask") || !h2.isConnected) return;

    withOverlayClone(h2, (clone, done) => {
      let split;
      try {
        split = splitText(clone, {
          words: { wrap: "clip" },
          accessible: false,
        });
      } catch (err) {
        console.warn("[produktor text-fx] h2 split", err);
        done();
        markDone(h2, "mask");
        return;
      }

      const words = split.words || [];
      if (!words.length) {
        safeRevert(split);
        done();
        markDone(h2, "mask");
        return;
      }

      const finish = () => {
        safeRevert(split);
        done();
        markDone(h2, "mask");
        underlineSweep(h2);
      };

      animate(words, {
        y: ["100%", "0%"],
        opacity: [0, 1],
        duration: 620,
        ease: "out(3)",
        delay: stagger(36),
      })
        .then(finish)
        .catch(finish);

      setTimeout(() => {
        if (!isDone(h2, "mask")) finish();
      }, 1800);
    });
  });
}

/** Kicker: light uppercase scramble. */
function decodeKicker(label) {
  if (!label || isDone(label, "decode")) return;
  const original = (label.textContent || "").trim();
  if (!original) return;

  label.classList.add("fx-kicker-label");

  onceInView(label, () => {
    if (isDone(label, "decode") || !label.isConnected) return;

    withOverlayClone(
      label,
      (clone, done, plain) => {
        const finish = () => {
          done();
          markDone(label, "decode");
        };

        runSoftScramble(clone, {
          text: plain,
          revealRate: 90,
          duration: 560,
        })
          .then(finish)
          .catch(finish);

        setTimeout(() => {
          if (!isDone(label, "decode")) finish();
        }, 1200);
      },
      { plainText: true },
    );
  });
}

function parseStat(text) {
  const raw = String(text || "").trim();
  const m = raw.match(/^([^0-9+-]*)([+-]?\d+(?:[.,]\d+)?)(.*)$/);
  if (!m) return null;
  const num = parseFloat(m[2].replace(",", "."));
  if (!Number.isFinite(num)) return null;
  return {
    prefix: m[1],
    value: num,
    suffix: m[3],
    decimals: /\.\d+/.test(m[2]) ? 1 : 0,
  };
}

/** Stats: clean count-up only. */
function statsCountUp(valueEl) {
  if (!valueEl || isDone(valueEl, "count")) return;
  const parsed = parseStat(valueEl.textContent);
  if (!parsed) return;

  valueEl.classList.add("fx-stat-value");
  const finalText = (valueEl.textContent || "").trim();

  onceInView(valueEl, () => {
    if (isDone(valueEl, "count") || !valueEl.isConnected) return;

    withOverlayClone(
      valueEl,
      (clone, done) => {
        const finish = () => {
          done();
          markDone(valueEl, "count");
        };

        const state = { n: 0 };
        animate(state, {
          n: parsed.value,
          duration: 1000,
          ease: "out(3)",
          onUpdate: () => {
            const n = parsed.decimals
              ? state.n.toFixed(parsed.decimals)
              : String(Math.round(state.n));
            clone.textContent = `${parsed.prefix}${n}${parsed.suffix}`;
          },
          onComplete: () => {
            clone.textContent = finalText;
          },
        })
          .then(finish)
          .catch(finish);

        setTimeout(() => {
          if (!isDone(valueEl, "count")) finish();
        }, 1800);
      },
      { plainText: true },
    );
  });
}

function underlineSweep(heading) {
  if (!heading || !heading.isConnected) return;
  const chips = heading.querySelectorAll(
    "span.inline-block.bg-\\[\\#143a6f\\], span.inline-block.bg-\\[\\#f2c849\\], span.bg-\\[\\#143a6f\\], span.bg-\\[\\#f2c849\\]",
  );
  chips.forEach((chip) => {
    if (chip.dataset.fxUnderline) return;
    chip.dataset.fxUnderline = "1";
    chip.classList.add("fx-underline-sweep");
    animate(chip, {
      backgroundSize: ["0% 0.18em", "100% 0.18em"],
      duration: 520,
      ease: "out(3)",
      delay: 40,
    });
  });
}

function collectKickers(root) {
  const labels = [];
  root.querySelectorAll(".inline-flex.items-center.gap-3").forEach((row) => {
    const label = row.querySelector(
      "span.text-\\[11px\\], span.sm\\:text-xs, span.uppercase",
    );
    if (!label) return;
    const text = (label.textContent || "").trim();
    if (text.length < 2 || text.length > 48) return;
    if (row.closest("nav, header, footer, form, button, a")) return;
    labels.push(label);
  });
  return labels;
}

function collectStats(root) {
  const values = [];
  root
    .querySelectorAll(
      ".font-black.text-2xl, .font-black.text-3xl, .font-black.sm\\:text-3xl",
    )
    .forEach((el) => {
      if (el.closest("nav, header, footer, form, h1, h2, h3")) return;
      if (!parseStat(el.textContent)) return;
      values.push(el);
    });
  return values;
}

function wireLanding(root) {
  const main = root.querySelector("main") || root;
  if (!main.querySelector("h1, section")) return;

  const hero = main.querySelector("h1");
  if (hero) heroReveal(hero);

  main.querySelectorAll("section h2").forEach((h2) => {
    if (h2.getAttribute(BOUND)) return;
    h2.setAttribute(BOUND, "1");
    maskRise(h2);
  });

  collectKickers(main).forEach((label) => {
    if (label.getAttribute(BOUND)) return;
    label.setAttribute(BOUND, "1");
    decodeKicker(label);
  });

  collectStats(main).forEach((el) => {
    if (el.getAttribute(BOUND)) return;
    el.setAttribute(BOUND, "1");
    statsCountUp(el);
  });
}

function clearFxMarks(root) {
  root.querySelectorAll(".fx-overlay-clone").forEach((n) => n.remove());
  root.querySelectorAll(`[${DONE}], [${BOUND}]`).forEach((el) => {
    el.removeAttribute(DONE);
    el.removeAttribute(BOUND);
    el.style.opacity = "";
    delete el.dataset.fxUnderline;
    el.classList.remove("fx-underline-sweep");
  });
}

function watchLanguage(root) {
  let timer = null;
  let armed = true;
  let quietUntil = 0;

  const soft = new MutationObserver((records) => {
    if (!armed || Date.now() < quietUntil) return;

    let remount = false;
    for (const rec of records) {
      if (rec.type !== "childList") continue;
      for (const node of rec.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.classList?.contains("fx-overlay-clone")) continue;
        if (
          node.matches?.("main, .min-h-screen") ||
          node.querySelector?.("main h1")
        ) {
          remount = true;
          break;
        }
      }
      if (remount) break;
    }
    if (!remount) return;

    clearTimeout(timer);
    timer = setTimeout(() => {
      armed = false;
      quietUntil = Date.now() + 1500;
      clearFxMarks(root);
      wireLanding(root);
      setTimeout(() => {
        armed = true;
      }, 1500);
    }, 250);
  });

  soft.observe(root, { childList: true, subtree: true });

  document.addEventListener(
    "click",
    (ev) => {
      const btn = ev.target?.closest?.("button, [role='button']");
      if (!btn) return;
      const label = (btn.textContent || "").trim().toUpperCase();
      const al = (btn.getAttribute("aria-label") || "").toLowerCase();
      const isLang =
        label === "EN" ||
        label === "DE" ||
        al === "english" ||
        al === "german" ||
        al === "englisch" ||
        al === "deutsch";
      if (!isLang) return;

      document.querySelectorAll(".fx-overlay-clone").forEach((n) => n.remove());
      document
        .querySelectorAll(
          "main h1, main h2, .fx-kicker-label, .fx-stat-value",
        )
        .forEach((el) => {
          el.style.opacity = "";
        });
      quietUntil = Date.now() + 500;
      setTimeout(() => {
        armed = false;
        clearFxMarks(root);
        wireLanding(root);
        setTimeout(() => {
          armed = true;
        }, 1500);
      }, 400);
    },
    true,
  );
}

async function boot() {
  if (prefersReducedMotion()) {
    document.documentElement.classList.add("fx-reduced");
    return;
  }

  try {
    await waitFor("#root main, #root h1, #root section");
    await new Promise((r) =>
      requestAnimationFrame(() => requestAnimationFrame(r)),
    );
    document.documentElement.classList.add("fx-ready");
    const root = document.querySelector("#root") || document.body;
    wireLanding(root);
    watchLanguage(root);
  } catch (err) {
    document.documentElement.classList.remove("fx-ready");
    console.warn("[produktor text-fx]", err);
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
