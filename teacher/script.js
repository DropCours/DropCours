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

    const coursesData = [
      { id: 1, title: "Architecture React & TypeScript", category: "Développement Web", students: 342, status: "published", updatedFr: "02 déc. 2026", updatedEn: "Dec 2, 2026" },
      { id: 2, title: "Python pour la Data Science", category: "Data Science", students: 289, status: "published", updatedFr: "01 déc. 2026", updatedEn: "Dec 1, 2026" },
      { id: 3, title: "API REST avec Node.js & Express", category: "Développement Web", students: 215, status: "published", updatedFr: "29 nov. 2026", updatedEn: "Nov 29, 2026" },
      { id: 4, title: "UI/UX Design System", category: "Design UI/UX", students: 184, status: "published", updatedFr: "26 nov. 2026", updatedEn: "Nov 26, 2026" },
      { id: 5, title: "Docker & Kubernetes en pratique", category: "DevOps & Cloud", students: 0, status: "draft", updatedFr: "24 nov. 2026", updatedEn: "Nov 24, 2026" },
      { id: 6, title: "Tests automatisés avec Playwright", category: "Développement Web", students: 0, status: "draft", updatedFr: "20 nov. 2026", updatedEn: "Nov 20, 2026" }
    ];

    const chartSeries = {
      '7d': {
        fr: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
        en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        data: [18, 24, 21, 32, 41, 29, 46]
      },
      '30d': {
        fr: ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'],
        en: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
        data: [112, 148, 136, 189]
      },
      '3m': {
        fr: ['Oct', 'Nov', 'Déc'],
        en: ['Oct', 'Nov', 'Dec'],
        data: [310, 425, 512]
      },
      '1y': {
        fr: ['T1', 'T2', 'T3', 'T4'],
        en: ['Q1', 'Q2', 'Q3', 'Q4'],
        data: [620, 840, 1020, 1248]
      }
    };

    let enrollmentChartInstance = null;

    function renderChart() {
      const ctx = document.getElementById('enrollmentChart');
      if (!ctx || typeof Chart === 'undefined') return;
      const isDark = document.documentElement.classList.contains('dark');
      const primaryColor = isDark ? '#B4C5FF' : '#004AC6';
      const gridColor = isDark ? 'rgba(184, 191, 211, 0.12)' : 'rgba(67, 70, 85, 0.10)';
      const tickColor = isDark ? '#B8BFD3' : '#434655';

      const series = chartSeries[currentRange];
      if (enrollmentChartInstance) enrollmentChartInstance.destroy();

      enrollmentChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
          labels: series[currentLang],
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
              beginAtZero: true,
              grid: { color: gridColor },
              ticks: { color: tickColor, font: { family: 'Instrument Sans', size: 12 } }
            }
          }
        }
      });
    }

    function renderCoursesTable() {
      const searchVal = (document.getElementById('course-table-search')?.value || '').toLowerCase();
      const statusVal = document.getElementById('course-status-filter')?.value || 'all';

      const filtered = coursesData.filter(c => {
        const matchSearch = c.title.toLowerCase().includes(searchVal) || c.category.toLowerCase().includes(searchVal);
        const matchStatus = statusVal === 'all' || c.status === statusVal;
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
          const badgeClass = c.status === 'published' ? 'bg-success-container text-on-success-container' : 'bg-warning-container text-on-warning-container';
          const dotClass = c.status === 'published' ? 'bg-success' : 'bg-warning';
          const statusLabel = c.status === 'published' ? i18n[currentLang].status_published : i18n[currentLang].status_draft;
          const updated = currentLang === 'fr' ? c.updatedFr : c.updatedEn;
          return `
            <tr class="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-state-change">
              <td class="px-gutter-md py-gutter-md font-title text-title-md text-light-on-surface dark:text-dark-on-surface">${c.title}</td>
              <td class="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hidden sm:table-cell">${c.category}</td>
              <td class="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">${c.students}</td>
              <td class="px-gutter-md py-gutter-md">
                <span class="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full ${badgeClass} font-label text-label-md">
                  <span class="w-1.5 h-1.5 rounded-full ${dotClass}" aria-hidden="true"></span>
                  <span>${statusLabel}</span>
                </span>
              </td>
              <td class="px-gutter-md py-gutter-md font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hidden md:table-cell tabular-nums">${updated}</td>
              <td class="px-gutter-md py-gutter-md text-right">
                <button type="button" class="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high" aria-label="${i18n[currentLang].col_actions}">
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

      // Create course modal
      const modal = document.getElementById('create-course-modal');
      const openModal = () => modal.classList.remove('hidden');
      const closeModal = () => modal.classList.add('hidden');
      document.getElementById('open-create-course-btn').addEventListener('click', openModal);
      document.getElementById('close-modal-btn').addEventListener('click', closeModal);
      document.getElementById('cancel-modal-btn').addEventListener('click', closeModal);
      document.getElementById('create-course-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('new-course-title').value.trim();
        const category = document.getElementById('new-course-category').value;
        const status = document.getElementById('new-course-status').value;
        if (!title) return;
        coursesData.unshift({
          id: Date.now(),
          title,
          category,
          students: 0,
          status,
          updatedFr: "02 déc. 2026",
          updatedEn: "Dec 2, 2026"
        });
        document.getElementById('new-course-title').value = '';
        currentPage = 1;
        renderCoursesTable();
        closeModal();
      });

      // Initial render
      applyLanguage(currentLang);
    });
  

}
