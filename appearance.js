(() => {
  'use strict';
  const THEME_KEY = 'dropcours_theme';
  const LANGUAGE_KEY = 'dropcours_lang';

  function readPreference(key, fallback) {
    try { return localStorage.getItem(key) || fallback; } catch { return fallback; }
  }
  function writePreference(key, value) {
    try { localStorage.setItem(key, value); } catch { return false; }
    return true;
  }

  function initialize(translations, onLanguageChange) {
    const savedLanguage = readPreference(LANGUAGE_KEY, 'fr');
    let language = translations[savedLanguage] ? savedLanguage : 'fr';
    const t = key => translations[language][key] ?? translations.fr[key] ?? key;

    function renderLanguage(nextLanguage, persist) {
      if (!translations[nextLanguage]) return;
      language = nextLanguage;
      if (persist) writePreference(LANGUAGE_KEY, language);
      document.documentElement.lang = language;

      document.querySelectorAll('[data-i18n]').forEach(element => {
        const key = element.dataset.i18n;
        if (translations[language][key] !== undefined) element.textContent = translations[language][key];
      });
      document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
        const key = element.dataset.i18nPlaceholder;
        if (translations[language][key] !== undefined) element.placeholder = translations[language][key];
      });
      document.querySelectorAll('[data-i18n-aria-label]').forEach(element => {
        const key = element.dataset.i18nAriaLabel;
        if (translations[language][key] !== undefined) element.setAttribute('aria-label', translations[language][key]);
      });
      document.querySelectorAll('[data-i18n-title]').forEach(element => {
        const key = element.dataset.i18nTitle;
        if (translations[language][key] !== undefined) element.title = translations[language][key];
      });
      document.querySelectorAll('[data-language]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.language === language));
      });
      if (onLanguageChange) onLanguageChange(language, t);
    }

    function renderTheme(dark) {
      document.documentElement.classList.toggle('dark', dark);
      document.querySelectorAll('[data-theme-toggle]').forEach(button => {
        button.setAttribute('aria-pressed', String(dark));
      });
    }

    renderTheme(readPreference(THEME_KEY, 'light') === 'dark');
    renderLanguage(language, false);

    document.querySelectorAll('[data-theme-toggle]').forEach(button => {
      button.addEventListener('click', () => {
        const dark = !document.documentElement.classList.contains('dark');
        renderTheme(dark);
        writePreference(THEME_KEY, dark ? 'dark' : 'light');
      });
    });
    document.querySelectorAll('[data-language]').forEach(button => {
      button.addEventListener('click', () => renderLanguage(button.dataset.language, true));
    });
    window.addEventListener('storage', event => {
      if (event.key === THEME_KEY) renderTheme(event.newValue === 'dark');
      if (event.key === LANGUAGE_KEY) renderLanguage(translations[event.newValue] ? event.newValue : 'fr', false);
    });

    return { t, getLanguage: () => language, setLanguage: value => renderLanguage(value, true) };
  }

  window.DropCoursAppearance = { initialize };
})();
