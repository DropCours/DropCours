if (window.DROPCOURS_ACCESS_DENIED) { console.warn('Dashboard bloqué par le garde de rôle frontend.'); } else {
// Safe storage helpers
    function safeGet(key, fallback) {
      try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; }
    }
    function safeSet(key, val) {
      try { localStorage.setItem(key, val); } catch (e) {}
    }

    // Bilingual Dictionary (FR default / EN)
    const i18n = {
      fr: {
        tagline: "Apprendre. Pratiquer. Progresser.",
        nav_main_label: "Menu principal",
        nav_account_label: "Compte",
        nav_dashboard: "Tableau de bord",
        nav_courses: "Mes cours",
        nav_modules: "Modules & Leçons",
        nav_resources: "Ressources",
        nav_quizzes: "Exercices & Quiz",
        nav_assessments: "Évaluations",
        nav_students: "Mes étudiants",
        nav_progress: "Progression",
        nav_messages: "Messages",
        nav_notifications: "Notifications",
        nav_profile: "Mon profil",
        nav_settings: "Paramètres",
        nav_support: "Aide & Support",
        page_title: "Tableau de bord",
        search_placeholder: "Rechercher un cours, un étudiant...",
        notif_title: "Notifications récentes",
        notif_unread: "5 non lues",
        notif_1: "Camille Laurent s'est inscrite à Architecture React.",
        notif_2: "Quiz #4 soumis par 12 étudiants.",
        teacher_role: "Formateur Principal",
        logout: "Déconnexion",
        current_date: "Mercredi 2 décembre 2026",
        welcome_title: "Bonjour, Marc-Antoine",
        welcome_subtitle: "Vos cohortes progressent bien cette semaine. Voici l'aperçu de vos cours et de vos étudiants.",
        btn_create_course: "Créer un cours",
        kpi_total_courses: "Total des cours",
        kpi_courses_delta: "+2 ajoutés ce mois-ci",
        kpi_total_students: "Total étudiants",
        kpi_students_delta: "+14,2% vs mois dernier",
        kpi_published: "Cours publiés",
        kpi_published_sub: "77,8% du catalogue actif",
        kpi_drafts: "Cours en brouillon",
        kpi_drafts_sub: "2 prêts pour relecture",
        demo_notice: "Données de démonstration",
        chart_title: "Évolution des inscriptions",
        chart_subtitle: "Nouvelles inscriptions étudiantes sur la période sélectionnée",
        range_7d: "7j",
        range_30d: "30j",
        range_3m: "3m",
        range_1y: "1an",
        perf_title: "Performance des cours",
        perf_subtitle: "Taux de complétion moyen",
        perf_avg: "Moyenne globale : 75,3%",
        view_details: "Voir les détails",
        recent_courses_title: "Cours récents",
        recent_courses_subtitle: "Gérez vos formations actives et vos brouillons",
        filter_search: "Filtrer les cours...",
        filter_all: "Tous les statuts",
        status_published: "Publié",
        status_draft: "Brouillon",
        col_title: "Titre du cours",
        col_category: "Catégorie",
        col_students: "Étudiants",
        col_status: "Statut",
        col_updated: "Mise à jour",
        col_actions: "Actions",
        empty_title: "Aucun cours trouvé",
        empty_desc: "Essayez de modifier vos critères de recherche ou de filtre.",
        btn_prev: "Précédent",
        btn_next: "Suivant",
        activity_title: "Activité récente",
        activity_live: "Aujourd'hui",
        act_1: "<strong>Camille Laurent</strong> s'est inscrite au cours <em>Architecture React &amp; TypeScript</em>.",
        act_2: "<strong>Youssef Benali</strong> a terminé la leçon <em>Hooks avancés &amp; Performance</em>.",
        act_3: "<strong>Sarah Moreau</strong> a soumis le quiz <em>Modélisation SQL</em> (18/20).",
        act_4: "Le cours <em>Python pour la Data Science</em> a été mis à jour.",
        time_5m: "Il y a 5 min",
        time_32m: "Il y a 32 min",
        time_1h: "Il y a 1 h",
        time_3h: "Il y a 3 h",
        modal_create_title: "Créer un nouveau cours",
        form_course_title: "Titre du cours",
        form_course_placeholder: "Ex: Maîtriser Docker et Kubernetes",
        btn_cancel: "Annuler",
        btn_save_course: "Enregistrer le cours",
        chart_dataset_label: "Inscriptions",
        of: "sur"
      },
      en: {
        tagline: "Learn. Practice. Progress.",
        nav_main_label: "Main Menu",
        nav_account_label: "Account",
        nav_dashboard: "Dashboard",
        nav_courses: "My Courses",
        nav_modules: "Modules & Lessons",
        nav_resources: "Learning Resources",
        nav_quizzes: "Exercises & Quizzes",
        nav_assessments: "Assessments",
        nav_students: "My Students",
        nav_progress: "Student Progress",
        nav_messages: "Messages",
        nav_notifications: "Notifications",
        nav_profile: "My Profile",
        nav_settings: "Settings",
        nav_support: "Help & Support",
        page_title: "Dashboard",
        search_placeholder: "Search courses, students...",
        notif_title: "Recent notifications",
        notif_unread: "5 unread",
        notif_1: "Camille Laurent enrolled in React Architecture.",
        notif_2: "Quiz #4 submitted by 12 students.",
        teacher_role: "Lead Instructor",
        logout: "Sign out",
        current_date: "Wednesday, December 2, 2026",
        welcome_title: "Welcome back, Marc-Antoine",
        welcome_subtitle: "Your cohorts are progressing steadily this week. Here is your teaching overview.",
        btn_create_course: "Create a Course",
        kpi_total_courses: "Total Courses",
        kpi_courses_delta: "+2 added this month",
        kpi_total_students: "Total Students",
        kpi_students_delta: "+14.2% vs last month",
        kpi_published: "Published Courses",
        kpi_published_sub: "77.8% of active catalog",
        kpi_drafts: "Draft Courses",
        kpi_drafts_sub: "2 ready for review",
        demo_notice: "Sample demonstration data",
        chart_title: "Student Enrollment",
        chart_subtitle: "New student enrollments over the selected period",
        range_7d: "7d",
        range_30d: "30d",
        range_3m: "3m",
        range_1y: "1y",
        perf_title: "Course Performance",
        perf_subtitle: "Average completion rate",
        perf_avg: "Overall average: 75.3%",
        view_details: "View details",
        recent_courses_title: "Recent Courses",
        recent_courses_subtitle: "Manage your active courses and drafts",
        filter_search: "Filter courses...",
        filter_all: "All statuses",
        status_published: "Published",
        status_draft: "Draft",
        col_title: "Course Title",
        col_category: "Category",
        col_students: "Students",
        col_status: "Status",
        col_updated: "Last Updated",
        col_actions: "Actions",
        empty_title: "No courses found",
        empty_desc: "Try adjusting your search or status filter.",
        btn_prev: "Previous",
        btn_next: "Next",
        activity_title: "Recent Activity",
        activity_live: "Today",
        act_1: "<strong>Camille Laurent</strong> enrolled in <em>React &amp; TypeScript Architecture</em>.",
        act_2: "<strong>Youssef Benali</strong> completed the lesson <em>Advanced Hooks &amp; Performance</em>.",
        act_3: "<strong>Sarah Moreau</strong> submitted the <em>SQL Modeling</em> quiz (18/20).",
        act_4: "The course <em>Python for Data Science</em> was updated.",
        time_5m: "5m ago",
        time_32m: "32m ago",
        time_1h: "1h ago",
        time_3h: "3h ago",
        modal_create_title: "Create a New Course",
        form_course_title: "Course Title",
        form_course_placeholder: "e.g. Mastering Docker & Kubernetes",
        btn_cancel: "Cancel",
        btn_save_course: "Save Course",
        chart_dataset_label: "Enrollments",
        of: "of"
      }
    };

    let currentLang = safeGet('dropcours_lang', 'fr');
    let currentRange = '30d';
    let currentPage = 1;
    const pageSize = 4;

    /* Données réelles, relues à chaque affichage. */
    const DC = window.DropCours, esc = DC.core.esc;
    const email = DC.getSession().email;
    function getCourses() {
      const { catalog, progress } = DC.load();
      return catalog.filter(c => c.ownerEmail === email).sort((a, b) => b.updatedAt - a.updatedAt).map(c => ({
        id: c.id, title: c.title, category: c.category, status: c.status, updatedAt: c.updatedAt,
        progress: progress.filter(p => p.courseId === c.id)
      }));
    }

    // Chiffres, performance et activité récente. Appelé après chaque changement de langue ou de données.
    function renderOverview() {
      const fr = currentLang === 'fr', courses = getCourses(), { progress, learners, session, notifications } = DC.load();
      const mine = courses.flatMap(c => c.progress);
      const count = (...statuses) => courses.filter(c => statuses.includes(c.status)).length;
      const text = (key, value) => document.querySelectorAll(`[data-i18n="${key}"]`).forEach(el => { el.textContent = value; });
      const value = (key, number) => { document.querySelector(`[data-value="${key}"]`).textContent = number.toLocaleString(fr ? 'fr-FR' : 'en-GB'); };
      document.querySelector('[data-user="name"]').textContent = session.name;
      document.querySelector('[data-user="initials"]').textContent = DC.data.initials(session.name);
      const unread = notifications.filter(n => n.toEmail === session.email && !n.readBy.length).length;
      const badge = document.querySelector('[data-badge="unread"]');
      if (badge) { badge.textContent = unread; badge.hidden = !unread; }

      text('current_date', DC.data.today(currentLang));
      text('welcome_title', `${fr ? 'Bonjour' : 'Welcome back'}, ${session.name.split(' ')[0]}`);
      text('welcome_subtitle', fr ? 'Voici l’aperçu de vos cours et de vos étudiants.' : 'Here is an overview of your courses and students.');
      text('teacher_role', fr ? 'Formateur' : 'Teacher');
      value('kpi_total_courses', courses.length);
      value('kpi_total_students', new Set(mine.map(p => p.learnerId)).size);
      value('kpi_published', count('approved'));
      value('kpi_drafts', count('draft'));
      text('kpi_courses_delta', `${count('submitted', 'reviewed')} ${fr ? 'en validation' : 'under review'}`);
      text('kpi_students_delta', `${mine.length} ${fr ? (mine.length > 1 ? 'inscriptions' : 'inscription') : 'enrollments'}`);
      text('kpi_published_sub', `${courses.length ? Math.round((count('approved') / courses.length) * 100) : 0} % ${fr ? 'de vos cours' : 'of your courses'}`);
      text('kpi_drafts_sub', `${count('changes_requested', 'rejected')} ${fr ? 'à corriger' : 'to fix'}`);
      text('perf_avg', `${fr ? 'Moyenne globale' : 'Overall average'} : ${DC.data.average(mine.map(p => p.progress))} %`);

      const muted = 'font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant';
      const followed = courses.filter(c => c.progress.length).sort((a, b) => b.progress.length - a.progress.length).slice(0, 4);
      document.getElementById('performance-list').innerHTML = followed.map(c => {
        const rate = DC.data.average(c.progress.map(p => p.progress));
        return `<div class="flex flex-col gap-gutter-xs">
          <div class="flex items-center justify-between gap-gutter-sm">
            <span class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">${esc(c.title)}</span>
            <span class="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums">${rate}%</span>
          </div>
          <div class="w-full h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
            <div class="h-full rounded-full bg-light-primary dark:bg-dark-primary" style="width: ${rate}%"></div>
          </div></div>`;
      }).join('') || `<p class="${muted}">${fr ? 'Aucun étudiant inscrit pour le moment.' : 'No enrolled students yet.'}</p>`;

      const names = new Map(learners.map(l => [l.id, l.name]));
      const titles = new Map(courses.map(c => [c.id, c.title]));
      const events = progress.filter(p => titles.has(p.courseId)).flatMap(p => [
        { ts: p.enrolledAt, text: fr ? 's’est inscrit(e) à' : 'enrolled in', icon: 'user-plus', p },
        ...(p.lessonsDone ? [{ ts: p.lastActive, text: `${fr ? 'a atteint' : 'reached'} ${p.progress} % ${fr ? 'de' : 'of'}`, icon: 'check-circle', p }] : [])
      ]).sort((a, b) => b.ts - a.ts).slice(0, 4);
      document.getElementById('activity-list').innerHTML = events.map(e => `<li class="flex items-start gap-gutter-sm">
        <div class="w-8 h-8 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0 mt-0.5"><i data-lucide="${e.icon}" class="w-4 h-4" aria-hidden="true"></i></div>
        <div class="min-w-0"><p class="font-body text-body-md text-light-on-surface dark:text-dark-on-surface"><strong>${esc(names.get(e.p.learnerId))}</strong> ${e.text} <em>${esc(titles.get(e.p.courseId))}</em>.</p>
        <span class="font-body text-body-sm text-light-outline dark:text-dark-outline">${esc(DC.core.rel(e.ts))}</span></div></li>`).join('')
        || `<li class="${muted}">${fr ? 'Aucune activité pour le moment.' : 'No activity yet.'}</li>`;
      if (window.lucide) lucide.createIcons();
    }

    let enrollmentChartInstance = null;

    function renderChart() {
      const ctx = document.getElementById('enrollmentChart');
      if (!ctx || typeof Chart === 'undefined') return;
      const isDark = document.documentElement.classList.contains('dark');
      const primaryColor = isDark ? '#B4C5FF' : '#004AC6';
      const gridColor = isDark ? 'rgba(184, 191, 211, 0.12)' : 'rgba(67, 70, 85, 0.10)';
      const tickColor = isDark ? '#B8BFD3' : '#434655';

      const series = DC.data.timeline(getCourses().flatMap(c => c.progress.map(p => p.enrolledAt)), currentRange, currentLang);
      if (enrollmentChartInstance) enrollmentChartInstance.destroy();

      enrollmentChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
          labels: series.labels,
          datasets: [{
            label: i18n[currentLang].chart_dataset_label,
            data: series.data,
            borderColor: primaryColor,
            backgroundColor: isDark ? 'rgba(180, 197, 255, 0.12)' : 'rgba(0, 74, 198, 0.08)',
            borderWidth: 2.5,
            fill: true,
            tension: 0.35,
            pointRadius: 4,
            pointHoverRadius: 6,
            pointBackgroundColor: primaryColor
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: isDark ? '#1E2536' : '#191B23',
              titleColor: '#FFFFFF',
              bodyColor: '#FFFFFF',
              padding: 10,
              cornerRadius: 8
            }
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: tickColor, font: { family: 'Instrument Sans', size: 12 } }
            },
            y: {
              beginAtZero: true, suggestedMax: 5,
              grid: { color: gridColor },
              ticks: { color: tickColor, precision: 0, font: { family: 'Instrument Sans', size: 12 } }
            }
          }
        }
      });
    }

    function renderCoursesTable() {
      const searchVal = (document.getElementById('course-table-search')?.value || '').toLowerCase();
      const statusVal = document.getElementById('course-status-filter')?.value || 'all';

      const filtered = getCourses().filter(c => {
        const matchSearch = c.title.toLowerCase().includes(searchVal) || c.category.toLowerCase().includes(searchVal);
        const matchStatus = statusVal === 'all' || c.status === { published: 'approved', draft: 'draft' }[statusVal];
        return matchSearch && matchStatus;
      });

      const total = filtered.length;
      const maxPage = Math.max(1, Math.ceil(total / pageSize));
      if (currentPage > maxPage) currentPage = maxPage;

      const start = (currentPage - 1) * pageSize;
      const paged = filtered.slice(start, start + pageSize);

      const tbody = document.getElementById('courses-table-body');
      const emptyEl = document.getElementById('courses-empty-state');
      const infoEl = document.getElementById('pagination-info');
      const prevBtn = document.getElementById('prev-page-btn');
      const nextBtn = document.getElementById('next-page-btn');

      if (total === 0) {
        tbody.innerHTML = '';
        emptyEl.classList.remove('hidden');
        emptyEl.classList.add('flex');
        infoEl.textContent = `0 ${i18n[currentLang].of} 0`;
      } else {
        emptyEl.classList.add('hidden');
        emptyEl.classList.remove('flex');
        infoEl.textContent = `${start + 1}–${Math.min(start + pageSize, total)} ${i18n[currentLang].of} ${total}`;
        tbody.innerHTML = paged.map(c => {
          const badgeClass = c.status === 'approved' ? 'bg-success-container text-on-success-container' : 'bg-warning-container text-on-warning-container';
          const dotClass = c.status === 'approved' ? 'bg-success' : 'bg-warning';
          const statusLabel = c.status === 'approved' ? i18n[currentLang].status_published : c.status === 'draft' ? i18n[currentLang].status_draft : DC.STATUS[c.status].label;
          const updated = DC.data.shortDate(c.updatedAt, currentLang);
          return `
            <tr class="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-state-change">
              <td class="px-gutter-md py-gutter-md font-title text-title-md text-light-on-surface dark:text-dark-on-surface">${esc(c.title)}</td>
              <td class="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hidden sm:table-cell">${esc(c.category)}</td>
              <td class="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">${c.progress.length}</td>
              <td class="px-gutter-md py-gutter-md">
                <span class="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full ${badgeClass} font-label text-label-md">
                  <span class="w-1.5 h-1.5 rounded-full ${dotClass}" aria-hidden="true"></span>
                  <span>${statusLabel}</span>
                </span>
              </td>
              <td class="px-gutter-md py-gutter-md font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hidden md:table-cell tabular-nums">${updated}</td>
              <td class="px-gutter-md py-gutter-md text-right">
                <button type="button" data-course="${esc(c.id)}" class="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high" aria-label="${i18n[currentLang].col_actions}">
                  <i data-lucide="more-horizontal" class="w-4 h-4"></i>
                </button>
              </td>
            </tr>
          `;
        }).join('');
      }

      prevBtn.disabled = currentPage <= 1;
      nextBtn.disabled = currentPage >= maxPage;
      if (window.lucide) lucide.createIcons();
    }

    function applyLanguage(lang) {
      currentLang = lang;
      safeSet('dropcours_lang', lang);
      document.documentElement.lang = lang;

      document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (i18n[lang][key] !== undefined) {
          el.innerHTML = i18n[lang][key];
        }
      });

      document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        const key = el.getAttribute('data-i18n-placeholder');
        if (i18n[lang][key] !== undefined) {
          el.setAttribute('placeholder', i18n[lang][key]);
        }
      });

      const frBtn = document.getElementById('lang-fr-btn');
      const enBtn = document.getElementById('lang-en-btn');
      if (lang === 'fr') {
        frBtn.className = 'px-gutter-sm py-1 rounded-sm font-label text-label-md bg-light-surface dark:bg-dark-surface text-light-primary dark:text-dark-primary shadow-sm transition-colors duration-state-change';
        enBtn.className = 'px-gutter-sm py-1 rounded-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change';
      } else {
        enBtn.className = 'px-gutter-sm py-1 rounded-sm font-label text-label-md bg-light-surface dark:bg-dark-surface text-light-primary dark:text-dark-primary shadow-sm transition-colors duration-state-change';
        frBtn.className = 'px-gutter-sm py-1 rounded-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change';
      }

      renderCoursesTable();
      renderChart();
      renderOverview();
    }

    document.addEventListener('DOMContentLoaded', () => {
      if (window.lucide) lucide.createIcons();

      // Theme initialization
      const savedTheme = safeGet('dropcours_theme', 'light');
      if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark');
      }

      document.getElementById('theme-toggle-btn').addEventListener('click', () => {
        const isDark = document.documentElement.classList.toggle('dark');
        safeSet('dropcours_theme', isDark ? 'dark' : 'light');
        renderChart();
      });

      // Language buttons
      document.getElementById('lang-fr-btn').addEventListener('click', () => applyLanguage('fr'));
      document.getElementById('lang-en-btn').addEventListener('click', () => applyLanguage('en'));

      // Sidebar mobile drawer
      const sidebar = document.getElementById('sidebar');
      const backdrop = document.getElementById('sidebar-backdrop');
      const openDrawer = () => {
        sidebar.classList.remove('-translate-x-full');
        backdrop.classList.remove('hidden');
      };
      const closeDrawer = () => {
        sidebar.classList.add('-translate-x-full');
        backdrop.classList.add('hidden');
      };
      document.getElementById('open-drawer-btn').addEventListener('click', openDrawer);
      document.getElementById('close-drawer-btn').addEventListener('click', closeDrawer);
      backdrop.addEventListener('click', closeDrawer);

      // Desktop sidebar collapse
      let isCollapsed = false;
      document.getElementById('collapse-sidebar-btn').addEventListener('click', () => {
        isCollapsed = !isCollapsed;
        sidebar.classList.toggle('w-[260px]', !isCollapsed);
        sidebar.classList.toggle('w-[76px]', isCollapsed);
        document.querySelectorAll('.sidebar-label').forEach(el => {
          el.classList.toggle('hidden', isCollapsed);
        });
      });

      // Dropdowns
      const notifBtn = document.getElementById('notif-btn');
      const notifDrop = document.getElementById('notif-dropdown');
      const profBtn = document.getElementById('profile-btn');
      const profDrop = document.getElementById('profile-dropdown');

      notifBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        profDrop.classList.add('hidden');
        notifDrop.classList.toggle('hidden');
      });
      profBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        notifDrop.classList.add('hidden');
        profDrop.classList.toggle('hidden');
      });
      document.addEventListener('click', () => {
        notifDrop.classList.add('hidden');
        profDrop.classList.add('hidden');
      });

      // Chart range buttons
      document.querySelectorAll('.range-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          currentRange = btn.getAttribute('data-range');
          document.querySelectorAll('.range-btn').forEach(b => {
            b.className = 'range-btn px-gutter-sm py-1 rounded-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors';
          });
          btn.className = 'range-btn px-gutter-sm py-1 rounded-sm font-label text-label-md bg-light-surface dark:bg-dark-surface text-light-primary dark:text-dark-primary shadow-sm transition-colors';
          renderChart();
        });
      });

      // Table search, filter, pagination
      document.getElementById('course-table-search').addEventListener('input', () => {
        currentPage = 1;
        renderCoursesTable();
      });
      document.getElementById('course-status-filter').addEventListener('change', () => {
        currentPage = 1;
        renderCoursesTable();
      });
      document.getElementById('prev-page-btn').addEventListener('click', () => {
        if (currentPage > 1) { currentPage--; renderCoursesTable(); }
      });
      document.getElementById('next-page-btn').addEventListener('click', () => {
        currentPage++;
        renderCoursesTable();
      });

      document.getElementById('open-create-course-btn').addEventListener('click', () => DC.newCourse());
      document.getElementById('courses-table-body').addEventListener('click', e => {
        const button = e.target.closest('[data-course]');
        if (button) DC.openCourse(button.dataset.course);
      });
      window.addEventListener('dropcours:statechange', () => applyLanguage(currentLang));

      // Initial render
      applyLanguage(currentLang);
    });
  

}
