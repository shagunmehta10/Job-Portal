// public/js/i18n.js
// Minimal i18n engine — no build step needed. Locale files live in
// /public/locales/<code>.json. Elements opt in with data-i18n="key"
// (sets textContent) or data-i18n-placeholder="key" (sets the placeholder
// attribute). The chosen language is remembered in localStorage so it
// carries across pages.

const SUPPORTED_LANGUAGES = [
  { code: 'en', native: 'English' },
  { code: 'hi', native: 'हिन्दी' },
  { code: 'bn', native: 'বাংলা' },
  { code: 'ta', native: 'தமிழ்' },
  { code: 'te', native: 'తెలుగు' },
  { code: 'mr', native: 'मराठी' },
  { code: 'gu', native: 'ગુજરાતી' },
  { code: 'kn', native: 'ಕನ್ನಡ' },
  { code: 'pa', native: 'ਪੰਜਾਬੀ' },
  { code: 'ml', native: 'മലയാളം' },
  { code: 'ur', native: 'اردو' },
  { code: 'or', native: 'ଓଡ଼ିଆ' },
  { code: 'as', native: 'অসমীয়া' },
  { code: 'ne', native: 'नेपाली' },
  { code: 'kok', native: 'कोंकणी' },
  { code: 'mai', native: 'मैथिली' },
  { code: 'sa', native: 'संस्कृतम्' },
  { code: 'doi', native: 'डोगरी' },
  { code: 'brx', native: 'बड़ो' },
  { code: 'sd', native: 'سنڌي' },
  { code: 'ks', native: 'كٲشُر' },
  { code: 'mni', native: 'ꯃꯤꯇꯩꯂꯣꯟ' },
];

const RTL_LANGUAGES = new Set(['ur', 'sd', 'ks']);
const LOCALE_CACHE = {};

function getSavedLanguage() {
  return localStorage.getItem('lang') || 'en';
}

async function loadLocale(code) {
  if (LOCALE_CACHE[code]) return LOCALE_CACHE[code];
  const res = await fetch(`/locales/${code}.json`);
  if (!res.ok) throw new Error(`Could not load locale: ${code}`);
  const dict = await res.json();
  LOCALE_CACHE[code] = dict;
  return dict;
}

function applyTranslations(dict) {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.textContent = dict[key];
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (dict[key]) el.setAttribute('placeholder', dict[key]);
  });
}

async function setLanguage(code) {
  const dict = await loadLocale(code);
  applyTranslations(dict);
  localStorage.setItem('lang', code);
  document.documentElement.lang = code;
  document.documentElement.dir = RTL_LANGUAGES.has(code) ? 'rtl' : 'ltr';
}

// Renders a <select> (if #lang-switcher exists in the page) and wires it up.
function initLanguageSwitcher() {
  const select = document.getElementById('lang-switcher');
  if (!select) return;

  select.innerHTML = SUPPORTED_LANGUAGES.map(
    (l) => `<option value="${l.code}">${l.native}</option>`
  ).join('');
  select.value = getSavedLanguage();

  select.addEventListener('change', () => {
    setLanguage(select.value).catch((err) => console.error('i18n error:', err));
  });
}

// Auto-run on page load: wire up the switcher (if present) and apply the
// saved language immediately so there's no flash of English.
document.addEventListener('DOMContentLoaded', () => {
  initLanguageSwitcher();
  setLanguage(getSavedLanguage()).catch((err) => console.error('i18n error:', err));
});
