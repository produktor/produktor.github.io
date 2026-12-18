(function () {
  const COPY = {
    en: {
      label: "Christmas offer · valid until 31 December 2026",
      current: "Audit €2,500–4,500 · Pilot €8,000–15,000 · Installation from €15,000",
      next: "From 1 January 2027 these project prices increase by 20%: Audit €3,000–5,400 · Pilot €9,600–18,000 · Installation from €18,000.",
      ops: "Monthly operations after go-live: on request; from 1 January 2027 +12%.",
    },
    de: {
      label: "Weihnachtsangebot · gültig bis 31.12.2026",
      current: "Audit 2.500–4.500 € · Pilot 8.000–15.000 € · Installation ab 15.000 €",
      next: "Ab 01.01.2027 steigen diese Projektpreise um 20 %: Audit 3.000–5.400 € · Pilot 9.600–18.000 € · Installation ab 18.000 €.",
      ops: "Laufender Betrieb nach Go-Live: auf Anfrage; ab 01.01.2027 +12 %.",
    },
  };

  function isGerman() {
    if (window.pkIsGerman) return window.pkIsGerman();
    const lang = (document.documentElement.lang || "").slice(0, 2).toLowerCase();
    return lang === "de";
  }

  function renderBanner(lang) {
    const c = COPY[lang] || COPY.en;
    return `
      <div class="pk-offer-banner__inner">
        <p class="pk-offer-banner__label">${c.label}</p>
        <p class="pk-offer-banner__current">${c.current}</p>
        <p class="pk-offer-banner__next">${c.next}</p>
        <p class="pk-offer-banner__ops">${c.ops}</p>
      </div>`;
  }

  function apply() {
    const section = document.getElementById("pricing");
    if (!section) return false;
    const lang = isGerman() ? "de" : "en";
    const existing = document.getElementById("pk-offer-banner");
    if (existing && existing.dataset.pkLang === lang && section.contains(existing)) return true;
    if (existing) existing.remove();
    const banner = document.createElement("div");
    banner.id = "pk-offer-banner";
    banner.className = "pk-offer-banner";
    banner.dataset.pkLang = lang;
    banner.innerHTML = renderBanner(lang);
    section.insertBefore(banner, section.firstChild);
    return true;
  }

  function mount() {
    const start = () => {
      apply();
      window.pkWatchPatch?.(
        () => {
          const section = document.getElementById("pricing");
          if (!section) return;
          const banner = document.getElementById("pk-offer-banner");
          if (banner && section.contains(banner)) return;
          apply();
        },
        { root: document.body, done: () => Boolean(document.getElementById("pk-offer-banner")) },
      );
      window.pkOnLanguageChange?.(apply);
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }

  mount();
})();
