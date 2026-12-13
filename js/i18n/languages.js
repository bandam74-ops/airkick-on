/**
 * Language registry.
 * To add a language (e.g. Spanish):
 *   1. Copy js/i18n/en.js to js/i18n/es.js and translate the values.
 *   2. Add { code: "es", label: "Español", short: "ES" } below.
 * Missing keys automatically fall back to DEFAULT_LANG.
 */
window.AIRKICK_LANGS = [
  { code: "ko", label: "한국어", short: "KO" },
  { code: "en", label: "English", short: "EN" }
];
window.AIRKICK_DEFAULT_LANG = "ko";
window.AIRKICK_I18N = window.AIRKICK_I18N || {};
