(function () {
  let caseData = null;

  function isGerman() {
    return window.pkIsGerman ? window.pkIsGerman() : false;
  }

  function copy(data) {
    return (isGerman() ? data.de : data.en) || data.en;
  }

  const TITLE_MARK = 'inline-block bg-[#f2c849] text-[#0a0a0a] px-3 py-1';

  function richTitle(title) {
    return String(title || "").replace(
      /<1>(.*?)<\/1>/g,
      `<span class="${TITLE_MARK}">$1</span>`,
    );
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function render(data) {
    const c = copy(data);
    const section = document.createElement("section");
    section.id = "case-study";
    section.className = "pk-case";
    section.dataset.pkLang = isGerman() ? "de" : "en";
    section.setAttribute("aria-labelledby", "pk-case-title");

    const metrics = (c.metrics || [])
      .map(
        (m) => `
        <div class="pk-case__metric">
          <strong>${escapeHtml(m.value)}</strong>
          <span>${escapeHtml(m.label)}</span>
        </div>`,
      )
      .join("");

    section.innerHTML = `
      <div class="max-w-7xl mx-auto px-5 sm:px-8 py-20 sm:py-24">
        <div class="max-w-3xl">
          <div class="inline-flex items-center gap-3 mb-6">
            <span class="inline-flex items-center justify-center size-9 border-[3px] border-black bg-[#f2c849] text-[#0a0a0a] font-black text-sm">${escapeHtml(data.section || "05")}</span>
            <span class="text-[11px] sm:text-xs font-black uppercase tracking-[0.18em]">${escapeHtml(c.kicker)}</span>
          </div>
          <h2 class="font-black uppercase tracking-tight text-4xl sm:text-5xl lg:text-6xl leading-[1.02]" id="pk-case-title">${richTitle(c.title)}</h2>
          <p class="mt-6 text-[15px] sm:text-[17px] leading-relaxed text-[#0a0a0a]/80 max-w-2xl">${escapeHtml(c.subtitle)}</p>
        </div>
        <div class="pk-case__grid mt-12">
          <article class="pk-case__card p-6 sm:p-8">
            <div class="text-[11px] font-black uppercase tracking-[0.18em] text-[#0a0a0a]/60">${escapeHtml(c.client)}</div>
            <h3 class="mt-5 mb-2 font-black uppercase tracking-tight text-xl">${escapeHtml(c.challengeLabel)}</h3>
            <p class="pk-case__p text-[15px] leading-relaxed text-[#0a0a0a]/85">${escapeHtml(c.challenge)}</p>
            <h3 class="mt-6 mb-2 font-black uppercase tracking-tight text-xl">${escapeHtml(c.solutionLabel)}</h3>
            <p class="pk-case__p text-[15px] leading-relaxed text-[#0a0a0a]/85">${escapeHtml(c.solution)}</p>
            <h3 class="mt-6 mb-2 font-black uppercase tracking-tight text-xl">${escapeHtml(c.resultLabel)}</h3>
            <p class="pk-case__p text-[15px] leading-relaxed text-[#0a0a0a]/85">${escapeHtml(c.result)}</p>
            <div class="pk-case__metrics">${metrics}</div>
          </article>
          <blockquote class="pk-case__quote p-6 sm:p-8">
            <p class="pk-case__quote-text">“${escapeHtml(c.quote)}”</p>
            <footer class="mt-8">
              <div class="font-black uppercase tracking-tight text-lg">${escapeHtml(c.quoteAuthor)}</div>
              <div class="mt-1 text-[11px] font-black uppercase tracking-[0.18em] text-[#faf5ea]/70">${escapeHtml(c.quoteOrg)}</div>
            </footer>
          </blockquote>
        </div>
      </div>`;
    return section;
  }

  function insert(section) {
    const pricing = document.getElementById("pricing");
    if (pricing?.parentElement) {
      pricing.parentElement.insertBefore(section, pricing);
      return;
    }
    const compare = document.getElementById("compare");
    if (compare?.nextSibling) {
      compare.parentElement.insertBefore(section, compare.nextSibling);
      return;
    }
    const teamHost = document.getElementById("team");
    if (teamHost?.parentElement) {
      teamHost.parentElement.insertBefore(section, teamHost);
      return;
    }
    document.body.appendChild(section);
  }

  function refresh() {
    if (!caseData) return;
    const existing = document.getElementById("case-study");
    const next = render(caseData);
    if (existing) existing.replaceWith(next);
    else insert(next);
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
            reject(new Error("case-study mount timeout"));
          }
        });
        observer.observe(document.documentElement, { childList: true, subtree: true });
      });

      const res = await fetch("/data/case-study.json", { cache: "no-store" });
      if (!res.ok) throw new Error(`case-study.json ${res.status}`);
      caseData = await res.json();
      refresh();
      if (window.pkOnLanguageChange) window.pkOnLanguageChange(refresh);
    } catch (err) {
      console.warn("[produktor case-study]", err);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
