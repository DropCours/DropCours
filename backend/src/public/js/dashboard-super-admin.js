const vueStats = async (root) => {
  const data = await api.get('/super-admin/stats');
  root.innerHTML = `
    ${ui.header('Tableau de bord', 'Vue globale de la plateforme')}
    <div class="stat-grid">
      ${ui.stat('Administrateurs', ui.count(data.utilisateurs, 'role', 'admin'))}
      ${ui.stat('Professeurs', ui.count(data.utilisateurs, 'role', 'teacher'))}
      ${ui.stat('Étudiants', ui.count(data.utilisateurs, 'role', 'student'))}
      ${ui.stat('Cours', ui.sum(data.cours))}
      ${ui.stat('Cours publiés', ui.count(data.cours, 'statut', 'publie'))}
      ${ui.stat('Cours en attente', ui.count(data.cours, 'statut', 'en_attente'))}
      ${ui.stat('Inscriptions', data.inscriptions)}
      ${ui.stat('Catégories', data.categories)}
    </div>`;
};

const vueCours = async (root) => {
  let courses = [];

  const columns = [
    { title: 'Cours', render: (course) => `<strong>${escapeHTML(course.titre)}</strong>` },
    { title: 'Professeur', render: (course) => `${escapeHTML(course.professeur_prenom)} ${escapeHTML(course.professeur_nom)}` },
    { title: 'Catégorie', render: (course) => escapeHTML(course.categorie_nom || '—') },
    { title: 'Statut', render: (course) => ui.statusBadge(course.statut) },
    { title: 'Leçons', render: (course) => course.total_lecons },
    { title: 'Inscrits', render: (course) => course.total_inscrits },
    { title: '', render: (course) => `<button class="button button-danger button-tiny" type="button" data-delete="${course.id}">Supprimer</button>` }
  ];

  const load = async () => {
    courses = (await api.get('/super-admin/cours')).cours;
    root.innerHTML = `
      ${ui.header('Cours', `${courses.length} cours sur la plateforme`)}
      ${ui.table(columns, courses, 'Aucun cours pour le moment.')}`;
  };

  root.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-delete]');
    if (!button) return;
    const course = courses.find((item) => String(item.id) === button.dataset.delete);
    if (!course || !(await ui.confirm(`Supprimer le cours « ${course.titre} » ?`, 'Supprimer'))) return;
    try {
      const data = await api.del(`/super-admin/cours/${course.id}`);
      notify(data.message);
      await load();
    } catch (error) {
      notify(error.message);
    }
  });

  await load();
};

Dashboard.start({
  roles: ['super_admin'],
  views: [
    { id: 'stats', label: 'Statistiques', render: vueStats },
    { id: 'utilisateurs', label: 'Utilisateurs', render: Dashboard.usersView({ base: '/super-admin', roles: ['admin', 'teacher', 'student'] }) },
    { id: 'cours', label: 'Cours', render: vueCours }
  ]
});
