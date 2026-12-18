/** Sync language into all storage keys before React/i18n boots.
 *
 * Priority: ?lang/?lng → localStorage → DACH German browser → "en".
 * Default remains English; German only auto-selected for DACH locales.
 */
(function () {
  var KEYS = ["lang", "pk-lang", "i18nextLng", "pk-module-lang", "pk-imprint-lang"];
  var SUPPORTED = { en: 1, de: 1 };
  var DACH_LOCALES = { "de-de": 1, "de-at": 1, "de-ch": 1, "de-li": 1 };
  var DACH_TIMEZONES = {
    "Europe/Berlin": 1,
    "Europe/Vienna": 1,
    "Europe/Zurich": 1,
    "Europe/Vaduz": 1,
    "Europe/Busingen": 1,
  };

  function normalize(code) {
    var lang = String(code || "")
      .split("-")[0]
      .toLowerCase();
    return SUPPORTED[lang] ? lang : null;
  }

  function fromQuery() {
    try {
      var q = new URLSearchParams(location.search);
      return normalize(q.get("lng") || q.get("lang"));
    } catch (e) {
      return null;
    }
  }

  function fromStorage() {
    for (var i = 0; i < KEYS.length; i++) {
      try {
        var v = normalize(localStorage.getItem(KEYS[i]));
        if (v) return v;
      } catch (e) {}
    }
    return null;
  }

  function browserLocales() {
    var list = [];
    try {
      if (navigator.languages && navigator.languages.length) {
        for (var i = 0; i < navigator.languages.length; i++) {
          list.push(String(navigator.languages[i] || "").toLowerCase());
        }
      }
    } catch (e) {}
    try {
      if (navigator.language) list.push(String(navigator.language).toLowerCase());
    } catch (e) {}
    return list;
  }

  function timeZone() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch (e) {
      return "";
    }
  }

  function fromDachBrowser() {
    var locales = browserLocales();
    var tz = timeZone();
    var hasDe = false;
    for (var i = 0; i < locales.length; i++) {
      var loc = locales[i];
      if (DACH_LOCALES[loc]) return "de";
      if (loc === "de" || loc.indexOf("de-") === 0) hasDe = true;
    }
    if (hasDe && DACH_TIMEZONES[tz]) return "de";
    return null;
  }

  function persist(lang) {
    if (!normalize(lang)) return;
    try {
      for (var i = 0; i < KEYS.length; i++) localStorage.setItem(KEYS[i], lang);
    } catch (e) {}
    document.documentElement.lang = lang;
  }

  function preferred() {
    return fromQuery() || fromStorage() || fromDachBrowser() || "en";
  }

  var lang = preferred();
  persist(lang);

  window.pkLangKeys = KEYS;
  window.pkNormalizeLang = normalize;
  window.pkPersistLanguage = persist;
  window.pkIsDachGermanBrowser = function () {
    return fromDachBrowser() === "de";
  };
  window.pkPreferredLanguage = preferred;
})();
