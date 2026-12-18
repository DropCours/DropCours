const vueStats = async (root) => {
  const data = await api.get('/admin/stats');
  root.innerHTML = `
    ${ui.header('Tableau de bord', 'Activité de la plateforme')}
    <div class="stat-grid">
      ${ui.stat('Professeurs', ui.count(data.utilisateurs, 'role', 'teacher'))}
      ${ui.stat('Étudiants', ui.count(data.utilisateurs, 'role', 'student'))}
      ${ui.stat('Cours', ui.sum(data.cours))}
      ${ui.stat('Cours publiés', ui.count(data.cours, 'statut', 'publie'))}
      ${ui.stat('À valider', ui.count(data.cours, 'statut', 'en_attente'))}
      ${ui.stat('Inscriptions', data.inscriptions)}
      ${ui.stat('Catégories', data.categories)}
    </div>
    ${ui.count(data.cours, 'statut', 'en_attente') ? '<p class="notice">Des cours attendent votre validation. <a class="row-link" href="#moderation">Les consulter</a></p>' : ''}`;
};

const vueCategories = async (root) => {
  let categories = [];
  const fields = [{ name: 'nom', label: 'Nom de la catégorie', required: true }];

  const columns = [
    { title: 'Catégorie', render: (category) => `<strong>${escapeHTML(category.nom)}</strong>` },
    { title: 'Cours', render: (category) => category.total_cours },
    { title: 'Créée le', render: (category) => formatDate(category.created_at) },
    {
      title: '',
      render: (category) => `
        <div class="row-actions">
          <button class="button button-ghost button-tiny" type="button" data-action="edit" data-id="${category.id}">Modifier</button>
          <button class="button button-danger button-tiny" type="button" data-action="delete" data-id="${category.id}">Supprimer</button>
        </div>`
    }
  ];

  const load = async () => {
    categories = (await api.get('/admin/categories')).categories;
    root.innerHTML = `
      ${ui.header('Catégories', 'Organisez le catalogue', '<button class="button button-primary button-small" type="button" data-action="create">Nouvelle catégorie</button>')}
      ${ui.table(columns, categories, 'Aucune catégorie pour le moment.')}`;
  };

  root.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const category = categories.find((item) => String(item.id) === button.dataset.id);
    const action = button.dataset.action;
    if (action === 'create') {
      ui.modal({
        title: 'Nouvelle catégorie',
        fields,
        submitLabel: 'Créer',
        onSubmit: async (data) => {
          await api.post('/admin/categories', data);
          notify('Catégorie créée');
          await load();
        }
      });
    }
    if (!category) return;
    if (action === 'edit') {
      ui.modal({
        title: 'Modifier la catégorie',
        fields,
        values: category,
        onSubmit: async (data) => {
          await api.put(`/admin/categories/${category.id}`, data);
          notify('Catégorie mise à jour');
          await load();
        }
      });
    }
    if (action === 'delete' && (await ui.confirm(`Supprimer la catégorie « ${category.nom} » ?`, 'Supprimer'))) {
      try {
        const data = await api.del(`/admin/categories/${category.id}`);
        notify(data.message);
        await load();
      } catch (error) {
        notify(error.message);
      }
    }
  });

  await load();
};

const vueModeration = async (root) => {
  let courses = [];
  let statut = 'en_attente';

  const columns = [
    {
      title: 'Cours',
      render: (course) => `<strong>${escapeHTML(course.titre)}</strong>${course.statut === 'refuse' && course.motif_refus ? `<small class="row-note">Motif : ${escapeHTML(course.motif_refus)}</small>` : ''}`
    },
    { title: 'Professeur', render: (course) => `${escapeHTML(course.professeur_prenom)} ${escapeHTML(course.professeur_nom)}` },
    { title: 'Niveau', render: (course) => escapeHTML(LEVEL_LABELS[course.niveau]) },
    { title: 'Leçons', render: (course) => course.total_lecons },
    { title: 'Statut', render: (course) => ui.statusBadge(course.statut) },
    {
      title: '',
      render: (course) => `
        <div class="row-actions">
          ${course.statut === 'en_attente' ? `<button class="button button-primary button-tiny" type="button" data-action="validate" data-id="${course.id}">Valider</button><button class="button button-ghost button-tiny" type="button" data-action="refuse" data-id="${course.id}">Refuser</button>` : ''}
          ${course.statut === 'publie' ? `<button class="button button-ghost button-tiny" type="button" data-action="unpublish" data-id="${course.id}">Dépublier</button>` : ''}
          <button class="button button-danger button-tiny" type="button" data-action="delete" data-id="${course.id}">Supprimer</button>
        </div>`
    }
  ];

  root.innerHTML = `
    ${ui.header('Modération des cours', 'Validez ou refusez les cours soumis par les professeurs')}
    <div class="toolbar">
      <select data-filter="statut" aria-label="Filtrer par statut">
        <option value="en_attente">En attente</option>
        <option value="publie">Publiés</option>
        <option value="refuse">Refusés</option>
        <option value="brouillon">Brouillons</option>
        <option value="">Tous</option>
      </select>
    </div>
    <div data-zone="courses"></div>`;

  const zone = root.querySelector('[data-zone="courses"]');

  const load = async () => {
    try {
      courses = (await api.get(`/admin/cours${statut ? `?statut=${statut}` : ''}`)).cours;
      zone.innerHTML = ui.table(columns, courses, 'Aucun cours dans cette catégorie.');
    } catch (error) {
      ui.failure(zone, error);
    }
  };

  const run = async (action) => {
    try {
      const data = await action();
      notify(data.message);
      await load();
    } catch (error) {
      notify(error.message);
    }
  };

  root.addEventListener('change', (event) => {
    if (event.target.dataset.filter !== 'statut') return;
    statut = event.target.value;
    load();
  });

  root.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const course = courses.find((item) => String(item.id) === button.dataset.id);
    if (!course) return;
    const action = button.dataset.action;
    if (action === 'validate') run(() => api.patch(`/admin/cours/${course.id}/valider`));
    if (action === 'unpublish') run(() => api.patch(`/admin/cours/${course.id}/depublier`));
    if (action === 'refuse') {
      ui.modal({
        title: `Refuser « ${course.titre} »`,
        fields: [{ name: 'motif', label: 'Motif du refus', type: 'textarea', rows: 4, required: true }],
        submitLabel: 'Refuser',
        onSubmit: async (data) => {
          const result = await api.patch(`/admin/cours/${course.id}/refuser`, data);
          notify(result.message);
          await load();
        }
      });
    }
    if (action === 'delete' && (await ui.confirm(`Supprimer le cours « ${course.titre} » ?`, 'Supprimer'))) {
      run(() => api.del(`/admin/cours/${course.id}`));
    }
  });

  await load();
};

Dashboard.start({
  roles: ['admin', 'super_admin'],
  views: [
    { id: 'stats', label: 'Statistiques', render: vueStats },
    { id: 'utilisateurs', label: 'Utilisateurs', render: Dashboard.usersView({ base: '/admin', roles: ['teacher', 'student'] }) },
    { id: 'categories', label: 'Catégories', render: vueCategories },
    { id: 'moderation', label: 'Modération', render: vueModeration }
  ]
});
