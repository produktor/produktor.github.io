(function () {
  let contactData = null;

  function isGerman() {
    return window.pkIsGerman ? window.pkIsGerman() : false;
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function findContactAside(section) {
    if (!section) return null;
    const lists = [...section.querySelectorAll("ul")];
    return (
      lists.find((el) => {
        if (el.closest(".pk-contact-side-host")) return false;
        if (el.querySelector("form, h1, h2")) return false;
        const text = el.textContent || "";
        return (
          (text.includes("@eSIider") || text.includes("Telegram") || text.includes("WhatsApp")) &&
          el.querySelectorAll("a").length >= 1
        );
      }) || null
    );
  }

  function renderSide(data) {
    const de = isGerman();
    const labels = de ? data.de : data.en;
    const hours = de ? data.hoursDe : data.hoursEn;
    const address = (data.addressLines || []).map((line) => escapeHtml(line)).join("<br />");

    return `
      <div class="pk-contact-side border-[3px] border-black bg-white p-5 sm:p-6 shadow-brutal space-y-4" data-pk-lang="${de ? "de" : "en"}">
        <div>
          <div class="text-[11px] font-black uppercase tracking-[0.18em] text-[#0a0a0a]/60">${escapeHtml(labels.emailLabel)}</div>
          <a class="mt-1 inline-block font-black text-[#143a6f] underline underline-offset-2" href="mailto:${escapeHtml(data.email)}">${escapeHtml(data.email)}</a>
        </div>
        <div>
          <div class="text-[11px] font-black uppercase tracking-[0.18em] text-[#0a0a0a]/60">${escapeHtml(labels.phoneLabel)}</div>
          <a class="mt-1 inline-block font-black" href="${escapeHtml(data.phoneHref || `tel:${String(data.phoneDe || "").replace(/\s+/g, "")}`)}">${escapeHtml(data.phoneDe)}</a>
        </div>
        <div>
          <div class="text-[11px] font-black uppercase tracking-[0.18em] text-[#0a0a0a]/60">${escapeHtml(labels.addressLabel)}</div>
          <p class="pk-contact-side__p mt-1 text-sm font-bold leading-relaxed">${address}</p>
        </div>
        <div>
          <div class="text-[11px] font-black uppercase tracking-[0.18em] text-[#0a0a0a]/60">${escapeHtml(labels.hoursLabel)}</div>
          <p class="pk-contact-side__p mt-1 text-sm font-bold">${escapeHtml(hours)}</p>
        </div>
        <div class="pt-3 border-t-[3px] border-black flex flex-wrap gap-3">
          <a class="font-black uppercase text-[11px] tracking-[0.12em] underline underline-offset-2" href="${escapeHtml(data.telegram)}" target="_blank" rel="noopener noreferrer">${escapeHtml(labels.telegramLabel)} ${escapeHtml(data.telegramHandle)}</a>
          <a class="font-black uppercase text-[11px] tracking-[0.12em] underline underline-offset-2" href="${escapeHtml(data.whatsapp)}" target="_blank" rel="noopener noreferrer">${escapeHtml(labels.whatsappLabel)}</a>
        </div>
        <div class="flex flex-wrap gap-4">
          <a class="font-black uppercase text-[11px] tracking-[0.12em] text-[#143a6f] underline underline-offset-2" href="${escapeHtml(data.impressumUrl || "/impressum/")}">${escapeHtml(labels.impressumLabel)}</a>
          <a class="font-black uppercase text-[11px] tracking-[0.12em] text-[#143a6f] underline underline-offset-2" href="${escapeHtml(data.privacyUrl || "/datenschutz/")}">${escapeHtml(labels.privacyLabel || "Privacy")}</a>
          <a class="font-black uppercase text-[11px] tracking-[0.12em] text-[#143a6f] underline underline-offset-2" href="${escapeHtml(data.avvUrl || "/avv/")}">${escapeHtml(labels.avvLabel)}</a>
        </div>
      </div>`;
  }

  function apply(section, data) {
    const de = isGerman();
    let host = section.querySelector(".pk-contact-side-host");
    if (!host) {
      host = document.createElement("div");
      host.className = "pk-contact-side-host mt-6";
      const aside = findContactAside(section);
      if (aside) {
        aside.hidden = true;
        aside.setAttribute("aria-hidden", "true");
        aside.style.display = "none";
        aside.insertAdjacentElement("afterend", host);
      } else {
        section.appendChild(host);
      }
    }
    if (host.dataset.pkLang === (de ? "de" : "en") && host.querySelector(".pk-contact-side")) {
      return;
    }
    host.innerHTML = renderSide(data);
    host.dataset.pkLang = de ? "de" : "en";
  }

  async function mount() {
    try {
      const [section, res] = await Promise.all([
        new Promise((resolve, reject) => {
          const found = document.getElementById("contact");
          if (found) {
            resolve(found);
            return;
          }
          const started = Date.now();
          const observer = new MutationObserver(() => {
            const el = document.getElementById("contact");
            if (el) {
              observer.disconnect();
              resolve(el);
            } else if (Date.now() - started > 20000) {
              observer.disconnect();
              reject(new Error("contact section timeout"));
            }
          });
          observer.observe(document.documentElement, { childList: true, subtree: true });
        }),
        fetch("/data/contact.json", { cache: "no-store" }),
      ]);
      if (!res.ok) throw new Error(`contact.json ${res.status}`);
      contactData = await res.json();

      const run = () => apply(section, contactData);
      if (window.pkWatchPatch) {
        window.pkWatchPatch(run, {
          root: section,
          done: () =>
            Boolean(
              section.querySelector(
                `.pk-contact-side[data-pk-lang="${isGerman() ? "de" : "en"}"]`,
              ),
            ),
        });
      } else {
        run();
      }
      if (window.pkOnLanguageChange) window.pkOnLanguageChange(run);
    } catch (err) {
      console.warn("[produktor contact-side]", err);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
