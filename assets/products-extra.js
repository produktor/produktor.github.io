(function () {
  const ARROW =
    '<svg class="size-4 stroke-[3]" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  const LIVE_ARROW =
    '<svg class="size-3.5 stroke-[3]" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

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

  function labelsFor(de) {
    if (de) {
      return {
        moduleLabel: "MODUL",
        versionLabel: "v1",
        moduleBrief: "Modul-Brief",
        liveDemo: "Live-Demo",
        layer1Label: "MODULE (01–06)",
        foundationLabel: "UNTER DER HAUBE · TECHNISCHES FUNDAMENT",
      };
    }
    return {
      moduleLabel: "MODULE",
      versionLabel: "v1",
      moduleBrief: "Module brief",
      liveDemo: "Live demo",
      layer1Label: "MODULES (01–06)",
      foundationLabel: "UNDER THE HOOD · TECHNICAL FOUNDATION",
    };
  }

  function linkifyGit(text) {
    return String(text || "").replace(
      /git\.produktor\.io/g,
      '<a href="https://git.produktor.io/" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2">git.produktor.io</a>',
    );
  }

  function renderPlatformFoundation(platform, labels, de) {
    if (!platform) return "";
    const badge = de ? platform.badgeDe : platform.badgeEn;
    const name = de ? platform.nameDe : platform.nameEn;
    const tag = de ? platform.tagDe : platform.tagEn;
    const description = de ? platform.descriptionDe : platform.descriptionEn;
    const bullets = de ? platform.bulletsDe : platform.bulletsEn;
    const observingLabel = de ? platform.observingLabelDe : platform.observingLabelEn;
    const liveLabel = de ? platform.liveDemoLabelDe : platform.liveDemoLabelEn;
    const briefUrl = platform.briefUrl || "/modules/service/";

    const bulletHtml = (bullets || [])
      .map(
        (item) =>
          `<li class="flex items-start gap-2.5 text-[14px] leading-snug"><span class="mt-1.5 size-2 shrink-0 bg-[#f2c849] border border-black"></span><span>${linkifyGit(item)}</span></li>`,
      )
      .join("");

    return `
      <div class="mb-5 flex items-center gap-3">
        <span class="inline-block size-2.5 bg-[#f2c849] border-[2px] border-black"></span>
        <span class="font-black uppercase tracking-[0.18em] text-[11px] sm:text-xs text-[#0a0a0a]/75">${labels.foundationLabel}</span>
      </div>
      <article id="module-platform" data-module-href="${briefUrl}" class="pk-platform-card border-[3px] border-black bg-[#143a6f] text-[#faf5ea] shadow-brutal-lg p-6 sm:p-7 grid lg:grid-cols-12 gap-6 items-center">
        <a href="${briefUrl}" class="lg:col-span-5 block border-[3px] border-black bg-[#efe6cf] overflow-hidden aspect-[5/3]">
          <img src="${platform.diagram || "/assets/diagrams/platform.svg"}" alt="${name}" class="pk-diagram-img w-full h-full block" />
        </a>
        <div class="lg:col-span-7 flex flex-col">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="inline-flex items-center px-2.5 py-1 border-[2px] border-black bg-[#f2c849] text-[#0a0a0a] font-black uppercase tracking-[0.18em] text-[10px] sm:text-[11px]">${badge}</span>
            <span class="font-black uppercase tracking-[0.2em] text-[11px] text-[#faf5ea]/60">CORE · ${platform.code || "00"}</span>
          </div>
          <h3 class="font-black uppercase tracking-tight text-2xl sm:text-3xl mt-3 text-[#faf5ea]"><a href="${briefUrl}" class="hover:underline underline-offset-4">${name}</a></h3>
          <p class="pk-platform-tag mt-1 text-xs sm:text-sm font-bold uppercase tracking-[0.08em]">${tag}</p>
          <p class="pk-platform-desc mt-3 text-[14px] sm:text-[15px] leading-relaxed">${description}</p>
          <ul class="pk-platform-bullets mt-4 space-y-2">${bulletHtml}</ul>
          <div class="pk-platform-actions mt-5 pt-4 flex flex-wrap items-center gap-4">
            <a href="${briefUrl}" class="pk-platform-brief inline-flex items-center gap-2 font-black uppercase text-xs sm:text-sm tracking-[0.12em] hover:underline underline-offset-4">${labels.moduleBrief} ${ARROW}</a>
            <a href="${platform.observingUrl || "/modules/monitoring/"}" class="inline-flex items-center gap-2 font-black uppercase text-xs sm:text-sm tracking-[0.12em] text-[#faf5ea] hover:text-[#f2c849] hover:underline underline-offset-4">${observingLabel} ${ARROW}</a>
            <a href="${platform.liveDemoUrl || "https://git.produktor.io/"}" target="_blank" rel="noopener noreferrer" class="pk-platform-live inline-flex items-center gap-2 px-3 h-9 border-[3px] border-black bg-[#f2c849] text-[#0a0a0a] font-black uppercase text-[11px] sm:text-xs tracking-[0.12em] shadow-[4px_4px_0_0_#0a0a0a] hover:shadow-[2px_2px_0_0_#0a0a0a] hover:translate-x-[2px] hover:translate-y-[2px] transition-all duration-100">${liveLabel} ${LIVE_ARROW}</a>
          </div>
        </div>
      </article>`;
  }

  function renderCard(product, labels, de) {
    const name = de ? product.nameDe : product.nameEn;
    const tag = de ? product.tagDe : product.tagEn;
    const description = de ? product.descriptionDe : product.descriptionEn;
    const bullets = de ? product.bulletsDe : product.bulletsEn;
    const slug = product.slug || "";
    const detailUrl = `/modules/${slug}/`;
    const diagramSrc = product.diagram || `/assets/diagrams/${slug || "platform"}.svg`;

    const bulletHtml = bullets
      .map(
        (item) =>
          `<li class="flex items-start gap-2.5 text-[14px] leading-snug"><span class="mt-1.5 size-2 shrink-0 bg-[#143a6f] border border-black"></span><span>${linkifyGit(item)}</span></li>`,
      )
      .join("");

    return `
      <article id="module-${slug}" data-module-href="${detailUrl}" class="pk-product__extra pk-card-tactile border-[3px] border-black bg-white shadow-brutal p-6 flex flex-col" data-code="${product.code}">
        <a href="${detailUrl}" class="block border-[3px] border-black ${product.accent} overflow-hidden aspect-[5/3]">
          <img src="${diagramSrc}" alt="${name}" class="pk-diagram-img w-full h-full block" />
        </a>
        <div class="pt-5 flex items-center justify-between">
          <span class="font-black uppercase tracking-[0.2em] text-[11px] text-[#0a0a0a]/80">${labels.moduleLabel} · ${product.code}</span>
          <span class="font-black uppercase tracking-[0.2em] text-[11px] text-[#0a0a0a]/40">${labels.versionLabel}</span>
        </div>
        <h3 class="font-black uppercase tracking-tight text-2xl sm:text-3xl mt-2"><a href="${detailUrl}" class="hover:underline underline-offset-4">${name}</a></h3>
        <p class="mt-1 text-sm font-bold uppercase tracking-[0.08em] text-[#0a0a0a]/65">${tag}</p>
        <p class="mt-4 text-[14px] sm:text-[15px] leading-relaxed text-[#0a0a0a]/80">${description}</p>
        <ul class="mt-5 space-y-2">${bulletHtml}</ul>
        <div class="mt-auto pt-6">
          <div class="pt-5 border-t-[3px] border-black flex flex-wrap items-center justify-between gap-3">
            <a href="${detailUrl}" class="inline-flex items-center gap-2 font-black uppercase text-sm tracking-[0.12em] text-[#143a6f] hover:underline underline-offset-4">${labels.moduleBrief} ${ARROW}</a>
            <a href="${product.liveDemoUrl}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 px-3 h-9 border-[3px] border-black bg-[#f2c849] text-[#0a0a0a] font-black uppercase text-[11px] sm:text-xs tracking-[0.12em] shadow-[4px_4px_0_0_#0a0a0a] hover:shadow-[2px_2px_0_0_#0a0a0a] hover:translate-x-[2px] hover:translate-y-[2px] transition-all duration-100">${labels.liveDemo} ${LIVE_ARROW}</a>
          </div>
        </div>
      </article>`;
  }

  function findReactGrid(section) {
    return [...section.querySelectorAll(".grid")].find(
      (el) =>
        !el.classList.contains("pk-products__extra-host") &&
        !el.classList.contains("pk-platform-card") &&
        !el.closest(".pk-products__platform-host"),
    );
  }

  function findCoreArticle(grid, product) {
    const names = [product.nameEn, product.nameDe].filter(Boolean);
    return [...grid.querySelectorAll("article")].find((article) => {
      const heading = article.querySelector("h3");
      const text = heading?.textContent?.trim();
      return text && names.includes(text);
    });
  }

  function setBulletTexts(list, bullets) {
    const items = [...list.querySelectorAll("li")];
    bullets.forEach((text, index) => {
      const item = items[index];
      if (!item) return;
      const spans = [...item.querySelectorAll("span")];
      const target = spans.length > 1 ? spans[spans.length - 1] : item;
      if (target.textContent !== text) target.textContent = text;
    });
  }

  function isExtrasPatched(section, data, de) {
    const lang = de ? "de" : "en";
    if (section.getAttribute("data-pk-products-extra") !== lang) return false;
    const hasPlatform = !data.platform || Boolean(section.querySelector(".pk-platform-card"));
    const first = data.products[0]?.nameEn;
    return (
      hasPlatform &&
      Boolean(section.querySelector(".pk-product__extra") && section.textContent.includes(first))
    );
  }

  function isCorePatched(section, core, de) {
    if (!core?.products?.length) return true;
    const lang = de ? "de" : "en";
    const grid = findReactGrid(section);
    if (!grid) return false;
    return core.products.every((product) => {
      const article = findCoreArticle(grid, product);
      if (!article || article.getAttribute("data-pk-stack-core") !== lang) return false;
      const expected = de ? product.descriptionDe : product.descriptionEn;
      return Boolean(expected) && article.textContent.includes(expected);
    });
  }

  function patchCoreCards(section, core, de) {
    if (!core?.products?.length || isCorePatched(section, core, de)) return;
    const grid = findReactGrid(section);
    if (!grid) return;
    const lang = de ? "de" : "en";

    for (const product of core.products) {
      const article = findCoreArticle(grid, product);
      if (!article) continue;
      const tag = de ? product.tagDe : product.tagEn;
      const description = de ? product.descriptionDe : product.descriptionEn;
      const bullets = de ? product.bulletsDe : product.bulletsEn;
      const heading = article.querySelector("h3");
      const tagEl = heading?.nextElementSibling;
      const descEl = tagEl?.nextElementSibling;
      if (tagEl && tagEl.tagName === "P" && tagEl.textContent !== tag) {
        tagEl.textContent = tag;
      }
      if (descEl && descEl.tagName === "P" && descEl.textContent !== description) {
        descEl.textContent = description;
      }
      const list = article.querySelector("ul");
      if (list && bullets?.length) setBulletTexts(list, bullets);
      article.setAttribute("data-pk-stack-core", lang);
    }
  }

  function applyExtras(section, data, de) {
    if (isExtrasPatched(section, data, de)) return;

    const reactGrid = findReactGrid(section);
    if (!reactGrid) return;

    const labels = labelsFor(de);

    // Modules first: optional layer label above React grid, then extras after it.
    let modulesLabel = section.querySelector(".pk-products__modules-label");
    if (!modulesLabel) {
      modulesLabel = document.createElement("div");
      modulesLabel.className = "pk-products__modules-label mt-10 mb-5 flex items-center gap-3";
      reactGrid.insertAdjacentElement("beforebegin", modulesLabel);
    }
    modulesLabel.innerHTML = `
      <span class="inline-block size-2.5 bg-[#143a6f] border-[2px] border-black"></span>
      <span class="font-black uppercase tracking-[0.18em] text-[11px] sm:text-xs text-[#0a0a0a]/75">${labels.layer1Label}</span>`;
    reactGrid.classList.remove("mt-12");
    reactGrid.classList.add("pk-products__grid-tight");

    let host = section.querySelector(".pk-products__extra-host");
    if (!host) {
      host = document.createElement("div");
      host.className =
        "pk-products__extra-host grid mt-6 gap-6 sm:grid-cols-2 lg:grid-cols-3";
      reactGrid.insertAdjacentElement("afterend", host);
    }

    const extras = data.products.map((product) => renderCard(product, labels, de)).join("");
    const holder = document.createElement("div");
    holder.innerHTML = extras;
    host.replaceChildren(...holder.children);

    // Technical foundation AFTER module cards (Nginx / QEMU / Gitea / ddclient live here).
    if (data.platform) {
      let platformHost = section.querySelector(".pk-products__platform-host");
      if (!platformHost) {
        platformHost = document.createElement("div");
        platformHost.className = "pk-products__platform-host mt-12";
        host.insertAdjacentElement("afterend", platformHost);
      }
      const pHolder = document.createElement("div");
      pHolder.innerHTML = renderPlatformFoundation(data.platform, labels, de);
      platformHost.replaceChildren(...pHolder.children);
    }

    section.setAttribute("data-pk-products-extra", de ? "de" : "en");
  }

  function bindCardClicks(section) {
    if (section.dataset.pkCardClickBound === "1") return;
    section.dataset.pkCardClickBound = "1";
    section.addEventListener("click", (ev) => {
      if (ev.defaultPrevented || ev.button !== 0) return;
      if (ev.target.closest("a, button, input, select, textarea, label")) return;
      const sel = window.getSelection ? window.getSelection().toString() : "";
      if (sel && sel.trim().length > 0) return;
      const card = ev.target.closest("article[data-module-href]");
      if (!card) return;
      const href = card.getAttribute("data-module-href");
      if (!href) return;
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey) {
        window.open(href, "_blank", "noopener");
      } else {
        window.location.assign(href);
      }
    });
  }

  function applyProducts(section, extra, core) {
    const de = isGerman();
    patchCoreCards(section, core, de);
    applyExtras(section, extra, de);
    bindCardClicks(section);
  }

  function isPatched(section, extra, core, de) {
    return isExtrasPatched(section, extra, de) && isCorePatched(section, core, de);
  }

  async function mount() {
    try {
      const [section, extraRes, coreRes] = await Promise.all([
        waitFor("#products"),
        fetch("data/products-extra.json", { cache: "no-store" }),
        fetch("data/stack-core.json", { cache: "no-store" }),
      ]);
      if (!extraRes.ok) throw new Error(`products-extra.json ${extraRes.status}`);
      const extra = await extraRes.json();
      const core = coreRes.ok ? await coreRes.json() : { products: [] };

      const run = () => applyProducts(section, extra, core);
      const watch = window.pkWatchPatch || ((fn) => fn());
      watch(run, {
        root: section,
        done: () => isPatched(section, extra, core, isGerman()),
      });
      if (window.pkOnLanguageChange) {
        window.pkOnLanguageChange(() => applyProducts(section, extra, core));
      }
    } catch (err) {
      console.warn("[produktor products-extra]", err);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
