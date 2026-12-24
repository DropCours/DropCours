(() => {
  'use strict';
  const DC = window.DropCours;
  const search = document.querySelector('#course-search');
  const category = document.querySelector('#category-filter');
  const grid = document.querySelector('#course-grid');
  const empty = document.querySelector('#catalog-empty');
  const esc = DC.core.esc;
  let appearance;
  const translations = {
    fr: {
      page_title: 'DropCours — Apprendre, pratiquer, progresser',
      brand_home: 'DropCours, accueil', brand_tagline: 'Apprendre, pratiquer, progresser',
      footer_navigation: 'Navigation de pied de page',
      footer_terms: 'Conditions d’utilisation', footer_privacy: 'Politique de confidentialité',
      footer_faq: 'FAQ', footer_pricing: 'Tarification', footer_support: 'Support',
      nav_approach: 'Notre approche', nav_courses: 'Formations', appearance_preferences: 'Préférences d’affichage',
      theme_toggle: 'Changer le thème', login: 'Connexion', create_account: 'Créer un compte',
      hero_eyebrow: 'Apprendre le développement, étape par étape',
      hero_title_first: 'Transformez votre curiosité en', hero_title_highlight: 'compétences concrètes.',
      hero_description: 'Progressez en programmation grâce à des parcours guidés, des notions expliquées clairement et de la pratique.',
      explore_courses: 'Explorer les formations', start_learning: 'Commencer à apprendre',
      hero_note: 'Un parcours pensé pour avancer des bases vers le Fullstack.',
      progress_title: 'Chaque étape compte', progress_note: 'Apprenez à votre rythme',
      approach_eyebrow: 'Une progression qui a du sens', approach_title: 'Comprendre. Pratiquer. Construire.',
      approach_description: 'Un chemin d’apprentissage clair, conçu pour vous accompagner des fondamentaux aux projets Fullstack.',
      step_one_title: 'Apprenez les bases',
      step_one_description: 'Explorez les fondamentaux du web et de la programmation, à travers des leçons organisées par étapes.',
      step_two_title: 'Mettez en pratique',
      step_two_description: 'Renforcez votre compréhension avec des exercices guidés et des quiz de validation.',
      step_three_title: 'Suivez vos progrès',
      step_three_description: 'Retrouvez vos formations et votre avancement dans un espace étudiant personnel.',
      catalog_eyebrow: 'Le catalogue', catalog_title: 'Choisissez votre prochaine étape.',
      catalog_description: 'Découvrez les formations publiées et trouvez un sujet qui vous motive.',
      create_my_account: 'Créer mon compte', search_course_label: 'Rechercher une formation',
      search_course: 'Rechercher une formation...', filter_category_label: 'Filtrer par catégorie',
      all_categories: 'Toutes les catégories', catalog_empty: 'Aucune formation ne correspond à votre recherche.',
      closing_eyebrow: 'Votre prochain pas commence ici', closing_title: 'Prêt·e à vous lancer ?',
      closing_description: 'Créez votre espace étudiant pour retrouver votre progression et continuer à apprendre.',
      login_to_space: 'Connexion à mon espace', course_start: 'Commencer',
      modules: 'modules', hours: 'h'
    },
    en: {
      page_title: 'DropCours — Learn, practice, progress',
      brand_home: 'DropCours, home', brand_tagline: 'Learn, practice, progress',
      footer_navigation: 'Footer navigation',
      footer_terms: 'Terms of use', footer_privacy: 'Privacy policy',
      footer_faq: 'FAQ', footer_pricing: 'Pricing', footer_support: 'Support',
      nav_approach: 'Our approach', nav_courses: 'Courses', appearance_preferences: 'Display preferences',
      theme_toggle: 'Toggle theme', login: 'Log in', create_account: 'Create account',
      hero_eyebrow: 'Learn development, one step at a time',
      hero_title_first: 'Turn your curiosity into', hero_title_highlight: 'practical skills.',
      hero_description: 'Improve your programming skills with guided paths, clear explanations, and hands-on practice.',
      explore_courses: 'Explore courses', start_learning: 'Start learning',
      hero_note: 'A learning path designed to take you from the basics to Fullstack.',
      progress_title: 'Every step counts', progress_note: 'Learn at your own pace',
      approach_eyebrow: 'Progress with purpose', approach_title: 'Understand. Practice. Build.',
      approach_description: 'A clear learning path to guide you from fundamentals to Fullstack projects.',
      step_one_title: 'Learn the basics',
      step_one_description: 'Explore web and programming fundamentals through lessons organized into clear steps.',
      step_two_title: 'Put it into practice',
      step_two_description: 'Strengthen your understanding with guided exercises and knowledge checks.',
      step_three_title: 'Track your progress',
      step_three_description: 'Find your courses and progress in your personal student space.',
      catalog_eyebrow: 'Course catalog', catalog_title: 'Choose your next step.',
      catalog_description: 'Explore published courses and find a topic that motivates you.',
      create_my_account: 'Create my account', search_course_label: 'Search courses',
      search_course: 'Search courses...', filter_category_label: 'Filter by category',
      all_categories: 'All categories', catalog_empty: 'No courses match your search.',
      closing_eyebrow: 'Your next step starts here', closing_title: 'Ready to get started?',
      closing_description: 'Create your student space to track your progress and keep learning.',
      login_to_space: 'Log in to my space', course_start: 'Get started',
      modules: 'modules', hours: 'h'
    }
  };

  function publishedCourses() {
    return DC.load().catalog
      .filter(course => course.status === 'approved')
      .sort((a, b) => a.title.localeCompare(b.title, 'fr'));
  }

  function render() {
    const locale = appearance.getLanguage() === 'fr' ? 'fr' : 'en';
    const query = search.value.trim().toLocaleLowerCase(locale);
    const selectedCategory = category.value;
    const courses = publishedCourses().filter(course => {
      const matchesQuery = `${course.title} ${course.description} ${course.category}`.toLocaleLowerCase(locale).includes(query);
      return matchesQuery && (!selectedCategory || course.category === selectedCategory);
    });

    grid.innerHTML = courses.map(course => `
      <article class="course-card">
        <div class="course-card-top"><span class="course-category">${esc(course.category)}</span><span class="course-level">${esc(course.level)}</span></div>
        <h3>${esc(course.title)}</h3>
        <p>${esc(course.description)}</p>
        <div class="course-meta"><span>${Number(course.modules) || (course.curriculum || []).length} ${appearance.t('modules')}</span><span>${Number(course.hours) || 0} ${appearance.t('hours')}</span></div>
        <a class="course-cta" href="${DC.getSession() ? DC.spaceUrl(DC.getSession().role) : 'signup.html'}">${appearance.t('course_start')} <span aria-hidden="true">→</span></a>
      </article>`).join('');
    empty.hidden = courses.length > 0;
  }

  appearance = window.DropCoursAppearance.initialize(translations, () => {
    if (appearance) render();
  });
  const categories = [...new Set(publishedCourses().map(course => course.category).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'fr'));
  categories.forEach(value => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = value;
    category.append(option);
  });
  search.addEventListener('input', render);
  category.addEventListener('change', render);
  document.querySelector('#current-year').textContent = String(new Date().getFullYear());
  render();
})();
