(function () {
  function isGerman() {
    return window.pkIsGerman ? window.pkIsGerman() : false;
  }

  function badgeHtml(darkSection) {
    const de = isGerman();
    const label = de
      ? "DSGVO Art. 28 · AVV für Auftragsverarbeitung"
      : "GDPR Art. 28 · AVV / data processing agreement";
    const cta = de ? "AVV ansehen" : "View AVV";
    const surface = darkSection
      ? "bg-[#faf5ea] text-[#0a0a0a] shadow-[4px_4px_0_0_#f2c849]"
      : "bg-[#143a6f] text-[#faf5ea] shadow-[4px_4px_0_0_#0a0a0a]";
    return `
      <div class="pk-avv-badge mt-8 border-[3px] border-black ${surface} px-4 py-3 flex flex-wrap items-center justify-between gap-3" data-pk-lang="${de ? "de" : "en"}">
        <span class="font-black uppercase tracking-[0.12em] text-[11px] sm:text-xs">${label}</span>
        <a href="/avv/" class="inline-flex items-center px-3 h-9 border-[3px] border-black bg-[#f2c849] text-[#0a0a0a] font-black uppercase text-[11px] tracking-[0.12em] no-underline">${cta}</a>
      </div>`;
  }

  function apply(section) {
    if (!section) return;
    const de = isGerman();
    const darkSection = section.id === "pricing";
    let host = section.querySelector(".pk-avv-badge-host");
    if (!host) {
      host = document.createElement("div");
      host.className = "pk-avv-badge-host max-w-7xl mx-auto px-5 sm:px-8 pb-4";
      const inner = section.querySelector(".max-w-7xl") || section.firstElementChild;
      if (inner) inner.insertAdjacentElement("afterend", host);
      else section.appendChild(host);
    }
    if (host.dataset.pkLang === (de ? "de" : "en") && host.querySelector(".pk-avv-badge")) return;
    host.innerHTML = badgeHtml(darkSection);
    host.dataset.pkLang = de ? "de" : "en";
  }

  function isSectionDone(section, lang) {
    if (!section) return true;
    const host = section.querySelector(".pk-avv-badge-host");
    return Boolean(host && host.dataset.pkLang === lang && host.querySelector(".pk-avv-badge"));
  }

  async function mount() {
    try {
      await new Promise((resolve, reject) => {
        const ready = () => document.getElementById("pricing") || document.getElementById("compare");
        if (ready()) {
          resolve();
          return;
        }
        const started = Date.now();
        const observer = new MutationObserver(() => {
          if (ready()) {
            observer.disconnect();
            resolve();
          } else if (Date.now() - started > 20000) {
            observer.disconnect();
            reject(new Error("avv-badge timeout"));
          }
        });
        observer.observe(document.documentElement, { childList: true, subtree: true });
      });

      const run = () => {
        apply(document.getElementById("pricing"));
        apply(document.getElementById("compare"));
      };
      const done = () => {
        const lang = isGerman() ? "de" : "en";
        const pricing = document.getElementById("pricing");
        const compare = document.getElementById("compare");
        return Boolean((pricing || compare) && isSectionDone(pricing, lang) && isSectionDone(compare, lang));
      };
      if (window.pkWatchPatch) window.pkWatchPatch(run, { done });
      else run();
      if (window.pkOnLanguageChange) window.pkOnLanguageChange(run);
    } catch (err) {
      console.warn("[produktor avv-badge]", err);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
