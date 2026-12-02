/**
 * Hackish / Matrix-style text effects for produktor.io (Anime.js v4.5 scrambleText).
 *
 * Never mutate React-owned heading structure — animate overlay clones, then discard.
 */
import {
  animate,
  onScroll,
  scrambleText,
} from "./vendor/anime.esm.min.js";

const DONE = "data-fx-done";
const BOUND = "data-fx-bound";

/** Matrix / terminal glyph soup (katakana + hex + blocks + symbols). */
const MATRIX_CHARS =
  "01アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン░▒▓█▀▄■#%@$*<>/\\|";

const HACK_CHARS = "0-9A-F░▒▓█#%@&*<>/\\|+-=";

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

/**
 * Overlay clone over `el`. Optionally flatten to plain text for scrambleText
 * (preserves React HTML on the real node).
 */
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
  clone.classList.add("fx-overlay-clone", "fx-matrix");
  if (plainText) clone.textContent = plain;

  Object.assign(clone.style, {
    position: "absolute",
    left: `${rect.left - parentRect.left + parent.scrollLeft}px`,
    top: `${rect.top - parentRect.top + parent.scrollTop}px`,
    width: `${Math.max(rect.width, 4)}px`,
    margin: "0",
    zIndex: "2",
    pointerEvents: "none",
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

function runScramble(clone, { text, chars, revealRate, settleDuration, from, duration }) {
  return animate(clone, {
    innerHTML: scrambleText({
      text,
      chars: chars || MATRIX_CHARS,
      cursor: "█",
      revealRate: revealRate ?? 48,
      settleDuration: settleDuration ?? 420,
      settleRate: 36,
      from: from || "start",
      perturbation: 0.85,
    }),
    duration: duration ?? Math.max(900, Math.ceil((text?.length || 24) * 28)),
    ease: "linear",
  });
}

/** Hero: Matrix scramble → settle into real branded HTML. */
function heroScramble(h1) {
  if (!h1 || isDone(h1, "hero")) return;

  withOverlayClone(
    h1,
    (clone, done, plain) => {
      const finish = () => {
        done();
        markDone(h1, "hero");
        underlineSweep(h1);
      };

      runScramble(clone, {
        text: plain,
        chars: MATRIX_CHARS,
        revealRate: 42,
        settleDuration: 520,
        from: "center",
        duration: 1400,
      })
        .then(finish)
        .catch(finish);

      setTimeout(() => {
        if (!isDone(h1, "hero")) finish();
      }, 2800);
    },
    { plainText: true },
  );
}

/** Section h2: denser scramble on scroll enter. */
function headingScramble(h2) {
  if (!h2 || isDone(h2, "mask")) return;

  onceInView(h2, () => {
    if (isDone(h2, "mask") || !h2.isConnected) return;

    withOverlayClone(
      h2,
      (clone, done, plain) => {
        const finish = () => {
          done();
          markDone(h2, "mask");
          underlineSweep(h2);
        };

        runScramble(clone, {
          text: plain,
          chars: MATRIX_CHARS,
          revealRate: 56,
          settleDuration: 380,
          from: "start",
          duration: 1100,
        })
          .then(finish)
          .catch(finish);

        setTimeout(() => {
          if (!isDone(h2, "mask")) finish();
        }, 2200);
      },
      { plainText: true },
    );
  });
}

/** Kicker labels: hex/block scramble (very hackish). */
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

        runScramble(clone, {
          text: plain,
          chars: HACK_CHARS,
          revealRate: 70,
          settleDuration: 280,
          from: "start",
          duration: 780,
        })
          .then(finish)
          .catch(finish);

        setTimeout(() => {
          if (!isDone(label, "decode")) finish();
        }, 1600);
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

/** Stats: scramble garbage → count-up → final. */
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

        const scramble = runScramble(clone, {
          text: finalText,
          chars: "0-9░▒▓█#%",
          revealRate: 90,
          settleDuration: 200,
          duration: 500,
        });

        scramble
          .then(() => {
            const state = { n: 0 };
            return animate(state, {
              n: parsed.value,
              duration: 900,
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
            });
          })
          .then(finish)
          .catch(finish);

        setTimeout(() => {
          if (!isDone(valueEl, "count")) finish();
        }, 2200);
      },
      { plainText: true },
    );
  });
}

/** Lead paragraph under hero: soft matrix drip. */
function leadScramble(lead) {
  if (!lead || isDone(lead, "lead")) return;
  const text = (lead.textContent || "").trim();
  if (text.length < 40) return;

  onceInView(lead, () => {
    if (isDone(lead, "lead") || !lead.isConnected) return;

    withOverlayClone(
      lead,
      (clone, done, plain) => {
        const finish = () => {
          done();
          markDone(lead, "lead");
        };

        runScramble(clone, {
          text: plain,
          chars: "braille",
          revealRate: 80,
          settleDuration: 300,
          from: "start",
          duration: 1600,
        })
          .then(finish)
          .catch(finish);

        setTimeout(() => {
          if (!isDone(lead, "lead")) finish();
        }, 2800);
      },
      { plainText: true },
    );
  });
}

function scrollDrift(h2) {
  if (!h2 || isDone(h2, "drift")) return;
  markDone(h2, "drift");

  onceInView(h2, () => {
    if (!h2.isConnected) return;
    withOverlayClone(
      h2,
      (clone, done, plain) => {
        // Second-pass glitch scramble while in view.
        runScramble(clone, {
          text: plain,
          chars: "blocks",
          revealRate: 100,
          settleDuration: 220,
          from: "end",
          duration: 700,
        })
          .then(done)
          .catch(done);
        setTimeout(done, 1400);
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
      duration: 560,
      ease: "out(3)",
      delay: 60,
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
  if (hero) heroScramble(hero);

  // First substantial paragraph after hero h1.
  const lead = hero?.parentElement?.querySelector("p");
  if (lead) leadScramble(lead);

  main.querySelectorAll("section h2").forEach((h2) => {
    if (h2.getAttribute(BOUND)) return;
    h2.setAttribute(BOUND, "1");
    headingScramble(h2);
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

  ["#how-it-works h2", "#pricing h2"].forEach((sel) => {
    const h2 = main.querySelector(sel);
    if (h2 && !isDone(h2, "drift")) scrollDrift(h2);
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
        .querySelectorAll("main h1, main h2, main p, .fx-kicker-label, .fx-stat-value")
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
