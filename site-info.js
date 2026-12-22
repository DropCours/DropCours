(() => {
  'use strict';
  const page = document.body.dataset.infoPage;
  const pageKeys = {
    terms: 'info_terms_title',
    privacy: 'info_privacy_title',
    faq: 'info_faq_title',
    pricing: 'info_pricing_title',
    support: 'info_support_title'
  };
  if (!pageKeys[page]) throw new Error(`Unknown information page: ${page}`);

  const translations = {
    fr: {
      brand_home: 'DropCours, accueil',
      brand_tagline: 'Apprendre, pratiquer, progresser',
      appearance_preferences: 'Préférences d’affichage',
      theme_toggle: 'Changer le thème',
      login: 'Connexion',
      footer_navigation: 'Navigation de pied de page',
      footer_terms: 'Conditions d’utilisation',
      footer_privacy: 'Politique de confidentialité',
      footer_faq: 'FAQ',
      footer_pricing: 'Tarification',
      footer_support: 'Support',
      footer_login: 'Connexion à mon espace',
      info_page_label: 'Informations DropCours',
      info_terms_title: 'Conditions d’utilisation',
      info_privacy_title: 'Politique de confidentialité',
      info_faq_title: 'FAQ',
      info_pricing_title: 'Tarification',
      info_support_title: 'Support',
      page_title_terms: 'DropCours — Conditions d’utilisation',
      page_title_privacy: 'DropCours — Politique de confidentialité',
      page_title_faq: 'DropCours — FAQ',
      page_title_pricing: 'DropCours — Tarification',
      page_title_support: 'DropCours — Support',
      info_terms_notice: 'Le texte des conditions d’utilisation reste à rédiger et à valider.',
      info_privacy_notice: 'Le texte de la politique de confidentialité reste à rédiger et à valider.',
      info_faq_notice: 'Les questions et réponses seront ajoutées après validation.',
      info_pricing_notice: 'Les offres et tarifs restent à définir et à valider avant publication.',
      info_support_notice: 'Les coordonnées et modalités du support seront ajoutées après validation.'
    },
    en: {
      brand_home: 'DropCours, home',
      brand_tagline: 'Learn, practice, progress',
      appearance_preferences: 'Display preferences',
      theme_toggle: 'Toggle theme',
      login: 'Log in',
      footer_navigation: 'Footer navigation',
      footer_terms: 'Terms of use',
      footer_privacy: 'Privacy policy',
      footer_faq: 'FAQ',
      footer_pricing: 'Pricing',
      footer_support: 'Support',
      footer_login: 'Log in to my space',
      info_page_label: 'DropCours information',
      info_terms_title: 'Terms of use',
      info_privacy_title: 'Privacy policy',
      info_faq_title: 'FAQ',
      info_pricing_title: 'Pricing',
      info_support_title: 'Support',
      page_title_terms: 'DropCours — Terms of use',
      page_title_privacy: 'DropCours — Privacy policy',
      page_title_faq: 'DropCours — FAQ',
      page_title_pricing: 'DropCours — Pricing',
      page_title_support: 'DropCours — Support',
      info_terms_notice: 'The terms of use still need to be written and approved.',
      info_privacy_notice: 'The privacy policy still needs to be written and approved.',
      info_faq_notice: 'Questions and answers will be added after approval.',
      info_pricing_notice: 'Offers and pricing still need to be defined and approved before publication.',
      info_support_notice: 'Support contact details and procedures will be added after approval.'
    }
  };

  window.DropCoursAppearance.initialize(translations);
  document.querySelector('#current-year').textContent = String(new Date().getFullYear());
  document.querySelector(`[data-info-link="${page}"]`).setAttribute('aria-current', 'page');
})();
