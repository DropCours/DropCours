if (window.DROPCOURS_ACCESS_DENIED) { console.warn('Dashboard bloqué par le garde de rôle frontend.'); } else {
function safeGet(key, fallback) {
      try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; }
    }
    function safeSet(key, val) {
      try { localStorage.setItem(key, val); } catch (e) {}
    }

    const i18n = {
      fr: {
        tagline: "Apprendre. Pratiquer. Progresser.",
        sec_main: "Principal",
        sec_content: "Gestion contenu",
        sec_platform: "Plateforme",
        sec_account: "Compte",
        nav_dashboard: "Tableau de bord",
        nav_users: "Utilisateurs",
        nav_students: "Étudiants",
        nav_teachers: "Formateurs",
        nav_courses: "Gestion des cours",
        nav_approvals: "Approbations",
        nav_categories: "Catégories",
        nav_resources: "Ressources",
        nav_complaints: "Signalements",
        nav_announcements: "Annonces",
        nav_notifications: "Notifications",
        nav_activity: "Rapports d'activité",
        nav_profile: "Mon profil",
        nav_settings: "Paramètres",
        nav_support: "Aide & Support",
        page_title: "Administration — Vue d'ensemble",
        search_placeholder: "Rechercher un utilisateur, un cours...",
        notif_title: "Alertes système",
        notif_count: "4 nouvelles",
        notif_1: "Nouveau cours soumis : Docker &amp; Kubernetes.",
        notif_2: "Demande de vérification formateur reçue.",
        time_10m: "Il y a 10 min",
        time_45m: "Il y a 45 min",
        admin_role: "Administrateur",
        logout: "Déconnexion",
        current_date: "Jeudi 3 décembre 2026",
        welcome_title: "Bonjour, Thomas",
        welcome_subtitle: "7 cours en attente d'approbation et 3 signalements ouverts nécessitent votre attention aujourd'hui.",
        btn_export: "Exporter rapport",
        btn_approvals: "Centre d'approbation",
        kpi_users: "Total utilisateurs",
        kpi_users_delta: "+8,4% vs mois dernier",
        kpi_students: "Total étudiants",
        kpi_students_delta: "+312 inscrits ce mois",
        kpi_teachers: "Total formateurs",
        kpi_teachers_sub: "18 demandes à vérifier",
        kpi_courses: "Total des cours",
        kpi_courses_sub: "118 publiés • 14 brouillons",
        kpi_pending: "Approbations",
        kpi_pending_sub: "En attente de validation",
        kpi_active: "Utilisateurs actifs",
        kpi_active_sub: "44,6% actifs sur 30 jours",
        demo_notice: "Données de démonstration",
        analytics_title: "Analytique de la plateforme",
        range_7d: "7j",
        range_30d: "30j",
        range_3m: "3m",
        range_1y: "1an",
        chart_growth_title: "Croissance des utilisateurs",
        chart_growth_sub: "Inscriptions étudiants et formateurs",
        chart_courses_title: "Statut des cours",
        chart_courses_sub: "142 cours au total",
        chart_dist_title: "Utilisateurs par rôle",
        chart_dist_sub: "Base active de 4 892 comptes",
        approvals_title: "Approbation des cours",
        approvals_sub: "Validez ou demandez des modifications avant publication",
        approvals_badge: "7 en attente",
        col_course: "Cours",
        col_teacher: "Formateur",
        col_submitted: "Soumis le",
        col_status: "Statut",
        col_action: "Décision",
        col_category: "Catégorie",
        users_title: "Utilisateurs récents",
        users_sub: "Comptes inscrits et statuts d'accès",
        role_all: "Tous les rôles",
        role_student: "Étudiant",
        role_teacher: "Formateur",
        role_admin: "Admin",
        status_pending: "En attente",
        status_approved: "Approuvé",
        status_rejected: "Rejeté",
        status_active: "Actif",
        status_suspended: "Suspendu",
        btn_review: "Examiner",
        modal_review_eyebrow: "Examen de conformité",
        modal_structure: "Structure vérifiée",
        modal_structure_desc: "6 modules • 24 leçons vidéo • 4 quiz pratiques • 8 ressources PDF jointes. Aucun contenu signalé.",
        btn_reject: "Rejeter",
        btn_approve: "Approuver et publier",
        chart_students_lbl: "Étudiants",
        chart_teachers_lbl: "Formateurs",
        chart_course_labels: ["Publiés", "À corriger", "En attente", "Rejetés"],
        chart_role_labels: ["Étudiants", "Formateurs", "Admins"]
      },
      en: {
        tagline: "Learn. Practice. Progress.",
        sec_main: "Main",
        sec_content: "Content Management",
        sec_platform: "Platform",
        sec_account: "Account",
        nav_dashboard: "Dashboard",
        nav_users: "User Management",
        nav_students: "Student Management",
        nav_teachers: "Teacher Management",
        nav_courses: "Course Management",
        nav_approvals: "Course Approvals",
        nav_categories: "Categories",
        nav_resources: "Learning Resources",
        nav_complaints: "Complaints & Reports",
        nav_announcements: "Announcements",
        nav_notifications: "Notifications",
        nav_activity: "Activity Reports",
        nav_profile: "My Profile",
        nav_settings: "Settings",
        nav_support: "Help & Support",
        page_title: "Administration — Overview",
        search_placeholder: "Search users, courses...",
        notif_title: "System alerts",
        notif_count: "4 new",
        notif_1: "New course submitted: Docker &amp; Kubernetes.",
        notif_2: "Instructor verification request received.",
        time_10m: "10m ago",
        time_45m: "45m ago",
        admin_role: "Administrator",
        logout: "Sign out",
        current_date: "Thursday, December 3, 2026",
        welcome_title: "Welcome back, Thomas",
        welcome_subtitle: "7 courses pending approval and 3 open reports require your attention today.",
        btn_export: "Export Report",
        btn_approvals: "Approval Center",
        kpi_users: "Total Users",
        kpi_users_delta: "+8.4% vs last month",
        kpi_students: "Total Students",
        kpi_students_delta: "+312 joined this month",
        kpi_teachers: "Total Teachers",
        kpi_teachers_sub: "18 awaiting verification",
        kpi_courses: "Total Courses",
        kpi_courses_sub: "118 published • 14 drafts",
        kpi_pending: "Approvals",
        kpi_pending_sub: "Pending review",
        kpi_active: "Active Users",
        kpi_active_sub: "44.6% active over 30 days",
        demo_notice: "Sample demonstration data",
        analytics_title: "Platform Analytics",
        range_7d: "7d",
        range_30d: "30d",
        range_3m: "3m",
        range_1y: "1y",
        chart_growth_title: "User Growth",
        chart_growth_sub: "Student and teacher registrations",
        chart_courses_title: "Course Statistics",
        chart_courses_sub: "142 total courses",
        chart_dist_title: "User Distribution",
        chart_dist_sub: "4,892 active accounts",
        approvals_title: "Course Approval Center",
        approvals_sub: "Approve or request changes before publishing",
        approvals_badge: "7 pending",
        col_course: "Course",
        col_teacher: "Teacher",
        col_submitted: "Submitted",
        col_status: "Status",
        col_action: "Decision",
        col_category: "Category",
        users_title: "Recent Users",
        users_sub: "Registered accounts and access status",
        role_all: "All roles",
        role_student: "Student",
        role_teacher: "Teacher",
        role_admin: "Admin",
        status_pending: "Pending",
        status_approved: "Approved",
        status_rejected: "Rejected",
        status_active: "Active",
        status_suspended: "Suspended",
        btn_review: "Review",
        modal_review_eyebrow: "Compliance Review",
        modal_structure: "Verified Structure",
        modal_structure_desc: "6 modules • 24 video lessons • 4 practical quizzes • 8 attached PDFs. No flagged content.",
        btn_reject: "Reject",
        btn_approve: "Approve & Publish",
        chart_students_lbl: "Students",
        chart_teachers_lbl: "Teachers",
        chart_course_labels: ["Published", "To fix", "Pending", "Rejected"],
        chart_role_labels: ["Students", "Teachers", "Admins"]
      }
    };

    let currentLang = safeGet('dropcours_lang', 'fr');
    let currentRange = '30d';

    /* Données réelles, relues à chaque affichage. */
    const DC = window.DropCours, esc = DC.core.esc;
    const PENDING = ['submitted', 'reviewed'];
    const getApprovals = () => DC.load().catalog.filter(c => PENDING.includes(c.status)).sort((a, b) => b.updatedAt - a.updatedAt);
    const createdBy = role => DC.load().directory.filter(u => u.role === role).map(u => u.createdAt);

    // Chiffres et textes. Appelé après chaque changement de langue ou de données.
    function renderOverview() {
      const fr = currentLang === 'fr', { catalog, directory, users, students, teachers, session } = DC.load();
      const count = (...statuses) => catalog.filter(c => statuses.includes(c.status)).length;
      const month = Date.now() - 30 * 864e5, active = directory.filter(u => u.lastLogin > month).length;
      const pending = count('submitted'), sent = count('reviewed');
      const text = (key, value) => document.querySelectorAll(`[data-i18n="${key}"]`).forEach(el => { el.textContent = value; });
      const value = (key, number) => { document.querySelector(`[data-value="${key}"]`).textContent = number.toLocaleString(fr ? 'fr-FR' : 'en-GB'); };
      document.querySelector('[data-user="name"]').textContent = session.name;
      document.querySelector('[data-user="initials"]').textContent = DC.data.initials(session.name);
      const badge = document.querySelector('[data-badge="pending"]');
      badge.textContent = pending; badge.hidden = !pending;

      text('admin_role', session.title);
      text('current_date', DC.data.today(currentLang));
      text('welcome_title', `${fr ? 'Bonjour' : 'Welcome back'}, ${session.name.split(' ')[0]}`);
      text('welcome_subtitle', fr ? `${pending} cours à vérifier et ${sent} en attente du Super Admin.` : `${pending} courses to review and ${sent} awaiting the Super Admin.`);
      value('kpi_users', users); value('kpi_students', students); value('kpi_teachers', teachers);
      value('kpi_courses', catalog.length); value('kpi_pending', pending + sent); value('kpi_active', active);
      text('kpi_users_delta', `${directory.filter(u => u.createdAt > month).length} ${fr ? 'nouveaux en 30 jours' : 'new in 30 days'}`);
      text('kpi_students_delta', `${createdBy('student').filter(ts => ts > month).length} ${fr ? 'nouveaux en 30 jours' : 'new in 30 days'}`);
      text('kpi_teachers_sub', `${new Set(catalog.map(c => c.ownerEmail)).size} ${fr ? 'avec au moins un cours' : 'with at least one course'}`);
      text('kpi_courses_sub', `${count('approved')} ${fr ? 'publiés' : 'published'}`);
      text('kpi_active_sub', fr ? 'Connectés ces 30 derniers jours' : 'Signed in over the last 30 days');
      text('chart_courses_sub', `${catalog.length} ${fr ? 'cours soumis ou publiés' : 'submitted or published courses'}`);
      text('chart_dist_sub', `${users} ${fr ? 'comptes' : 'accounts'}`);
      text('approvals_badge', `${pending + sent} ${fr ? 'en attente' : 'pending'}`);
      text('approvals_sub', fr ? 'Vérifiez les cours, puis transmettez-les au Super Admin' : 'Review courses, then forward them to the Super Admin');
      document.querySelectorAll('[data-i18n="btn_export"]').forEach(el => { el.closest('a').hidden = true; });
    }

    let growthChart = null, courseChart = null, distChart = null;

    function renderCharts() {
      if (typeof Chart === 'undefined') return;
      const isDark = document.documentElement.classList.contains('dark');
      const primary = isDark ? '#B4C5FF' : '#004AC6';
      const secondary = isDark ? '#FFB596' : '#495C95';
      const gridColor = isDark ? 'rgba(184, 191, 211, 0.12)' : 'rgba(67, 70, 85, 0.10)';
      const tickColor = isDark ? '#B8BFD3' : '#434655';

      // 1. User Growth
      const gCtx = document.getElementById('userGrowthChart');
      if (gCtx) {
        if (growthChart) growthChart.destroy();
        const s = DC.data.timeline(createdBy('student'), currentRange, currentLang), t = DC.data.timeline(createdBy('teacher'), currentRange, currentLang);
        growthChart = new Chart(gCtx, {
          type: 'line',
          data: {
            labels: s.labels,
            datasets: [
              { label: i18n[currentLang].chart_students_lbl, data: s.data, borderColor: primary, backgroundColor: isDark ? 'rgba(180,197,255,0.12)' : 'rgba(0,74,198,0.08)', fill: true, tension: 0.35, borderWidth: 2.5 },
              { label: i18n[currentLang].chart_teachers_lbl, data: t.data, borderColor: secondary, backgroundColor: 'transparent', tension: 0.35, borderWidth: 2, borderDash: [4, 4] }
            ]
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { labels: { color: tickColor, font: { family: 'Instrument Sans', size: 12 } } } },
            scales: {
              x: { grid: { display: false }, ticks: { color: tickColor } },
              y: { beginAtZero: true, grid: { color: gridColor }, ticks: { color: tickColor, precision: 0 } }
            }
          }
        });
      }

      // 2. Course Stats
      const cCtx = document.getElementById('courseStatsChart');
      if (cCtx) {
        if (courseChart) courseChart.destroy();
        courseChart = new Chart(cCtx, {
          type: 'bar',
          data: {
            labels: i18n[currentLang].chart_course_labels,
            datasets: [{
              data: [['approved'], ['changes_requested'], PENDING, ['rejected']].map(list => DC.load().catalog.filter(c => list.includes(c.status)).length),
              backgroundColor: ['#15803D', '#495C95', '#B45309', '#BA1A1A'],
              borderRadius: 6
            }]
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { grid: { display: false }, ticks: { color: tickColor, font: { size: 11 } } },
              y: { beginAtZero: true, grid: { color: gridColor }, ticks: { color: tickColor, precision: 0 } }
            }
          }
        });
      }

      // 3. User Distribution
      const dCtx = document.getElementById('userDistChart');
      if (dCtx) {
        if (distChart) distChart.destroy();
        distChart = new Chart(dCtx, {
          type: 'doughnut',
          data: {
            labels: i18n[currentLang].chart_role_labels,
            datasets: [{
              data: ['student', 'teacher', 'admin'].map(role => DC.load().directory.filter(u => u.role === role).length),
              backgroundColor: [primary, '#15803D', '#B45309'],
              borderWidth: 0
            }]
          },
          options: {
            responsive: true, maintainAspectRatio: false, cutout: '65%',
            plugins: { legend: { position: 'bottom', labels: { color: tickColor, boxWidth: 10, font: { family: 'Instrument Sans', size: 11 } } } }
          }
        });
      }
    }

    function renderApprovals() {
      const tbody = document.getElementById('approvals-tbody');
      tbody.innerHTML = getApprovals().map(item => {
        const statusMap = {
          submitted: { cls: 'bg-warning-container text-on-warning-container', dot: 'bg-warning', lbl: currentLang === 'fr' ? 'À vérifier' : 'To review' },
          reviewed: { cls: 'bg-success-container text-on-success-container', dot: 'bg-success', lbl: currentLang === 'fr' ? 'Transmis' : 'Forwarded' }
        };
        const st = statusMap[item.status];
        const dt = DC.data.shortDate(item.updatedAt, currentLang);
        return `
          <tr class="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors">
            <td class="px-gutter-md py-gutter-md font-title text-title-md text-light-on-surface dark:text-dark-on-surface">${esc(item.title)}</td>
            <td class="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hidden sm:table-cell">${esc(item.ownerName)}</td>
            <td class="px-gutter-md py-gutter-md font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hidden md:table-cell tabular-nums">${dt}</td>
            <td class="px-gutter-md py-gutter-md">
              <span class="inline-flex items-center gap-1.5 px-gutter-sm py-0.5 rounded-full ${st.cls} font-label text-label-md">
                <span class="w-1.5 h-1.5 rounded-full ${st.dot}" aria-hidden="true"></span>
                <span>${st.lbl}</span>
              </span>
            </td>
            <td class="px-gutter-md py-gutter-md text-right">
              <button type="button" data-course="${esc(item.id)}" class="px-gutter-sm py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-primary dark:text-dark-primary hover:bg-light-secondary-container/40 dark:hover:bg-dark-secondary-container/40 transition-colors">${i18n[currentLang].btn_review}</button>
            </td>
          </tr>
        `;
      }).join('') || `<tr><td colspan="5" class="px-gutter-md py-gutter-md font-body text-body-md">${currentLang === 'fr' ? 'Aucun cours en attente.' : 'No pending course.'}</td></tr>`;
    }

    function renderUsers() {
      const roleFilter = document.getElementById('user-role-filter')?.value || 'all';
      const filtered = DC.load().directory.filter(u => ['student', 'teacher'].includes(u.role) && (roleFilter === 'all' || u.role === roleFilter)).slice(0, 5);
      const list = document.getElementById('users-list');
      list.innerHTML = filtered.map(u => {
        const isActive = u.active;
        const badgeCls = isActive ? 'bg-success-container text-on-success-container' : 'bg-light-error-container text-light-on-error-container';
        const statusLbl = isActive ? i18n[currentLang].status_active : i18n[currentLang].status_suspended;
        const roleLbl = u.role === 'teacher' ? i18n[currentLang].role_teacher : i18n[currentLang].role_student;
        return `
          <div class="p-gutter-md flex items-center justify-between gap-gutter-sm hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors">
            <div class="flex items-center gap-gutter-sm min-w-0">
              <div class="w-9 h-9 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-primary dark:text-dark-primary font-label text-label-md flex items-center justify-center shrink-0">${esc(DC.data.initials(u.name))}</div>
              <div class="min-w-0">
                <p class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">${esc(u.name)}</p>
                <p class="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">${roleLbl} • ${esc(u.email)}</p>
              </div>
            </div>
            <span class="inline-flex items-center px-gutter-sm py-0.5 rounded-full ${badgeCls} font-label text-label-sm shrink-0">${statusLbl}</span>
          </div>
        `;
      }).join('');
    }

    function applyLanguage(lang) {
      currentLang = lang;
      safeSet('dropcours_lang', lang);
      document.documentElement.lang = lang;
      document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (i18n[lang][key] !== undefined) el.innerHTML = i18n[lang][key];
      });
      document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        const key = el.getAttribute('data-i18n-placeholder');
        if (i18n[lang][key] !== undefined) el.setAttribute('placeholder', i18n[lang][key]);
      });

      const frBtn = document.getElementById('lang-fr-btn');
      const enBtn = document.getElementById('lang-en-btn');
      if (lang === 'fr') {
        frBtn.className = 'px-gutter-sm py-1 rounded-sm font-label text-label-md bg-light-surface dark:bg-dark-surface text-light-primary dark:text-dark-primary shadow-sm';
        enBtn.className = 'px-gutter-sm py-1 rounded-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface';
      } else {
        enBtn.className = 'px-gutter-sm py-1 rounded-sm font-label text-label-md bg-light-surface dark:bg-dark-surface text-light-primary dark:text-dark-primary shadow-sm';
        frBtn.className = 'px-gutter-sm py-1 rounded-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface';
      }

      renderApprovals();
      renderUsers();
      renderCharts();
      renderOverview();
    }

    document.addEventListener('DOMContentLoaded', () => {
      if (window.lucide) lucide.createIcons();

      if (safeGet('dropcours_theme', 'light') === 'dark') {
        document.documentElement.classList.add('dark');
      }
      document.getElementById('theme-toggle-btn').addEventListener('click', () => {
        const isDark = document.documentElement.classList.toggle('dark');
        safeSet('dropcours_theme', isDark ? 'dark' : 'light');
        renderCharts();
      });

      document.getElementById('lang-fr-btn').addEventListener('click', () => applyLanguage('fr'));
      document.getElementById('lang-en-btn').addEventListener('click', () => applyLanguage('en'));

      // Drawer & Collapse
      const sidebar = document.getElementById('sidebar');
      const backdrop = document.getElementById('sidebar-backdrop');
      const openDrawer = () => { sidebar.classList.remove('-translate-x-full'); backdrop.classList.remove('hidden'); };
      const closeDrawer = () => { sidebar.classList.add('-translate-x-full'); backdrop.classList.add('hidden'); };
      document.getElementById('open-drawer-btn').addEventListener('click', openDrawer);
      document.getElementById('close-drawer-btn').addEventListener('click', closeDrawer);
      backdrop.addEventListener('click', closeDrawer);

      let isCollapsed = false;
      document.getElementById('collapse-sidebar-btn').addEventListener('click', () => {
        isCollapsed = !isCollapsed;
        sidebar.classList.toggle('w-[260px]', !isCollapsed);
        sidebar.classList.toggle('w-[76px]', isCollapsed);
        document.querySelectorAll('.sidebar-label').forEach(el => el.classList.toggle('hidden', isCollapsed));
      });

      // Dropdowns
      const notifBtn = document.getElementById('notif-btn');
      const notifDrop = document.getElementById('notif-dropdown');
      const profBtn = document.getElementById('profile-btn');
      const profDrop = document.getElementById('profile-dropdown');
      notifBtn.addEventListener('click', e => { e.stopPropagation(); profDrop.classList.add('hidden'); notifDrop.classList.toggle('hidden'); });
      profBtn.addEventListener('click', e => { e.stopPropagation(); notifDrop.classList.add('hidden'); profDrop.classList.toggle('hidden'); });
      document.addEventListener('click', () => { notifDrop.classList.add('hidden'); profDrop.classList.add('hidden'); });

      // Range buttons
      document.querySelectorAll('.range-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          currentRange = btn.getAttribute('data-range');
          document.querySelectorAll('.range-btn').forEach(b => {
            b.className = 'range-btn px-gutter-sm py-1 rounded-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface';
          });
          btn.className = 'range-btn px-gutter-sm py-1 rounded-sm font-label text-label-md bg-light-secondary-container dark:bg-dark-secondary-container text-light-primary dark:text-dark-primary';
          renderCharts();
        });
      });

      document.getElementById('user-role-filter').addEventListener('change', renderUsers);

      document.getElementById('approvals-tbody').addEventListener('click', e => {
        const button = e.target.closest('[data-course]');
        if (button) DC.openCourse(button.dataset.course);
      });
      window.addEventListener('dropcours:statechange', () => applyLanguage(currentLang));

      applyLanguage(currentLang);
    });
  

}
