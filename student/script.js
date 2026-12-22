(() => {
  'use strict';
  if (window.DROPCOURS_ACCESS_DENIED || !document.querySelector('[data-student-app]')) return;

  const DC = window.DropCours;
  const session = DC.getSession();
  if (!session || session.role !== 'student') {
    location.href = '../login.html';
    return;
  }

  const $ = selector => document.querySelector(selector);
  const esc = DC.core.esc;
  const app = $('.student-app');
  const page = app.dataset.studentPage;
  const profileMessage = $('#profile-message');
  const readsStorageKey = 'dropcours_student_notification_reads';
  let profileMessageKey = '';
  let appearance;
  let model;
  let notifications = [];
  let readNotificationIds = new Set();
  const translations = {
    fr: {
      page_title_dashboard: 'DropCours — Tableau de bord étudiant',
      page_title_modules: 'DropCours — Modules et leçons',
      page_title_resources: 'DropCours — Ressources',
      page_title_quizzes: 'DropCours — Quiz et résultats',
      page_title_profile: 'DropCours — Mon profil',
      student_space: 'Espace étudiant', student_navigation: 'Navigation étudiant',
      overview: 'Vue d’ensemble', my_courses: 'Mes formations', my_results: 'Mes résultats',
      my_profile: 'Mon profil', discover_catalog: 'Découvrir le catalogue', logout: 'Se déconnecter',
      learning_space: 'Mon espace d’apprentissage', dashboard: 'Tableau de bord',
      appearance_preferences: 'Préférences d’affichage', theme_toggle: 'Changer le thème',
      welcome_back: 'Ravi·e de vous retrouver', greeting: 'Bonjour',
      welcome_note: 'Suivez votre progression et retrouvez vos formations au même endroit.',
      activity_summary: 'Résumé de votre activité', courses_enrolled: 'Formations suivies',
      courses_completed: 'Formations terminées', lessons_completed: 'Leçons validées',
      average_score: 'Moyenne des quiz', learning_analytics: 'Analyses de progression',
      analytics: 'Analyses', progress_and_performance: 'Progression et résultats',
      progress_by_course: 'Progression par formation',
      progress_by_course_note: 'Avancement enregistré dans chaque formation.',
      quiz_performance: 'Résultats des quiz',
      quiz_performance_note: 'Moyenne et dernières évaluations enregistrées.',
      learning_path: 'Parcours d’apprentissage', course: 'Formation', progress: 'Progression',
      last_lesson: 'Dernière leçon', status: 'Statut', status_completed: 'Terminée',
      status_in_progress: 'En cours', status_not_started: 'À commencer',
      discover: 'À découvrir', discover_note: 'Explorez les autres formations publiées.',
      view_catalog: 'Voir le catalogue', assessments: 'Évaluations', recent_results: 'Résultats récents',
      view_quizzes: 'Voir les quiz', course_content: 'Contenu des formations',
      modules_lessons: 'Modules & leçons',
      modules_note: 'Consultez la structure des formations auxquelles vous êtes inscrit.',
      resources: 'Ressources', learning_material: 'Supports pédagogiques',
      available_resources: 'Ressources disponibles',
      resources_note: 'Retrouvez les supports associés à vos formations.',
      course_quizzes: 'Quiz des formations',
      quizzes_note: 'Consultez les évaluations et résultats déjà enregistrés.',
      results_note: 'Historique des résultats de vos quiz.',
      notifications: 'Notifications', learning_updates: 'Suivi des formations',
      notifications_note: 'Résultats, progression et mises à jour des formations suivies.',
      mark_all_read: 'Tout marquer comme lu', view_all_notifications: 'Voir toutes les notifications',
      your_information: 'Vos informations', full_name: 'Nom complet',
      email_address: 'Adresse e-mail', save_name: 'Enregistrer mon nom',
      student_role: 'Étudiant', open_menu: 'Ouvrir le menu', close_menu: 'Fermer le menu',
      collapse_sidebar: 'Réduire le menu', expand_sidebar: 'Développer le menu',
      search_student_space: 'Rechercher dans mon espace',
      enroll: 'S’inscrire', open_course: 'Continuer', take_quiz: 'Passer le quiz', retake_quiz: 'Repasser le quiz', reminder_notification: 'Votre formateur vous encourage à continuer',
      current_password: 'Mot de passe actuel', new_password: 'Nouveau mot de passe (8 caractères minimum)', change_password: 'Changer mon mot de passe', password_saved: 'Mot de passe modifié.',
      type_text: 'Texte', type_video: 'Vidéo', type_pdf: 'PDF', type_quiz: 'Quiz',
      modules_count: 'modules', lessons_count: 'leçons', lessons: 'leçons',
      not_available: '—', score: 'Score', attempt: 'tentative', attempts: 'tentatives', not_attempted: 'Pas encore passé',
      resource_open: 'Ouvrir la ressource', resource_demo: 'Ressource de démonstration',
      resource_unavailable: 'Ressource indisponible',
      no_enrollments: 'Vous ne suivez pas encore de formation. Parcourez le catalogue pour découvrir les cours disponibles.',
      no_progress: 'Aucune progression disponible pour le moment.',
      no_quiz_results: 'Vos résultats de quiz apparaîtront ici après vos premières évaluations.',
      no_quizzes: 'Aucun quiz n’est disponible dans vos formations pour le moment.',
      no_resources: 'Aucune ressource n’est disponible dans vos formations pour le moment.',
      no_learning_content: 'Le contenu de vos formations apparaîtra ici après votre inscription.',
      no_notifications: 'Vous n’avez pas de nouvelle notification.',
      no_available_courses: 'Aucune autre formation publiée pour le moment.',
      empty_search: 'Aucun élément ne correspond à cette recherche.',
      course_fallback: 'Formation',
      quiz_notification: 'Résultat de quiz enregistré',
      progress_notification: 'Progression de formation mise à jour',
      completion_notification: 'Formation terminée',
      course_update_notification: 'Mise à jour d’une formation suivie',
      missing_profile: 'Votre profil étudiant est introuvable.',
      profile_saved: 'Votre nom a été mis à jour.',
      profile_invalid: 'Le nom doit contenir au moins deux caractères.',
      profile_save_failed: 'Impossible d’enregistrer votre nom. Réessayez.'
    },
    en: {
      page_title_dashboard: 'DropCours — Student dashboard',
      page_title_modules: 'DropCours — Modules and lessons',
      page_title_resources: 'DropCours — Resources',
      page_title_quizzes: 'DropCours — Quizzes and results',
      page_title_profile: 'DropCours — My profile',
      student_space: 'Student space', student_navigation: 'Student navigation',
      overview: 'Overview', my_courses: 'My courses', my_results: 'My results',
      my_profile: 'My profile', discover_catalog: 'Browse the catalog', logout: 'Log out',
      learning_space: 'My learning space', dashboard: 'Dashboard',
      appearance_preferences: 'Display preferences', theme_toggle: 'Toggle theme',
      welcome_back: 'Welcome back', greeting: 'Hello',
      welcome_note: 'Track your progress and find your courses in one place.',
      activity_summary: 'Activity summary', courses_enrolled: 'Courses enrolled',
      courses_completed: 'Courses completed', lessons_completed: 'Lessons completed',
      average_score: 'Average quiz score', learning_analytics: 'Learning analytics',
      analytics: 'Analytics', progress_and_performance: 'Progress and results',
      progress_by_course: 'Progress by course',
      progress_by_course_note: 'Recorded progress for each course.',
      quiz_performance: 'Quiz results',
      quiz_performance_note: 'Average score and most recent saved assessments.',
      learning_path: 'Learning path', course: 'Course', progress: 'Progress',
      last_lesson: 'Last lesson', status: 'Status', status_completed: 'Completed',
      status_in_progress: 'In progress', status_not_started: 'Not started',
      discover: 'Discover', discover_note: 'Explore other published courses.',
      view_catalog: 'Browse catalog', assessments: 'Assessments', recent_results: 'Recent results',
      view_quizzes: 'View quizzes', course_content: 'Course content',
      modules_lessons: 'Modules & lessons',
      modules_note: 'Browse the structure of courses you are enrolled in.',
      resources: 'Resources', learning_material: 'Learning materials',
      available_resources: 'Available resources',
      resources_note: 'Find learning materials associated with your courses.',
      course_quizzes: 'Course quizzes',
      quizzes_note: 'Review assessments and results already recorded.',
      results_note: 'Your quiz results history.',
      notifications: 'Notifications', learning_updates: 'Course updates',
      notifications_note: 'Results, progress and updates for your enrolled courses.',
      mark_all_read: 'Mark all as read', view_all_notifications: 'View all notifications',
      your_information: 'Your information', full_name: 'Full name',
      email_address: 'Email address', save_name: 'Save my name',
      student_role: 'Student', open_menu: 'Open menu', close_menu: 'Close menu',
      collapse_sidebar: 'Collapse menu', expand_sidebar: 'Expand menu',
      search_student_space: 'Search my learning space',
      enroll: 'Enroll', open_course: 'Continue', take_quiz: 'Take the quiz', retake_quiz: 'Retake the quiz', reminder_notification: 'Your teacher encourages you to continue',
      current_password: 'Current password', new_password: 'New password (at least 8 characters)', change_password: 'Change my password', password_saved: 'Password changed.',
      type_text: 'Text', type_video: 'Video', type_pdf: 'PDF', type_quiz: 'Quiz',
      modules_count: 'modules', lessons_count: 'lessons', lessons: 'lessons',
      not_available: '—', score: 'Score', attempt: 'attempt', attempts: 'attempts', not_attempted: 'Not attempted yet',
      resource_open: 'Open resource', resource_demo: 'Demo resource',
      resource_unavailable: 'Resource unavailable',
      no_enrollments: 'You are not enrolled in any courses yet. Browse the catalog to find courses.',
      no_progress: 'No progress is available yet.',
      no_quiz_results: 'Your quiz results will appear here after your first assessments.',
      no_quizzes: 'There are no quizzes in your courses yet.',
      no_resources: 'There are no resources in your courses yet.',
      no_learning_content: 'Your course content will appear here after you enroll.',
      no_notifications: 'You have no new notifications.',
      no_available_courses: 'No other published programming courses are available right now.',
      empty_search: 'No items match your search.',
      course_fallback: 'Course',
      quiz_notification: 'Quiz result recorded',
      progress_notification: 'Course progress updated',
      completion_notification: 'Course completed',
      course_update_notification: 'An enrolled course was updated',
      missing_profile: 'Your student profile could not be found in the demo data.',
      profile_saved: 'Your name has been updated.',
      profile_invalid: 'Your name must contain at least two characters.',
      profile_save_failed: 'Your name could not be saved in this browser.'
    }
  };

  function formatDate(timestamp) {
    const locale = appearance.getLanguage() === 'fr' ? 'fr-FR' : 'en-US';
    return new Date(timestamp).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function formatRelativeDate(timestamp) {
    const locale = appearance.getLanguage() === 'fr' ? 'fr-FR' : 'en-US';
    const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
    const elapsedHours = Math.max(0, Math.floor((Date.now() - timestamp) / 3600000));
    if (elapsedHours < 24) return formatter.format(-elapsedHours, 'hour');
    return formatter.format(-Math.floor(elapsedHours / 24), 'day');
  }

  function percentage(value) {
    return Math.max(0, Math.min(100, Number(value) || 0));
  }

  function allAttempts() {
    return model.enrollments.flatMap(item => item.attempts.map(attempt => ({
      ...attempt,
      courseId: item.course.id,
      courseTitle: item.course.title
    }))).sort((a, b) => Number(b.ts) - Number(a.ts));
  }

  function averageScore(attempts) {
    if (!attempts.length) return null;
    return Math.round(attempts.reduce((sum, attempt) => sum + Number(attempt.score || 0), 0) / attempts.length);
  }

  function renderProgress() {
    const t = appearance.t;
    $('#course-progress-list').innerHTML = model.enrollments.length
      ? model.enrollments.map(item => {
        const progress = percentage(item.progress.progress);
        return `<div class="student-progress-item" data-searchable data-search-text="${esc(item.course.title)}">
          <div class="student-progress-head"><b>${esc(item.course.title)}</b><span>${progress}%</span></div>
          <div class="student-progress-track" role="progressbar" aria-label="${esc(item.course.title)}: ${progress}%" aria-valuenow="${progress}" aria-valuemin="0" aria-valuemax="100"><span style="width:${progress}%"></span></div>
        </div>`;
      }).join('')
      : `<p class="student-empty">${t('no_progress')}</p>`;

    const attempts = allAttempts();
    const average = averageScore(attempts);
    const latest = attempts.slice(0, 5);
    $('#quiz-analytics').innerHTML = `<div class="student-average-score"><span>${t('average_score')}</span><strong>${average === null ? '—' : `${average}%`}</strong></div>
      ${latest.length ? `<div class="student-score-bars">${latest.map(attempt => {
        const score = percentage(attempt.score);
        return `<div class="student-score-row" data-searchable data-search-text="${esc(`${attempt.lessonTitle} ${attempt.courseTitle}`)}"><b>${esc(attempt.lessonTitle)}</b><span>${score}%</span><div class="student-progress-track" role="progressbar" aria-label="${esc(t('score'))}: ${score}%" aria-valuenow="${score}" aria-valuemin="0" aria-valuemax="100"><span style="width:${score}%"></span></div></div>`;
      }).join('')}</div>` : `<p class="student-empty">${t('no_quiz_results')}</p>`}`;
  }

  function courseStatus(progress) {
    const value = percentage(progress);
    return value === 100
      ? `<span class="student-status done">${appearance.t('status_completed')}</span>`
      : value > 0
        ? `<span class="student-status">${appearance.t('status_in_progress')}</span>`
        : `<span class="student-status">${appearance.t('status_not_started')}</span>`;
  }

  function renderCourses() {
    const t = appearance.t;
    const tableBody = $('#courses-table-body');
    if (!tableBody) return;
    tableBody.innerHTML = model.enrollments.map(item => {
      const progress = percentage(item.progress.progress);
      const nextLesson = item.lastLesson ? item.lastLesson.title : t('not_available');
      return `<tr data-searchable data-search-text="${esc(`${item.course.title} ${item.course.category} ${nextLesson}`)}">
        <td class="course-cell"><button type="button" class="student-course-name student-link" data-learn="${esc(item.course.id)}">${esc(item.course.title)}</button><span class="student-course-meta">${esc(item.course.category || '')} · ${Number(item.course.hours) || 0} h</span></td>
        <td><div class="student-table-progress"><div class="student-progress-track" role="progressbar" aria-label="${esc(t('progress'))}: ${progress}%" aria-valuenow="${progress}" aria-valuemin="0" aria-valuemax="100"><span style="width:${progress}%"></span></div><b>${progress}%</b></div></td>
        <td>${esc(nextLesson)}</td><td>${courseStatus(progress)}</td>
      </tr>`;
    }).join('');
    const empty = $('#enrolled-empty');
    empty.textContent = model.enrollments.length ? t('empty_search') : t('no_enrollments');
    empty.hidden = model.enrollments.length > 0;
    const availableCourses = $('#available-courses');
    if (!availableCourses) return;
    availableCourses.innerHTML = model.availableCourses.length
      ? model.availableCourses.map(course => `<article class="student-available-card" data-searchable data-search-text="${esc(`${course.title} ${course.category} ${course.level}`)}"><span>${esc(course.category || '')}</span><h4>${esc(course.title)}</h4><p>${esc(course.level || '')} · ${Number(course.hours) || 0} h</p><button type="button" class="student-button primary" data-enroll="${esc(course.id)}">${t('enroll')}</button></article>`).join('')
      : `<p class="student-empty">${t('no_available_courses')}</p>`;
  }

  function renderResults(limit) {
    const t = appearance.t;
    const results = allAttempts();
    const resultsList = $('#quiz-results');
    if (!resultsList) return;
    const visibleResults = limit === null ? results : results.slice(0, limit === undefined ? 8 : limit);
    resultsList.innerHTML = visibleResults.length ? visibleResults.map(result => `
      <article class="student-result-row" data-searchable data-search-text="${esc(`${result.lessonTitle} ${result.courseTitle}`)}">
        <span class="student-result-icon" aria-hidden="true">✓</span>
        <div class="student-result-copy"><b>${esc(result.lessonTitle)}</b><span>${esc(result.courseTitle)} · ${formatDate(Number(result.ts))}</span></div>
        <strong class="student-result-score">${percentage(result.score)}%</strong>
      </article>`).join('')
      : `<p class="student-empty">${t('no_quiz_results')}</p>`;
  }

  function lessonType(lesson) {
    const type = lesson && lesson.type ? lesson.type : 'text';
    return appearance.t(`type_${type}`) || appearance.t('type_text');
  }

  function enrolledLessons() {
    return model.enrollments.flatMap(item => (item.course.curriculum || []).flatMap(module => (module.lessons || []).map(lesson => ({
      ...lesson,
      courseId: item.course.id,
      courseTitle: item.course.title,
      moduleTitle: module.title
    }))));
  }

  function renderModules() {
    const t = appearance.t;
    const moduleList = $('#module-list');
    if (!moduleList) return;
    moduleList.innerHTML = model.enrollments.length
      ? model.enrollments.map(item => {
        const modules = item.course.curriculum || [];
        const moduleCount = modules.length;
        const searchable = `${item.course.title} ${modules.map(module => `${module.title} ${(module.lessons || []).map(lesson => lesson.title).join(' ')}`).join(' ')}`;
        return `<article class="student-module-course" data-searchable data-search-text="${esc(searchable)}">
          <h3>${esc(item.course.title)}</h3>
          ${modules.length ? modules.map(module => {
            const lessons = module.lessons || [];
            return `<details><summary>${esc(module.title)} <span>${lessons.length} ${t('lessons_count')}</span></summary>
              <ul class="student-lesson-list">${lessons.map(lesson => `<li><button type="button" class="student-link" data-learn="${esc(item.course.id)}" data-lesson="${esc(lesson.id)}">${item.progress.doneLessons.includes(lesson.id) ? '✓ ' : ''}${esc(lesson.title)}</button><span class="student-type-badge">${esc(lessonType(lesson))}</span></li>`).join('')}</ul>
            </details>`;
          }).join('') : `<p class="student-empty">${t('no_learning_content')}</p>`}
          <span class="sr-only">${moduleCount} ${t('modules_count')}</span>
        </article>`;
      }).join('')
      : `<p class="student-empty">${t('no_learning_content')}</p>`;
  }

  function resourceLink(value) {
    if (!value) return { href: null, label: 'resource_demo' };
    try {
      const url = new URL(value, window.location.href);
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
        return { href: null, label: 'resource_unavailable' };
      }
      if (url.hostname === 'dropcours.demo' || url.hostname.endsWith('.dropcours.demo')) {
        return { href: null, label: 'resource_demo' };
      }
      return { href: url.href, label: '' };
    } catch {
      return { href: null, label: 'resource_unavailable' };
    }
  }

  function renderResources() {
    const t = appearance.t;
    const resourcesList = $('#resources-list');
    if (!resourcesList) return;
    const resources = enrolledLessons().filter(lesson => ['video', 'pdf'].includes(lesson.type) || lesson.fileName);
    resourcesList.innerHTML = resources.length
      ? resources.map(resource => {
        const link = resourceLink(resource.url);
        const label = resource.fileName || resource.moduleTitle;
        return `<article class="student-resource-card" data-searchable data-search-text="${esc(`${resource.title} ${resource.courseTitle} ${resource.type} ${label || ''}`)}">
          <span>${esc(lessonType(resource))}</span><h3>${esc(resource.title)}</h3>
          <p>${esc(resource.courseTitle)}${label ? ` · ${esc(label)}` : ''}</p>
          ${link.href ? `<a href="${esc(link.href)}" target="_blank" rel="noopener noreferrer">${t('resource_open')}</a>` : `<span class="student-resource-unavailable">${t(link.label)}</span>`}
        </article>`;
      }).join('')
      : `<p class="student-empty">${t('no_resources')}</p>`;
  }

  function renderQuizzes() {
    const t = appearance.t;
    const quizzesList = $('#quizzes-list');
    if (!quizzesList) return;
    const attempts = allAttempts();
    const quizzes = enrolledLessons().filter(lesson => lesson.type === 'quiz');
    quizzesList.innerHTML = quizzes.length
      ? quizzes.map(quiz => {
        const quizAttempts = attempts.filter(attempt => attempt.lessonId === quiz.id && attempt.courseId === quiz.courseId);
        const latest = quizAttempts[0];
        const attemptLabel = quizAttempts.length === 1 ? t('attempt') : t('attempts');
        const detail = latest ? `${quizAttempts.length} ${attemptLabel} · ${t('score')} ${percentage(latest.score)}%`
          : t('not_attempted');
        return `<article class="student-quiz-card" data-searchable data-search-text="${esc(`${quiz.title} ${quiz.courseTitle}`)}">
          <span aria-hidden="true">✓</span><div><h3>${esc(quiz.title)}</h3><p>${esc(quiz.courseTitle)} · ${detail}</p></div>
          ${latest ? `<strong>${percentage(latest.score)}%</strong>` : ''}
          <button type="button" class="student-button secondary" data-learn="${esc(quiz.courseId)}" data-lesson="${esc(quiz.id)}">${t(latest ? 'retake_quiz' : 'take_quiz')}</button>
        </article>`;
      }).join('')
      : `<p class="student-empty">${t('no_quizzes')}</p>`;
  }

  function makeNotifications() {
    const events = [];
    model.enrollments.forEach(item => {
      const progress = item.progress;
      const progressValue = percentage(progress.progress);
      const lastActive = Number(progress.lastActive);
      if (progressValue === 100 && lastActive > 0) {
        events.push({
          id: `complete:${item.course.id}:${lastActive}`,
          ts: lastActive,
          kind: 'complete',
          title: appearance.t('completion_notification'),
          detail: `${item.course.title} · 100%`
        });
      } else if (progressValue > 0 && lastActive > 0) {
        events.push({
          id: `progress:${item.course.id}:${lastActive}`,
          ts: lastActive,
          kind: 'progress',
          title: appearance.t('progress_notification'),
          detail: `${item.course.title} · ${progressValue}%`
        });
      }

      if (progress.reminderAt) {
        events.push({ id: `reminder:${item.course.id}:${progress.reminderAt}`, ts: progress.reminderAt, kind: 'progress', title: appearance.t('reminder_notification'), detail: item.course.title });
      }

      item.attempts.forEach(attempt => {
        const timestamp = Number(attempt.ts);
        if (!timestamp) return;
        events.push({
          id: `quiz:${attempt.id || `${item.course.id}:${attempt.lessonId}:${timestamp}`}`,
          ts: timestamp,
          kind: 'quiz',
          title: appearance.t('quiz_notification'),
          detail: `${attempt.lessonTitle} · ${item.course.title} · ${percentage(attempt.score)}%`
        });
      });

      const enrolledAt = Number(progress.enrolledAt) || 0;
      (item.course.history || []).forEach((event, index) => {
        const timestamp = Number(event.ts);
        if (!timestamp || timestamp <= enrolledAt || !['edit', 'resubmit', 'update', 'publish', 'approve'].includes(event.action)) return;
        events.push({
          id: `course:${item.course.id}:${event.action}:${timestamp}:${index}`,
          ts: timestamp,
          kind: 'update',
          title: appearance.t('course_update_notification'),
          detail: item.course.title
        });
      });
    });
    return events.sort((a, b) => b.ts - a.ts).slice(0, 30);
  }

  function noticeButton(notification) {
    const unread = !readNotificationIds.has(notification.id);
    return `<button type="button" class="student-notice-button${unread ? ' unread' : ''}" data-notification-id="${esc(notification.id)}">
      <b>${esc(notification.title)}</b><span>${esc(notification.detail)}</span><small>${formatRelativeDate(notification.ts)}</small>
    </button>`;
  }

  function renderNotifications() {
    readNotificationIds = new Set((localStorage.getItem(readsStorageKey) || '').split(',').filter(Boolean));
    notifications = makeNotifications();
    const unreadCount = notifications.filter(item => !readNotificationIds.has(item.id)).length;
    const bell = $('#student-notif-btn');
    bell.classList.toggle('has-unread', unreadCount > 0);
    const notificationLabel = `${appearance.t('notifications')}${unreadCount ? ` (${unreadCount})` : ''}`;
    bell.setAttribute('aria-label', notificationLabel);
    sidebarNotifButton.setAttribute('aria-label', notificationLabel);
    sidebarNotifButton.classList.toggle('has-unread', unreadCount > 0);
    const counter = $('#student-notif-count');
    counter.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
    counter.hidden = unreadCount === 0;
    const dropdown = $('#student-notif-dropdown-list');
    dropdown.innerHTML = notifications.length
      ? notifications.slice(0, 6).map(noticeButton).join('')
      : `<p class="student-dropdown-empty">${appearance.t('no_notifications')}</p>`;
  }

  function readAllNotifications() {
    notifications.forEach(notification => readNotificationIds.add(notification.id));
    localStorage.setItem(readsStorageKey, Array.from(readNotificationIds).join(','));
    renderNotifications();
  }

  function updateSearch() {
    const search = $('#student-global-search');
    const query = search ? search.value.trim().toLocaleLowerCase() : '';
    document.querySelectorAll('[data-searchable]').forEach(item => {
      const value = (item.dataset.searchText || item.textContent).toLocaleLowerCase();
      item.hidden = Boolean(query) && !value.includes(query);
    });
    const courseTable = $('#courses-table-body');
    const courseEmpty = $('#enrolled-empty');
    if (courseTable && courseEmpty) {
      const noVisibleCourses = courseTable.querySelectorAll('tr:not([hidden])').length === 0;
      courseEmpty.hidden = model.enrollments.length > 0 ? !query || !noVisibleCourses : false;
      courseEmpty.textContent = model.enrollments.length ? appearance.t('empty_search') : appearance.t('no_enrollments');
    }
    const searchEmpty = $('#student-search-empty');
    if (searchEmpty) {
      const hasVisibleMatches = Array.from(document.querySelectorAll('[data-searchable]')).some(item => !item.hidden);
      searchEmpty.textContent = appearance.t('empty_search');
      searchEmpty.hidden = !query || hasVisibleMatches;
    }
  }

  function render() {
    model = DC.data.studentDashboard(session.email);
    if (!model) {
      const pageError = $('#student-page-error');
      pageError.textContent = appearance.t('missing_profile');
      pageError.hidden = false;
      if (profileMessage) {
        profileMessage.textContent = appearance.t('missing_profile');
        profileMessage.classList.add('error');
      }
      return;
    }
    $('#student-page-error').hidden = true;
    $('#user-name').textContent = model.learner.name;
    $('#student-menu-name').textContent = model.learner.name;
    $('#student-menu-email').textContent = model.learner.email;
    $('#user-avatar').textContent = model.learner.name.trim().charAt(0).toLocaleUpperCase(appearance.getLanguage());
    const welcomeName = $('#welcome-name');
    if (welcomeName) welcomeName.textContent = model.learner.name.split(/\s+/)[0];
    if ($('#stat-enrollments')) {
      const attempts = allAttempts();
      const completed = model.enrollments.filter(item => percentage(item.progress.progress) === 100).length;
      const lessonsDone = model.enrollments.reduce((total, item) => total + (Number(item.progress.lessonsDone) || 0), 0);
      const average = averageScore(attempts);
      $('#stat-enrollments').textContent = String(model.enrollments.length);
      $('#stat-completed').textContent = String(completed);
      $('#stat-lessons').textContent = String(lessonsDone);
      $('#stat-average-score').textContent = average === null ? '—' : `${average}%`;
      renderProgress();
    }
    renderCourses();
    renderModules();
    renderResources();
    renderQuizzes();
    renderResults(page === 'quizzes' ? null : 4);
    renderNotifications();
    const profileName = $('#profile-name');
    if (profileName && document.activeElement !== profileName) profileName.value = model.learner.name;
    const profileEmail = $('#profile-email');
    if (profileEmail) profileEmail.value = model.learner.email;
    if (profileMessage && profileMessageKey) profileMessage.textContent = appearance.t(profileMessageKey);
    updateSearch();
  }

  function setDropdown(button, dropdown, open) {
    dropdown.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    if (dropdown === notifDropdown) sidebarNotifButton.setAttribute('aria-expanded', String(open));
  }

  const notifButton = $('#student-notif-btn');
  const notifDropdown = $('#student-notif-dropdown');
  const sidebarNotifButton = $('#student-notif-nav');
  const profileButton = $('#student-profile-btn');
  const profileDropdown = $('#student-profile-dropdown');
  notifButton.addEventListener('click', event => {
    event.stopPropagation();
    setDropdown(profileButton, profileDropdown, false);
    setDropdown(notifButton, notifDropdown, notifDropdown.hidden);
  });
  profileButton.addEventListener('click', event => {
    event.stopPropagation();
    setDropdown(notifButton, notifDropdown, false);
    setDropdown(profileButton, profileDropdown, profileDropdown.hidden);
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.student-dropdown-wrap')) {
      setDropdown(notifButton, notifDropdown, false);
      setDropdown(profileButton, profileDropdown, false);
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      setDropdown(notifButton, notifDropdown, false);
      setDropdown(profileButton, profileDropdown, false);
      closeDrawer();
    }
  });
  sidebarNotifButton.addEventListener('click', event => {
    event.stopPropagation();
    closeDrawer();
    setDropdown(profileButton, profileDropdown, false);
    setDropdown(notifButton, notifDropdown, notifDropdown.hidden);
  });
  document.querySelectorAll('[data-mark-all-notifications]').forEach(button => button.addEventListener('click', readAllNotifications));
  document.addEventListener('click', event => {
    const notice = event.target.closest('[data-notification-id]');
    if (!notice) return;
    readNotificationIds.add(notice.dataset.notificationId);
    localStorage.setItem(readsStorageKey, Array.from(readNotificationIds).join(','));
    renderNotifications();
  });

  const collapseButton = $('#collapse-sidebar-btn');
  const collapsedStorageKey = 'dropcours_student_sidebar_collapsed';
  const setSidebarCollapsed = collapsed => {
    app.classList.toggle('is-collapsed', collapsed);
    collapseButton.setAttribute('aria-expanded', String(!collapsed));
    const labelKey = collapsed ? 'expand_sidebar' : 'collapse_sidebar';
    collapseButton.setAttribute('aria-label', appearance ? appearance.t(labelKey) : translations.fr[labelKey]);
    localStorage.setItem(collapsedStorageKey, String(collapsed));
  };
  setSidebarCollapsed(localStorage.getItem(collapsedStorageKey) === 'true');
  collapseButton.addEventListener('click', () => setSidebarCollapsed(!app.classList.contains('is-collapsed')));
  const mobileOpenButton = $('#student-mobile-open');
  const closeDrawer = () => {
    app.classList.remove('drawer-open');
    mobileOpenButton.setAttribute('aria-expanded', 'false');
  };
  mobileOpenButton.addEventListener('click', () => {
    app.classList.add('drawer-open');
    mobileOpenButton.setAttribute('aria-expanded', 'true');
  });
  $('#student-sidebar-close').addEventListener('click', closeDrawer);
  $('#sidebar-backdrop').addEventListener('click', closeDrawer);
  $('#student-profile-dropdown').querySelector('a').addEventListener('click', closeDrawer);
  document.querySelectorAll('[data-nav-link]').forEach(link => link.addEventListener('click', closeDrawer));
  const searchInput = $('#student-global-search');
  if (searchInput) searchInput.addEventListener('input', updateSearch);
  document.querySelectorAll('[data-logout]').forEach(button => button.addEventListener('click', () => {
    DC.logout();
    location.href = '../index.html';
  }));

  appearance = window.DropCoursAppearance.initialize(translations, () => {
    if (!appearance) return;
    const collapsed = app.classList.contains('is-collapsed');
    collapseButton.setAttribute('aria-label', appearance.t(collapsed ? 'expand_sidebar' : 'collapse_sidebar'));
    render();
  });
  const profileForm = $('#profile-form');
  if (profileForm) profileForm.addEventListener('submit', event => {
    event.preventDefault();
    const result = DC.call('updateName', $('#profile-name').value);
    profileMessageKey = result.ok ? 'profile_saved'
      : result.error.includes('nom doit') ? 'profile_invalid'
        : 'profile_save_failed';
    profileMessage.textContent = appearance.t(profileMessageKey);
    profileMessage.classList.toggle('error', !result.ok);
  });
  const passwordForm = $('#password-form');
  if (passwordForm) passwordForm.addEventListener('submit', event => {
    event.preventDefault();
    const { current, next } = passwordForm.elements, message = $('#password-message');
    const result = DC.call('changePassword', current.value, next.value);
    message.textContent = result.ok ? appearance.t('password_saved') : result.error;
    message.classList.toggle('error', !result.ok);
    if (result.ok) passwordForm.reset();
  });
  window.addEventListener('dropcours:statechange', render);
  window.addEventListener('storage', event => {
    if (event.key === readsStorageKey) render();
  });
  render();
})();
