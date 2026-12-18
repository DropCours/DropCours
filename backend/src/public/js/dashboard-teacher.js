const levelOptions = Object.entries(LEVEL_LABELS).map(([value, label]) => ({ value, label }));

const courseFields = (categories) => [
  { name: 'titre', label: 'Titre du cours', required: true },
  { name: 'description', label: 'Description', type: 'textarea', rows: 4 },
  { name: 'niveau', label: 'Niveau', type: 'select', options: levelOptions },
  {
    name: 'categorie_id',
    label: 'Catégorie',
    type: 'select',
    options: [{ value: '', label: 'Aucune' }, ...categories.map((category) => ({ value: category.id, label: category.nom }))]
  }
];

const vueStats = async (root) => {
  const data = await api.get('/teacher/stats');
  root.innerHTML = `
    ${ui.header('Tableau de bord', 'Votre activité de professeur')}
    <div class="stat-grid">
      ${ui.stat('Cours', ui.sum(data.cours))}
      ${ui.stat('Cours publiés', ui.count(data.cours, 'statut', 'publie'))}
      ${ui.stat('En attente', ui.count(data.cours, 'statut', 'en_attente'))}
      ${ui.stat('Brouillons', ui.count(data.cours, 'statut', 'brouillon'))}
      ${ui.stat('Leçons', data.lecons)}
      ${ui.stat('Étudiants inscrits', data.inscrits)}
    </div>
    <p class="notice">Créez un cours, ajoutez vos leçons puis soumettez-le pour validation. <a class="row-link" href="#cours">Mes cours</a></p>`;
};

const vueListeCours = async (root) => {
  let courses = [];
  let categories = [];

  const columns = [
    {
      title: 'Cours',
      render: (course) => `<a class="row-link" href="#cours/${course.id}"><strong>${escapeHTML(course.titre)}</strong></a>${course.statut === 'refuse' && course.motif_refus ? `<small class="row-note">Motif : ${escapeHTML(course.motif_refus)}</small>` : ''}`
    },
    { title: 'Catégorie', render: (course) => escapeHTML(course.categorie_nom || '—') },
    { title: 'Niveau', render: (course) => escapeHTML(LEVEL_LABELS[course.niveau]) },
    { title: 'Statut', render: (course) => ui.statusBadge(course.statut) },
    { title: 'Leçons', render: (course) => course.total_lecons },
    { title: 'Inscrits', render: (course) => course.total_inscrits },
    {
      title: '',
      render: (course) => `
        <div class="row-actions">
          <a class="button button-ghost button-tiny" href="#cours/${course.id}">Ouvrir</a>
          <button class="button button-ghost button-tiny" type="button" data-action="edit" data-id="${course.id}">Modifier</button>
          ${['brouillon', 'refuse'].includes(course.statut) ? `<button class="button button-primary button-tiny" type="button" data-action="submit" data-id="${course.id}">Soumettre</button>` : ''}
          <button class="button button-danger button-tiny" type="button" data-action="delete" data-id="${course.id}">Supprimer</button>
        </div>`
    }
  ];

  const load = async () => {
    const [coursesData, categoriesData] = await Promise.all([api.get('/teacher/cours'), api.get('/public/categories')]);
    courses = coursesData.cours;
    categories = categoriesData.categories;
    root.innerHTML = `
      ${ui.header('Mes cours', 'Créez et gérez vos cours', '<button class="button button-primary button-small" type="button" data-action="create">Nouveau cours</button>')}
      ${ui.table(columns, courses, 'Vous n\'avez pas encore créé de cours.')}`;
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

  root.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    const course = courses.find((item) => String(item.id) === button.dataset.id);
    if (action === 'create') {
      ui.modal({
        title: 'Nouveau cours',
        fields: courseFields(categories),
        submitLabel: 'Créer',
        onSubmit: async (data) => {
          const result = await api.post('/teacher/cours', data);
          window.location.hash = `#cours/${result.cours.id}`;
        }
      });
    }
    if (!course) return;
    if (action === 'edit') {
      ui.modal({
        title: 'Modifier le cours',
        fields: courseFields(categories),
        values: course,
        onSubmit: async (data) => {
          await api.put(`/teacher/cours/${course.id}`, data);
          notify('Cours mis à jour');
          await load();
        }
      });
    }
    if (action === 'submit') run(() => api.patch(`/teacher/cours/${course.id}/soumettre`));
    if (action === 'delete' && (await ui.confirm(`Supprimer le cours « ${course.titre} » et ses leçons ?`, 'Supprimer'))) {
      run(() => api.del(`/teacher/cours/${course.id}`));
    }
  });

  await load();
};

const vueDetailCours = async (root, id) => {
  let course;
  let lessons = [];
  let students = [];

  const lessonFields = (withPosition) => [
    { name: 'titre', label: 'Titre de la leçon', required: true },
    { name: 'contenu', label: 'Contenu', type: 'textarea', rows: 10 },
    { name: 'video_url', label: 'Lien vidéo (optionnel)', type: 'url' },
    ...(withPosition ? [{ name: 'position', label: 'Position', type: 'number', required: true }] : [])
  ];

  const lessonColumns = [
    { title: '#', render: (lesson) => lesson.position },
    { title: 'Leçon', render: (lesson) => `<strong>${escapeHTML(lesson.titre)}</strong>` },
    { title: 'Contenu', render: (lesson) => escapeHTML(excerpt(lesson.contenu, 70) || '—') },
    { title: 'Vidéo', render: (lesson) => (lesson.video_url ? ui.badge('Oui', 'info') : '—') },
    {
      title: '',
      render: (lesson) => `
        <div class="row-actions">
          <button class="button button-ghost button-tiny" type="button" data-action="edit-lesson" data-id="${lesson.id}">Modifier</button>
          <button class="button button-danger button-tiny" type="button" data-action="delete-lesson" data-id="${lesson.id}">Supprimer</button>
        </div>`
    }
  ];

  const studentColumns = [
    { title: 'Étudiant', render: (student) => `<strong>${escapeHTML(student.prenom)} ${escapeHTML(student.nom)}</strong>` },
    { title: 'Email', render: (student) => escapeHTML(student.email) },
    { title: 'Inscrit le', render: (student) => formatDate(student.date_inscription) },
    { title: 'Progression', render: (student) => `${student.lecons_terminees} / ${course.total_lecons} leçons` }
  ];

  const load = async () => {
    const [detail, studentsData] = await Promise.all([api.get(`/teacher/cours/${id}`), api.get(`/teacher/cours/${id}/etudiants`)]);
    course = detail.cours;
    lessons = detail.lecons;
    students = studentsData.etudiants;
    const canSubmit = ['brouillon', 'refuse'].includes(course.statut);
    root.innerHTML = `
      <a class="back-link" href="#cours">← Mes cours</a>
      ${ui.header(course.titre, `${LEVEL_LABELS[course.niveau]} · ${course.categorie_nom || 'Sans catégorie'}`, `${ui.statusBadge(course.statut)}${canSubmit ? '<button class="button button-primary button-small" type="button" data-action="submit">Soumettre pour validation</button>' : ''}`)}
      ${course.statut === 'refuse' && course.motif_refus ? `<p class="notice notice-danger"><strong>Cours refusé.</strong> ${escapeHTML(course.motif_refus)}</p>` : ''}
      ${course.statut === 'en_attente' ? '<p class="notice">Ce cours est en attente de validation par un administrateur.</p>' : ''}
      ${course.description ? `<p class="lead-text">${escapeHTML(course.description)}</p>` : ''}
      <section class="panel-section">
        <div class="section-head">
          <h2>Leçons</h2>
          <button class="button button-primary button-small" type="button" data-action="add-lesson">Ajouter une leçon</button>
        </div>
        ${ui.table(lessonColumns, lessons, 'Aucune leçon pour le moment.')}
      </section>
      <section class="panel-section">
        <div class="section-head"><h2>Étudiants inscrits</h2></div>
        ${ui.table(studentColumns, students, 'Aucun étudiant inscrit pour le moment.')}
      </section>`;
  };

  root.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    const lesson = lessons.find((item) => String(item.id) === button.dataset.id);
    if (action === 'submit') {
      try {
        const data = await api.patch(`/teacher/cours/${id}/soumettre`);
        notify(data.message);
        await load();
      } catch (error) {
        notify(error.message);
      }
    }
    if (action === 'add-lesson') {
      ui.modal({
        title: 'Nouvelle leçon',
        fields: lessonFields(false),
        submitLabel: 'Ajouter',
        wide: true,
        onSubmit: async (data) => {
          await api.post(`/teacher/cours/${id}/lecons`, data);
          notify('Leçon ajoutée');
          await load();
        }
      });
    }
    if (!lesson) return;
    if (action === 'edit-lesson') {
      ui.modal({
        title: 'Modifier la leçon',
        fields: lessonFields(true),
        values: lesson,
        wide: true,
        onSubmit: async (data) => {
          await api.put(`/teacher/cours/${id}/lecons/${lesson.id}`, data);
          notify('Leçon mise à jour');
          await load();
        }
      });
    }
    if (action === 'delete-lesson' && (await ui.confirm(`Supprimer la leçon « ${lesson.titre} » ?`, 'Supprimer'))) {
      try {
        const data = await api.del(`/teacher/cours/${id}/lecons/${lesson.id}`);
        notify(data.message);
        await load();
      } catch (error) {
        notify(error.message);
      }
    }
  });

  await load();
};

const vueCours = (root, id) => (id ? vueDetailCours(root, id) : vueListeCours(root));

Dashboard.start({
  roles: ['teacher'],
  views: [
    { id: 'stats', label: 'Statistiques', render: vueStats },
    { id: 'cours', label: 'Mes cours', render: vueCours }
  ]
});
