(() => {
  'use strict';
  const app = document.querySelector('[data-student-app]');
  const contentTemplate = document.querySelector('#student-page-content');
  if (!app || !contentTemplate) return;

  const page = app.dataset.studentPage;
  const pages = {
    overview: { titleKey: 'dashboard', title: 'Tableau de bord' },
    modules: { titleKey: 'modules_lessons', title: 'Modules & leçons' },
    resources: { titleKey: 'available_resources', title: 'Ressources disponibles' },
    quizzes: { titleKey: 'course_quizzes', title: 'Quiz des formations' },
    profile: { titleKey: 'my_profile', title: 'Mon profil' }
  };
  const currentPage = pages[page];
  if (!currentPage) throw new Error(`Unknown student dashboard page: ${page}`);

  const content = contentTemplate.innerHTML;
  const active = name => page === name ? ' active' : '';
  const current = name => page === name ? ' aria-current="page"' : '';

  app.innerHTML = `
    <div class="student-backdrop" id="sidebar-backdrop"></div>
    <aside class="student-sidebar" id="sidebar" aria-label="Navigation étudiant" data-i18n-aria-label="student_navigation">
      <div class="student-brand-row">
        <a class="student-brand" href="../index.html">
          <span class="student-brand-mark" aria-hidden="true"><img src="../assets/dropcours-mark.svg" alt=""></span>
          <span class="sidebar-label student-brand-copy"><b>DropCours</b><small data-i18n="student_space">Espace étudiant</small></span>
        </a>
        <button id="student-sidebar-close" class="student-icon-button student-mobile-only" type="button" aria-label="Fermer le menu" data-i18n-aria-label="close_menu">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
        </button>
        <button id="collapse-sidebar-btn" class="student-icon-button student-desktop-only" type="button" aria-label="Réduire le menu" aria-expanded="true" data-i18n-aria-label="collapse_sidebar" data-i18n-title="collapse_sidebar">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m5-11 2 3-2 3"/></svg>
        </button>
      </div>
      <nav class="student-nav">
        <a class="${active('overview').trim()}" href="index.html#dashboard" data-nav-link${current('overview')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z"/></svg><span class="sidebar-label" data-i18n="overview">Vue d’ensemble</span></a>
        <a href="index.html#formations" data-nav-link><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z"/><path d="M4 5.5V21m4-14h8m-8 4h8"/></svg><span class="sidebar-label" data-i18n="my_courses">Mes formations</span></a>
        <a class="${active('modules').trim()}" href="modules.html" data-nav-link${current('modules')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/></svg><span class="sidebar-label" data-i18n="modules_lessons">Modules &amp; leçons</span></a>
        <a class="${active('resources').trim()}" href="resources.html" data-nav-link${current('resources')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h10l4 4v14H5z"/><path d="M14 3v5h5m-10 4h6m-6 4h6"/></svg><span class="sidebar-label" data-i18n="resources">Ressources</span></a>
        <a class="${page === 'quizzes' && location.hash === '#results' ? '' : active('quizzes').trim()}" href="quizzes.html#quizzes" data-nav-link${page === 'quizzes' && location.hash === '#results' ? '' : current('quizzes')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11 11 13 15 9"/><path d="M5 3h14v18H5zM9 3V2h6v1"/></svg><span class="sidebar-label" data-i18n="quizzes">Quiz</span></a>
        <a class="${page === 'quizzes' && location.hash === '#results' ? 'active' : ''}" href="quizzes.html#results" data-nav-link${page === 'quizzes' && location.hash === '#results' ? ' aria-current="location"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V5m0 14h17"/><path d="m7 15 4-4 3 2 6-7"/></svg><span class="sidebar-label" data-i18n="my_results">Mes résultats</span></a>
        <button id="student-notif-nav" type="button" aria-label="Notifications" aria-expanded="false" aria-controls="student-notif-dropdown" data-i18n-aria-label="notifications"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4"/></svg><span class="sidebar-label" data-i18n="notifications">Notifications</span></button>
        <a class="${active('profile').trim()}" href="profile.html" data-nav-link${current('profile')}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg><span class="sidebar-label" data-i18n="my_profile">Mon profil</span></a>
      </nav>
      <div class="student-sidebar-bottom">
        <a href="../index.html#formations" class="student-catalog-link"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3h7v7m0-7L10 14"/><path d="M19 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h6"/></svg><span class="sidebar-label" data-i18n="discover_catalog">Découvrir le catalogue</span></a>
        <button type="button" class="student-logout" data-logout><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17l5-5-5-5m5 5H3"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/></svg><span class="sidebar-label" data-i18n="logout">Se déconnecter</span></button>
      </div>
    </aside>
    <div class="student-main">
      <header class="student-topbar">
        <div class="student-topbar-left">
          <button id="student-mobile-open" class="student-icon-button student-mobile-only" type="button" aria-label="Ouvrir le menu" aria-expanded="false" aria-controls="sidebar" data-i18n-aria-label="open_menu">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
          </button>
          <div><span class="student-eyebrow" data-i18n="learning_space">Mon espace d’apprentissage</span><h1 data-i18n="${currentPage.titleKey}">${currentPage.title}</h1></div>
        </div>
        <label class="student-search"${page === 'profile' ? ' hidden' : ''}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
          <input id="student-global-search" type="search" placeholder="Rechercher dans mon espace" aria-label="Rechercher dans mon espace" data-i18n-placeholder="search_student_space" data-i18n-aria-label="search_student_space">
        </label>
        <div class="student-topbar-actions">
          <div class="appearance-controls" role="group" aria-label="Préférences d’affichage" data-i18n-aria-label="appearance_preferences">
            <button id="lang-fr-btn" type="button" data-language="fr" aria-pressed="true" aria-label="Français">FR</button>
            <button id="lang-en-btn" type="button" data-language="en" aria-pressed="false" aria-label="English">EN</button>
            <button id="theme-toggle-btn" class="theme-toggle" type="button" data-theme-toggle aria-pressed="false" aria-label="Changer le thème" data-i18n-aria-label="theme_toggle" data-i18n-title="theme_toggle">
              <svg class="icon-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.9 13A8.5 8.5 0 0 1 11 3.1 8.5 8.5 0 1 0 20.9 13Z"/></svg>
              <svg class="icon-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l-1.42-1.42m11.3-11.3 1.42-1.42"/></svg>
            </button>
          </div>
          <div class="student-dropdown-wrap">
            <button id="student-notif-btn" class="student-icon-button student-notif-trigger" type="button" aria-label="Notifications" aria-expanded="false" aria-controls="student-notif-dropdown" data-i18n-aria-label="notifications">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4"/></svg>
              <span class="student-notif-count" id="student-notif-count" hidden>0</span>
            </button>
            <div class="student-dropdown student-notif-dropdown" id="student-notif-dropdown" hidden>
              <div class="student-dropdown-heading"><strong data-i18n="notifications">Notifications</strong><button type="button" data-mark-all-notifications data-i18n="mark_all_read">Tout marquer comme lu</button></div>
              <div id="student-notif-dropdown-list" class="student-dropdown-list"></div>
            </div>
          </div>
          <div class="student-dropdown-wrap">
            <button id="student-profile-btn" class="student-profile-trigger" type="button" aria-expanded="false" aria-controls="student-profile-dropdown">
              <span class="student-avatar" id="user-avatar">É</span><span class="student-profile-meta"><b id="user-name">Étudiant</b><small data-i18n="student_role">Étudiant</small></span>
              <svg class="student-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>
            </button>
            <div class="student-dropdown student-profile-dropdown" id="student-profile-dropdown" hidden>
              <div class="student-profile-summary"><b id="student-menu-name">Étudiant</b><small id="student-menu-email"></small></div>
              <a href="profile.html" data-i18n="my_profile">Mon profil</a>
              <button type="button" data-logout data-i18n="logout">Se déconnecter</button>
            </div>
          </div>
        </div>
      </header>
      <main class="student-content">${content}
        <p id="student-page-error" class="student-empty" hidden></p>
        <p id="student-search-empty" class="student-empty" hidden></p>
      </main>
    </div>`;
})();
