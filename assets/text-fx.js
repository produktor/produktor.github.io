/**
 * Sovereign cipher & editorial text choreography for produktor.io (Anime.js v4.5).
 *
 * Design principles:
 * - 100% brand palette: ink #0a0a0a · navy #143a6f · mustard #f2c849 · cream #faf5ea
 * - Zero React DOM mutation: all animations run on ref-counted overlay clones,
 *   preserving <br>, brutalist chips, borders, and links with zero layout shift.
 * - Fluid hierarchy: smooth mask-rise on carrier words + deterministic hex/block-cursor
 *   cipher lock on highlighted tokens, kickers, and monospace endpoints.
 */
import {
  animate,
  scrambleText,
  splitText,
  stagger,
} from "./vendor/anime.esm.min.js";

const DONE = "data-fx-done";
const BOUND = "data-fx-bound";

/** Deterministic cipher alphabets — clean geometric proportions, zero katakana/blocks. */
const CIPHER_UPPER = "0123456789ABCDEF#/:+";
const CIPHER_MONO = "0123456789abcdef.:/-";

const activeCleanups = new Set();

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

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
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

/** Detect background surface so cursor/cipher cells stay strictly in-palette & high-contrast. */
function detectTone(el) {
  let cur = el;
  while (cur && cur !== document.body) {
    const cls = typeof cur.className === "string" ? cur.className : "";
    if (cls.includes("bg-[#f2c849]")) return "fx-on-mustard";
    if (cls.includes("bg-[#143a6f]") || cls.includes("bg-[#0a0a0a]")) {
      return "fx-on-navy";
    }
    cur = cur.parentElement;
  }
  return "";
}

function lockParentPosition(parent) {
  const count = (Number(parent.dataset.fxPosLocks) || 0) + 1;
  parent.dataset.fxPosLocks = String(count);
  if (count === 1 && getComputedStyle(parent).position === "static") {
    parent.dataset.fxWasStatic = "1";
    parent.style.position = "relative";
  }
}

function unlockParentPosition(parent) {
  if (!parent || !parent.dataset) return;
  const next = Math.max(0, (Number(parent.dataset.fxPosLocks) || 1) - 1);
  if (next === 0) {
    delete parent.dataset.fxPosLocks;
    if (parent.dataset.fxWasStatic === "1") {
      parent.style.position = "";
      delete parent.dataset.fxWasStatic;
    }
  } else {
    parent.dataset.fxPosLocks = String(next);
  }
}

/**
 * Mount a pixel-aligned clone over `el` without touching React-owned children.
 * Ref-counts parent positioning so concurrent sibling overlays never jump.
 */
function withOverlayClone(el, fn, { lockWidth = true } = {}) {
  const parent = el.parentElement;
  if (!parent || !el.isConnected) return () => {};

  lockParentPosition(parent);

  const rect = el.getBoundingClientRect();
  const parentRect = parent.getBoundingClientRect();
  const computed = getComputedStyle(el);

  const clone = el.cloneNode(true);
  clone.setAttribute("aria-hidden", "true");
  clone.removeAttribute("id");
  clone.removeAttribute(DONE);
  clone.removeAttribute(BOUND);
  clone.classList.add("fx-overlay-clone");

  const tone = detectTone(el);
  if (tone) clone.classList.add(tone);

  Object.assign(clone.style, {
    position: "absolute",
    left: `${rect.left - parentRect.left + parent.scrollLeft}px`,
    top: `${rect.top - parentRect.top + parent.scrollTop}px`,
    width: lockWidth ? `${Math.ceil(rect.width) + 1}px` : "auto",
    minWidth: `${Math.ceil(rect.width)}px`,
    margin: "0",
    zIndex: "3",
    pointerEvents: "none",
    color: computed.color,
    visibility: "hidden",
  });

  // Lock inline-block highlight chips inside the clone to their exact measured widths.
  const origChips = el.querySelectorAll("span.inline-block");
  const cloneChips = clone.querySelectorAll("span.inline-block");
  origChips.forEach((orig, idx) => {
    const target = cloneChips[idx];
    if (!target) return;
    const w = Math.ceil(orig.getBoundingClientRect().width);
    if (w > 0) target.style.minWidth = `${w}px`;
    const chipTone = detectTone(orig);
    if (chipTone) target.classList.add(chipTone);
  });

  parent.appendChild(clone);

  let cleaned = false;
  const activationFrame = requestAnimationFrame(() => {
    if (cleaned) return;
    clone.style.visibility = "visible";
    el.style.opacity = "0";
  });

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    cancelAnimationFrame(activationFrame);
    activeCleanups.delete(cleanup);
    el.style.opacity = "";
    clone.remove();
    unlockParentPosition(parent);
  };

  activeCleanups.add(cleanup);

  try {
    fn(clone, cleanup, rect);
  } catch (err) {
    cleanup();
    console.warn("[produktor text-fx] overlay", err);
  }

  return cleanup;
}

function flushAllOverlays() {
  for (const cleanup of [...activeCleanups]) {
    cleanup();
  }
}

const viewCallbacks = new Map();
let sharedObserver = null;

function ensureViewObserver() {
  if (sharedObserver) return sharedObserver;
  sharedObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const cb = viewCallbacks.get(entry.target);
        if (cb) {
          viewCallbacks.delete(entry.target);
          sharedObserver.unobserve(entry.target);
          cb();
        }
      }
    },
    // Start before the element reaches the viewport. The reveal should be
    // underway when users arrive, never leave readable content waiting.
    { rootMargin: "0px 0px 28% 0px", threshold: 0 },
  );
  return sharedObserver;
}

function resetViewObserver() {
  if (sharedObserver) {
    sharedObserver.disconnect();
    sharedObserver = null;
  }
  viewCallbacks.clear();
}

function onceInView(el, run) {
  let fired = false;
  const fire = () => {
    if (fired) return;
    fired = true;
    run();
  };

  const rect = el.getBoundingClientRect();
  const vh = window.innerHeight || document.documentElement.clientHeight;
  if (rect.height > 0 && rect.top < vh * 1.28 && rect.bottom > 0) {
    requestAnimationFrame(fire);
    return;
  }

  const obs = ensureViewObserver();
  viewCallbacks.set(el, fire);
  obs.observe(el);
}

/**
 * Fluid terminal block-cursor cipher stream powered by Anime.js `animate()`.
 * - Keeps character count constant (unreached suffix stays invisible in `.fx-ghost-cell`),
 *   preventing any line-wrap or box-width jitter.
 * - Uses phase-shifted deterministic hex stepping (~24fps) instead of chaotic random noise.
 */
function cipherStream(
  target,
  {
    duration = 640,
    delay = 0,
    ease = "out(3)",
    alphabet = CIPHER_UPPER,
    tailSize,
  } = {},
) {
  const text = target.textContent || "";
  const len = text.length;
  if (!len) return Promise.resolve();

  const tail = tailSize ?? Math.min(4, Math.max(2, Math.ceil(len * 0.24)));
  const totalSpan = len + tail;
  const state = { p: 0 };

  return new Promise((resolve) => {
    animate(state, {
      p: 1,
      duration,
      delay,
      ease,
      onUpdate: () => {
        const wave = state.p * totalSpan;
        if (wave <= 0.02) return;

        const cursorIdx = Math.floor(wave);
        const locked = Math.min(len, Math.max(0, Math.floor(wave - tail)));
        const head = Math.min(len, Math.max(locked, cursorIdx + 1));
        const step = (performance.now() / 42) | 0;

        let html = locked > 0 ? escapeHtml(text.slice(0, locked)) : "";

        for (let i = locked; i < head; i++) {
          const ch = text[i];
          const isSpace = ch === " " || ch === "\u00a0";
          if (i === cursorIdx && cursorIdx < len) {
            const curGlyph = isSpace
              ? "&nbsp;"
              : escapeHtml(alphabet[(i * 7 + step * 3) % alphabet.length]);
            html += `<span class="fx-cursor-cell">${curGlyph}</span>`;
          } else if (isSpace || ch === "·" || ch === "—") {
            html += escapeHtml(ch);
          } else {
            const glyph = escapeHtml(
              alphabet[(i * 11 + step * 3) % alphabet.length],
            );
            html += `<span class="fx-cipher-cell">${glyph}</span>`;
          }
        }

        if (head < len) {
          html += `<span class="fx-ghost-cell">${escapeHtml(text.slice(head))}</span>`;
        }

        target.innerHTML = html;
      },
      onComplete: () => {
        target.textContent = text;
        resolve();
      },
    });
  });
}

/**
 * Wrap direct non-empty text nodes of `clone` in `.fx-plain-seg` while keeping
 * leading/trailing spaces, `<br>`, highlight chips, and `<a>` untouched.
 */
function wrapPlainTextNodes(clone) {
  const segs = [];
  const children = [...clone.childNodes];
  for (const node of children) {
    if (node.nodeType !== 3) continue;
    const raw = node.nodeValue || "";
    const match = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!match || !match[2]) continue;

    const [, lead, core, trail] = match;
    const frag = document.createDocumentFragment();
    if (lead) frag.appendChild(document.createTextNode(lead));
    const span = document.createElement("span");
    span.className = "fx-plain-seg";
    span.textContent = core;
    frag.appendChild(span);
    if (trail) frag.appendChild(document.createTextNode(trail));
    node.parentNode.replaceChild(frag, node);
    segs.push(span);
  }
  return segs;
}

/**
 * Hybrid heading reveal (Hero `h1` & Section `h2`s):
 * - Plain words glide smoothly upward out of padded clip masks (`splitText`).
 * - Highlight chips (`span.inline-block`) wipe open (`clipPath`) while their
 *   text decodes via `cipherStream` with a palette-matched block cursor.
 * - Inline links (`Company Brain`) decode via `cipherStream` in reading order.
 */
function animateRichHeading(heading, { isHero = false, baseDelay = 0 } = {}) {
  const kind = isHero ? "hero" : "mask";
  if (!heading || isDone(heading, kind)) return;

  withOverlayClone(heading, (clone, done) => {
    const splits = [];
    const promises = [];

    const plainSegs = wrapPlainTextNodes(clone);
    const words = [];
    for (const seg of plainSegs) {
      try {
        const sp = splitText(seg, {
          words: { wrap: "clip" },
          accessible: false,
        });
        splits.push(sp);
        if (sp.words?.length) words.push(...sp.words);
      } catch (_) {
        /* fallback: leave seg visible */
      }
    }

    if (words.length) {
      words.forEach((w) => {
        w.style.opacity = "0";
        w.style.transform = "translateY(106%)";
      });
      promises.push(
        animate(words, {
          y: ["106%", "0%"],
          opacity: [0, 1],
          duration: isHero ? 560 : 500,
          ease: "out(4)",
          delay: stagger(isHero ? 24 : 18, { start: baseDelay }),
        }),
      );
    }

    const tokens = [...clone.querySelectorAll("span.inline-block, a")];
    tokens.forEach((token, idx) => {
      const tokenDelay = baseDelay + (isHero ? 55 + idx * 105 : 30 + idx * 80);
      const isChip = token.matches("span.inline-block");

      if (isChip) {
        token.style.clipPath = "inset(0 100% 0 0)";
        promises.push(
          animate(token, {
            clipPath: ["inset(0 100% 0 0)", "inset(0 0% 0 0)"],
            duration: 420,
            delay: tokenDelay,
            ease: "out(4)",
          }),
        );
      }

      promises.push(
        cipherStream(token, {
          duration: isHero ? 560 : 500,
          delay: tokenDelay + (isChip ? 20 : 0),
          ease: "out(3)",
        }),
      );
    });

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      splits.forEach(safeRevert);
      done();
      markDone(heading, kind);
      underlineSweep(heading);
    };

    Promise.allSettled(promises).then(finish);
    setTimeout(finish, isHero ? 1700 : 1300);
  });
}

/**
 * Hero right server rack (`stack.pro-dukt.de` + `font-mono` endpoints + telemetry):
 * Uses Anime.js `scrambleText` with `override: "·"` so fixed-width hostnames
 * resolve like live SSH/DNS handshakes on boot.
 */
function animateHeroRack(heroSection) {
  if (!heroSection || isDone(heroSection, "rack")) return;
  markDone(heroSection, "rack");

  const monoSpans = [...heroSection.querySelectorAll(".font-mono")];
  monoSpans.forEach((span, idx) => {
    const text = (span.textContent || "").trim();
    if (!text) return;

    withOverlayClone(span, (clone, done) => {
      clone.style.whiteSpace = "nowrap";
      const finish = () => done();

      animate(clone, {
        innerHTML: scrambleText({
          text,
          chars: CIPHER_MONO,
          override: "·",
          cursor: "▌",
          settleDuration: 220,
          settleRate: 24,
          ease: "out(2)",
        }),
        duration: 640,
        delay: 200 + idx * 95,
      })
        .then(finish)
        .catch(finish);

      setTimeout(finish, 1800);
    });
  });

  // Telemetry bar (`CPU 12%`, `MEM 4.2 GB`, `VER v3.2.1`)
  const telemetryGrid = heroSection.querySelector(".grid.grid-cols-3");
  if (telemetryGrid) {
    const cells = [...telemetryGrid.querySelectorAll(":scope > div")];
    cells.forEach((cell, idx) => {
      const valSpan = cell.querySelectorAll("span")[1];
      if (!valSpan) return;
      const raw = (valSpan.textContent || "").trim();
      if (!raw) return;

      withOverlayClone(valSpan, (clone, done) => {
        clone.style.whiteSpace = "nowrap";
        animate(clone, {
          innerHTML: scrambleText({
            text: raw,
            chars: "0123456789.vGB%",
            override: "·",
            cursor: "_",
            settleDuration: 180,
            settleRate: 24,
            ease: "out(2)",
          }),
          duration: 520,
          delay: 520 + idx * 80,
        })
          .then(done)
          .catch(done);

        setTimeout(done, 1600);
      });
    });
  }
}

/** Kicker row: crisp badge pop + terminal block-cursor cipher stream. */
function bindKicker(label, { immediate = false } = {}) {
  if (!label || isDone(label, "decode")) return;
  const original = (label.textContent || "").trim();
  if (!original) return;

  label.classList.add("fx-kicker-label");

  const play = () => {
    if (isDone(label, "decode") || !label.isConnected) return;

    const badge = label.previousElementSibling;
    if (badge && badge.tagName === "SPAN") {
      animate(badge, {
        scale: [0.88, 1],
        duration: 360,
        ease: "out(3)",
        onComplete: () => {
          badge.style.transform = "";
        },
      });
    }

    withOverlayClone(label, (clone, done) => {
      clone.style.whiteSpace = "nowrap";
      const finish = () => {
        done();
        markDone(label, "decode");
      };

      cipherStream(clone, {
        duration: Math.min(720, Math.max(460, original.length * 24)),
        ease: "out(3)",
      })
        .then(finish)
        .catch(finish);

      setTimeout(finish, 1400);
    });
  };

  if (immediate) {
    play();
  } else {
    onceInView(label, play);
  }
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

/** Trust-strip stats: smooth count-up for numbers, cipher lock for region codes (`DE`, `EU`). */
function bindStat(valueEl) {
  if (!valueEl || isDone(valueEl, "count")) return;
  const finalText = (valueEl.textContent || "").trim();
  if (!finalText) return;

  const parsed = parseStat(finalText);
  valueEl.classList.add("fx-stat-value");

  onceInView(valueEl, () => {
    if (isDone(valueEl, "count") || !valueEl.isConnected) return;

    withOverlayClone(valueEl, (clone, done) => {
      const finish = () => {
        done();
        markDone(valueEl, "count");
      };

      if (parsed) {
        const state = { n: 0 };
        animate(state, {
          n: parsed.value,
          duration: 920,
          ease: "out(4)",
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
      } else if (finalText.length <= 6) {
        cipherStream(clone, {
          duration: 500,
          ease: "out(3)",
          tailSize: 2,
        })
          .then(finish)
          .catch(finish);
      } else {
        finish();
      }

      setTimeout(finish, 1600);
    });
  });
}

/** Module spec header tags (`MODULE · 01` .. `MODULE · 06`) resolve softly on scroll. */
function bindModuleTag(tagEl) {
  if (!tagEl || isDone(tagEl, "modtag")) return;
  const text = (tagEl.textContent || "").trim();
  if (!text) return;

  onceInView(tagEl, () => {
    if (isDone(tagEl, "modtag") || !tagEl.isConnected) return;

    withOverlayClone(tagEl, (clone, done) => {
      clone.style.whiteSpace = "nowrap";
      const finish = () => {
        done();
        markDone(tagEl, "modtag");
      };

      animate(clone, {
        innerHTML: scrambleText({
          text,
          chars: "0123456789ABCDEF· ",
          override: "",
          cursor: "▌",
          settleDuration: 180,
          settleRate: 24,
          ease: "out(2)",
        }),
        duration: 500,
      })
        .then(finish)
        .catch(finish);

      setTimeout(finish, 1200);
    });
  });
}

/** Subtle mustard accent sweep along the bottom of navy highlight chips. */
function underlineSweep(heading) {
  if (!heading || !heading.isConnected) return;
  const chips = heading.querySelectorAll("span.inline-block.bg-\\[\\#143a6f\\]");
  chips.forEach((chip) => {
    if (chip.dataset.fxUnderline) return;
    chip.dataset.fxUnderline = "1";
    chip.classList.add("fx-underline-sweep");
    animate(chip, {
      backgroundSize: ["0% 0.14em", "100% 0.14em"],
      duration: 520,
      ease: "out(4)",
      delay: 40,
    });
  });
}

function collectKickers(scope) {
  const labels = [];
  scope.querySelectorAll(".inline-flex.items-center.gap-3").forEach((row) => {
    if (row.closest("nav, header, footer, form, button, a")) return;
    const label = row.querySelector(
      "span.text-\\[11px\\], span.sm\\:text-xs, span.uppercase, .pk-team__kicker span:last-child",
    );
    const candidate = label || row.children[1];
    if (!candidate || candidate.tagName !== "SPAN") return;
    const text = (candidate.textContent || "").trim();
    if (text.length < 2 || text.length > 52) return;
    labels.push(candidate);
  });
  return labels;
}

function collectStats(scope) {
  const values = [];
  scope
    .querySelectorAll(
      ".font-black.text-2xl, .font-black.text-3xl, .font-black.sm\\:text-3xl",
    )
    .forEach((el) => {
      if (el.closest("nav, header, footer, form, h1, h2, h3, article")) return;
      const raw = (el.textContent || "").trim();
      if (!raw || raw.length > 8) return;
      values.push(el);
    });
  return values;
}

function collectModuleTags(scope) {
  const tags = [];
  scope.querySelectorAll("#products article span").forEach((el) => {
    const t = (el.textContent || "").trim();
    if (/^(MODULE|MODUL)\s*·\s*\d+/i.test(t)) tags.push(el);
  });
  return tags;
}

/** Wire unbound elements across `document.body` (covers `#root` + `#team` + async cards). */
function wireAll() {
  const main = document.querySelector("main");
  const hero = main?.querySelector("h1");
  const heroSection = hero?.closest("section");

  if (hero && !hero.getAttribute(BOUND)) {
    hero.setAttribute(BOUND, "1");
    const heroKicker = heroSection ? collectKickers(heroSection)[0] : null;
    if (heroKicker && !heroKicker.getAttribute(BOUND)) {
      heroKicker.setAttribute(BOUND, "1");
      bindKicker(heroKicker, { immediate: true });
    }
    animateRichHeading(hero, { isHero: true, baseDelay: 0 });
    if (heroSection) animateHeroRack(heroSection);
  }

  document.querySelectorAll("section h2").forEach((h2) => {
    if (h2.getAttribute(BOUND)) return;
    h2.setAttribute(BOUND, "1");
    onceInView(h2, () => {
      if (!h2.isConnected) return;
      animateRichHeading(h2, { isHero: false, baseDelay: 0 });
    });
  });

  collectKickers(document.body).forEach((label) => {
    if (label.getAttribute(BOUND)) return;
    label.setAttribute(BOUND, "1");
    bindKicker(label);
  });

  if (main) {
    collectStats(main).forEach((el) => {
      if (el.getAttribute(BOUND)) return;
      el.setAttribute(BOUND, "1");
      bindStat(el);
    });

    collectModuleTags(main).forEach((el) => {
      if (el.getAttribute(BOUND)) return;
      el.setAttribute(BOUND, "1");
      bindModuleTag(el);
    });
  }
}

function clearFxMarks() {
  flushAllOverlays();
  resetViewObserver();
  document.querySelectorAll(`[${DONE}], [${BOUND}]`).forEach((el) => {
    el.removeAttribute(DONE);
    el.removeAttribute(BOUND);
    el.style.opacity = "";
    delete el.dataset.fxUnderline;
    el.classList.remove("fx-underline-sweep");
  });
}

/** Subtle hover micro-cipher on nav items & monospace endpoints (fine pointer only). */
function installHoverCipher() {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  const cooldownUntil = new WeakMap();

  document.addEventListener(
    "mouseover",
    (ev) => {
      const target = ev.target?.closest?.("header nav a, main .font-mono");
      if (
        !target ||
        target.style.opacity === "0" ||
        target.closest(".fx-overlay-clone")
      ) {
        return;
      }
      if (ev.relatedTarget && target.contains(ev.relatedTarget)) return;

      const now = performance.now();
      if ((cooldownUntil.get(target) || 0) > now) return;
      cooldownUntil.set(target, now + 900);

      const text = (target.textContent || "").trim();
      if (text.length < 3 || text.length > 28) return;

      const isMono = target.classList.contains("font-mono");
      withOverlayClone(target, (clone, done) => {
        clone.style.whiteSpace = "nowrap";
        if (isMono) {
          animate(clone, {
            innerHTML: scrambleText({
              text,
              chars: CIPHER_MONO,
              override: false,
              cursor: "▌",
              settleDuration: 150,
              settleRate: 26,
              ease: "out(2)",
            }),
            duration: 360,
          })
            .then(done)
            .catch(done);
        } else {
          cipherStream(clone, {
            duration: 340,
            ease: "out(3)",
            tailSize: 2,
          })
            .then(done)
            .catch(done);
        }
        setTimeout(done, 600);
      });
    },
    { passive: true },
  );
}

function watchMutationsAndLang() {
  let addTimer = null;
  let rearming = false;

  // Incremental wiring for async sections (`team.js`, `products-extra.js`) without resetting done items.
  const incremental = new MutationObserver((records) => {
    if (rearming) return;
    let sawElement = false;
    for (const rec of records) {
      for (const node of rec.addedNodes) {
        if (node.nodeType === 1 && !node.classList?.contains("fx-overlay-clone")) {
          sawElement = true;
          break;
        }
      }
      if (sawElement) break;
    }
    if (!sawElement) return;
    clearTimeout(addTimer);
    addTimer = setTimeout(wireAll, 90);
  });

  incremental.observe(document.body, { childList: true, subtree: true });

  const triggerRearm = () => {
    rearming = true;
    flushAllOverlays();
    setTimeout(() => {
      clearFxMarks();
      wireAll();
      setTimeout(() => {
        rearming = false;
      }, 400);
    }, 220);
  };

  if (typeof window.pkOnLanguageChange === "function") {
    window.pkOnLanguageChange(triggerRearm);
  }

  // Flush overlays immediately before React processes EN/DE click.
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
      flushAllOverlays();
      if (typeof window.pkOnLanguageChange !== "function") {
        triggerRearm();
      }
    },
    true,
  );
}

function whenDocumentVisible() {
  if (!document.hidden) return Promise.resolve();
  return new Promise((resolve) => {
    const onVis = () => {
      if (!document.hidden) {
        document.removeEventListener("visibilitychange", onVis);
        resolve();
      }
    };
    document.addEventListener("visibilitychange", onVis);
  });
}

async function boot() {
  if (prefersReducedMotion()) {
    document.documentElement.classList.add("fx-reduced");
    return;
  }

  try {
    await waitFor("#root main, #root h1, #root section");
    await whenDocumentVisible();
    // Yield once for synchronous DOM patches without depending on animation
    // frames, which browsers may heavily throttle in background tabs.
    await new Promise((resolve) => setTimeout(resolve, 0));
    document.documentElement.classList.add("fx-ready");
    wireAll();
    watchMutationsAndLang();
    installHoverCipher();
  } catch (err) {
    flushAllOverlays();
    document.documentElement.classList.remove("fx-ready");
    console.warn("[produktor text-fx]", err);
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
