(function () {
  const ROOT = document.getElementById("pk-privacy-root");
  let data = null;

  function preferredLang() {
    if (window.pkPreferredLanguage) return window.pkPreferredLanguage();
    try {
      for (const key of ["pk-lang", "i18nextLng", "pk-module-lang", "pk-imprint-lang"]) {
        const stored = localStorage.getItem(key);
        if (stored === "en" || stored === "de") return stored;
      }
    } catch (e) {}
    return "en";
  }

  function persistLang(lang) {
    if (window.pkPersistLanguage) window.pkPersistLanguage(lang);
    else document.documentElement.lang = lang;
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function setLangButtons(lang) {
    document.querySelectorAll(".pk-imprint__lang").forEach((btn) => {
      const on = btn.dataset.lang === lang;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function linkify(text) {
    const safe = escapeHtml(text);
    return safe.replace(
      /(https?:\/\/[^\s<]+)/g,
      '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>',
    );
  }

  function render(lang) {
    if (!data || !ROOT) return;
    const c = data[lang] || data.en;
    persistLang(lang);
    document.title = c.pageTitle;
    setLangButtons(lang);
    if (window.pkSyncBrandTaglines) window.pkSyncBrandTaglines(lang);
    if (window.pkMountSiteFooter) window.pkMountSiteFooter();

    const sections = (c.sections || [])
      .map(
        (s) => `
        <section>
          <h2 class="pk-imprint__heading font-black uppercase tracking-tight text-xl">${escapeHtml(s.title)}</h2>
          <p class="pk-imprint__p mt-4 text-[15px] leading-relaxed text-[#0a0a0a]/85">${linkify(s.body)}</p>
        </section>`,
      )
      .join("");

    ROOT.innerHTML = `
      <div class="inline-flex items-center gap-3 mb-6">
        <span class="inline-flex items-center justify-center size-9 border-[3px] border-black bg-[#f2c849] text-[#0a0a0a] font-black text-sm">§</span>
        <span class="text-[11px] sm:text-xs font-black uppercase tracking-[0.18em]">${escapeHtml(c.kicker)}</span>
      </div>
      <h1 class="font-black uppercase tracking-tight text-4xl sm:text-5xl leading-[1.02]">${escapeHtml(c.title)}</h1>
      <p class="mt-5 text-[15px] sm:text-[17px] leading-relaxed text-[#0a0a0a]/80 max-w-2xl">${escapeHtml(c.lead)}</p>
      <div class="mt-10 border-[3px] border-black bg-white shadow-[6px_6px_0_0_#0a0a0a] p-6 sm:p-8">${sections}</div>
      <div class="mt-8 flex flex-wrap gap-3">
        <a href="${escapeHtml(data.demoUrl || "/#contact")}" class="pk-imprint__cta pk-press inline-flex items-center justify-center gap-2 px-5 h-12 border-[3px] border-black bg-[#143a6f] text-[#faf5ea] font-black uppercase tracking-wide text-sm no-underline shadow-[4px_4px_0_0_#0a0a0a]">${escapeHtml(c.ctaDemo)}</a>
        <a href="mailto:${escapeHtml(data.email || "kontakt@produktor.io")}" class="pk-press inline-flex items-center justify-center gap-2 px-5 h-12 border-[3px] border-black bg-[#f2c849] text-[#0a0a0a] font-black uppercase tracking-wide text-sm no-underline shadow-[4px_4px_0_0_#0a0a0a]">${escapeHtml(c.ctaEmail)}</a>
      </div>
      <p class="mt-10">
        <a href="/" class="inline-flex items-center justify-center gap-2 px-5 h-12 border-[3px] border-black bg-transparent text-[#0a0a0a] font-black uppercase tracking-wide text-sm no-underline">${escapeHtml(c.back)}</a>
      </p>`;
  }

  async function mount() {
    try {
      const res = await fetch("/data/privacy.json", { cache: "no-store" });
      if (!res.ok) throw new Error(`privacy.json ${res.status}`);
      data = await res.json();
      const applyLang = (lang) => {
        if (lang !== "en" && lang !== "de") return;
        render(lang);
      };
      applyLang(preferredLang());
      document.querySelectorAll("header button[data-lang]").forEach((btn) => {
        btn.addEventListener("click", () => applyLang(btn.dataset.lang));
      });
      if (window.pkOnLanguageChange) window.pkOnLanguageChange(applyLang);
    } catch (err) {
      if (ROOT) ROOT.innerHTML = `<p class="font-bold pk-imprint__error">Failed to load privacy policy.</p>`;
      console.warn("[produktor privacy]", err);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
