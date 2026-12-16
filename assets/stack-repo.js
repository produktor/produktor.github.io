(function () {
  const EXTRA_SLOTS = [
    {
      code: "04",
      href: "/modules/ai/",
      title: "Stack AI",
      host: "ai.produktor.io",
      bg: "bg-[#b6cdec] text-[#0a0a0a]",
      icon: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="size-4 shrink-0" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M2 12h3M19 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12"/></svg>',
    },
    {
      code: "05",
      href: "/modules/service/",
      title: "Stack Platform",
      host: "git.produktor.io",
      bg: "bg-[#efe6cf] text-[#0a0a0a]",
      icon: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="size-4 shrink-0" aria-hidden="true"><line x1="6" x2="6" y1="3" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg>',
    },
  ];

  const ARROW =
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="size-3.5 shrink-0" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';

  function isGerman() {
    return window.pkIsGerman ? window.pkIsGerman() : false;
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
      observer.observe(document.documentElement, { childList: true, subtree: true });
    });
  }

  function findRackList() {
    const heroSection = document.querySelector("#root main section");
    if (!heroSection) return null;
    const lists = [...heroSection.querySelectorAll(".space-y-3")];
    return (
      lists.find(
        (el) =>
          !el.classList.contains("pk-rack__extra") &&
          el.querySelectorAll("a").length >= 3,
      ) || null
    );
  }

  function renderExtraHost(de) {
    const statusLabel = de ? "BEREIT" : "READY";
    const host = document.createElement("div");
    host.className = "pk-rack__extra space-y-3 mt-3";
    host.dataset.pkLang = de ? "de" : "en";
    host.innerHTML = EXTRA_SLOTS.map(
      (slot) => `
        <a
          href="${slot.href}"
          aria-label="${slot.title} · ${slot.host}"
          class="pk-rack-slot group flex items-center justify-between gap-3 border-[3px] border-black ${slot.bg} px-3 py-2.5 shadow-[4px_4px_0_0_#0a0a0a] transition-all duration-100 hover:shadow-[2px_2px_0_0_#0a0a0a] hover:translate-x-[2px] hover:translate-y-[2px] cursor-pointer"
        >
          <div class="flex items-center gap-3 min-w-0">
            <span class="font-black text-[11px] sm:text-xs tracking-[0.14em] opacity-65 shrink-0">${slot.code}</span>
            ${slot.icon}
            <span class="font-black uppercase text-xs sm:text-sm tracking-tight truncate">${slot.title}</span>
          </div>
          <span class="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.14em] shrink-0">
            <span class="hidden sm:inline-flex items-center gap-1.5">
              <span class="pk-rack-led size-2 bg-current border border-black"></span>${statusLabel}
            </span>
            <span class="font-mono text-[10px] sm:text-[11px] tracking-[0.02em] normal-case opacity-90">${slot.host}</span>
            ${ARROW}
          </span>
        </a>`,
    ).join("");
    return host;
  }

  function isPatched() {
    const list = findRackList();
    if (!list) return false;
    const extra = list.parentElement?.querySelector(".pk-rack__extra");
    const lang = isGerman() ? "de" : "en";
    return Boolean(extra && extra.dataset.pkLang === lang);
  }

  function apply() {
    const list = findRackList();
    if (!list) return;
    const de = isGerman();
    const lang = de ? "de" : "en";
    const existing = list.parentElement?.querySelector(".pk-rack__extra");
    if (existing && existing.dataset.pkLang === lang) return;

    const next = renderExtraHost(de);
    if (existing) {
      existing.replaceWith(next);
    } else {
      list.insertAdjacentElement("afterend", next);
    }
  }

  async function mount() {
    try {
      await waitFor("#root main section");
      const run = () => apply();
      if (window.pkWatchPatch) {
        window.pkWatchPatch(run, { done: isPatched });
      } else {
        run();
      }
      if (window.pkOnLanguageChange) {
        window.pkOnLanguageChange(run);
      }
    } catch (err) {
      console.warn("[produktor stack-repo]", err);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
