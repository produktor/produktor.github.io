(function () {
  // Hero rack and contact choices come from data/catalog.json,
  // generated from data/catalog.yaml.
  const ICONS = {
    crm: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="size-4 shrink-0" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/></svg>',
    chat: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="size-4 shrink-0" aria-hidden="true"><path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/></svg>',
    meet: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="size-4 shrink-0" aria-hidden="true"><path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg>',
    ai: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="size-4 shrink-0" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M2 12h3M19 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12"/></svg>',
    geo: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="size-4 shrink-0" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    ui: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="size-4 shrink-0" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>',
    service:
      '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="size-4 shrink-0" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.3 7 12 12l8.7-5M12 22V12"/></svg>',
  };

  const ARROW =
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="size-3.5 shrink-0" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';

  let catalog = null;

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
          !el.classList.contains("pk-rack__catalog") &&
          el.querySelectorAll("a").length >= 3,
      ) || null
    );
  }

  function renderCatalogRack(de) {
    const statusLabel = de ? "BEREIT" : "READY";
    const host = document.createElement("div");
    host.className = "pk-rack__catalog space-y-3";
    host.dataset.pkLang = de ? "de" : "en";
    host.innerHTML = (catalog.rack || [])
      .map(
        (slot) => `
        <a
          href="${slot.href}"
          aria-label="${slot.title} · ${slot.host}"
          class="pk-rack-slot group flex items-center justify-between gap-3 border-[3px] border-black ${slot.bg} px-3 py-2.5 shadow-[4px_4px_0_0_#0a0a0a] transition-all duration-100 hover:shadow-[2px_2px_0_0_#0a0a0a] hover:translate-x-[2px] hover:translate-y-[2px] cursor-pointer"
        >
          <div class="flex items-center gap-3 min-w-0">
            <span class="font-black text-[11px] sm:text-xs tracking-[0.14em] opacity-65 shrink-0">${slot.code}</span>
            ${ICONS[slot.icon] || ""}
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
      )
      .join("");
    return host;
  }

  function applyContactChoices(de) {
    if (!catalog?.contact) return;
    const choices = de ? catalog.contact.de : catalog.contact.en;
    const select = [...document.querySelectorAll("select")].find((el) =>
      [...el.options].some((opt) => /Full suite|Volle Suite|Stack CRM/.test(opt.textContent || "")),
    );
    if (!select || !choices?.length) return;
    const current = select.value;
    const same =
      select.options.length === choices.length &&
      [...select.options].every((opt, index) => opt.textContent === choices[index]);
    if (same) return;
    select.replaceChildren(
      ...choices.map((label) => {
        const option = document.createElement("option");
        option.value = label;
        option.textContent = label;
        return option;
      }),
    );
    if (choices.includes(current)) select.value = current;
  }

  function isPatched() {
    const list = findRackList();
    if (!list) return false;
    const rack = list.parentElement?.querySelector(".pk-rack__catalog");
    const lang = isGerman() ? "de" : "en";
    return Boolean(rack && rack.dataset.pkLang === lang && list.hidden);
  }

  function apply() {
    if (!catalog) return;
    const de = isGerman();
    applyContactChoices(de);
    const list = findRackList();
    if (!list) return;
    const lang = de ? "de" : "en";
    const existing = list.parentElement?.querySelector(".pk-rack__catalog, .pk-rack__extra");
    if (existing && existing.classList.contains("pk-rack__catalog") && existing.dataset.pkLang === lang && list.hidden) {
      return;
    }
    list.hidden = true;
    list.setAttribute("aria-hidden", "true");
    const next = renderCatalogRack(de);
    if (existing) existing.replaceWith(next);
    else list.insertAdjacentElement("afterend", next);
  }

  async function mount() {
    try {
      const res = await fetch("/data/catalog.json", { cache: "no-store" });
      if (!res.ok) throw new Error(`catalog.json ${res.status}`);
      catalog = await res.json();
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
