const vueStats = async (root) => {
  const data = await api.get('/student/stats');
  root.innerHTML = `
    ${ui.header('Tableau de bord', 'Votre progression')}
    <div class="stat-grid">
      ${ui.stat('Cours suivis', data.cours_inscrits)}
      ${ui.stat('Cours terminés', data.cours_termines)}
      ${ui.stat('Leçons terminées', data.lecons_terminees)}
    </div>
    <p class="notice">Retrouvez vos cours dans <a class="row-link" href="#mes-cours">Mes cours</a> ou découvrez de nouveaux sujets dans le <a class="row-link" href="#catalogue">catalogue</a>.</p>`;
};

const vueListeCatalogue = async (root) => {
  let searchTimer;
  root.innerHTML = `
    ${ui.header('Catalogue', 'Trouvez votre prochain cours')}
    <div class="toolbar">
      <input type="search" placeholder="Rechercher un cours" data-filter="recherche" aria-label="Rechercher" />
      <select data-filter="niveau" aria-label="Niveau">
        <option value="">Tous les niveaux</option>
        ${Object.entries(LEVEL_LABELS).map(([value, label]) => `<option value="${value}">${escapeHTML(label)}</option>`).join('')}
      </select>
      <select data-filter="categorie_id" aria-label="Catégorie"><option value="">Toutes les catégories</option></select>
    </div>
    <div class="course-grid" data-zone="courses"></div>`;

  const zone = root.querySelector('[data-zone="courses"]');

  const load = async () => {
    const params = new URLSearchParams();
    const recherche = root.querySelector('[data-filter="recherche"]').value.trim();
    const niveau = root.querySelector('[data-filter="niveau"]').value;
    const categorie = root.querySelector('[data-filter="categorie_id"]').value;
    if (recherche) params.set('recherche', recherche);
    if (niveau) params.set('niveau', niveau);
    if (categorie) params.set('categorie_id', categorie);
    try {
      const { cours } = await api.get(`/student/catalogue?${params}`);
      zone.innerHTML = cours.length ? cours.map((item) => courseCardHTML(item)).join('') : ui.empty('Aucun cours ne correspond à votre recherche.');
    } catch (error) {
      ui.failure(zone, error);
    }
  };

  root.addEventListener('input', (event) => {
    if (event.target.dataset.filter !== 'recherche') return;
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(load, 300);
  });

  root.addEventListener('change', (event) => {
    if (event.target.dataset.filter) load();
  });

  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-course]');
    if (button) window.location.hash = `#catalogue/${button.dataset.course}`;
  });

  const { categories } = await api.get('/student/categories');
  root.querySelector('[data-filter="categorie_id"]').insertAdjacentHTML('beforeend', categories.map((item) => `<option value="${item.id}">${escapeHTML(item.nom)}</option>`).join(''));
  await load();
};

const vueDetailCatalogue = async (root, id) => {
  const draw = async () => {
    const data = await api.get(`/student/catalogue/${id}`);
    const { cours, inscrit, lecons } = data;
    const action = inscrit
      ? `<a class="button button-primary button-small" href="#apprendre/${cours.id}">Continuer le cours</a>`
      : '<button class="button button-primary button-small" type="button" data-enroll>S\'inscrire à ce cours</button>';
    root.innerHTML = `
      <a class="back-link" href="#catalogue">← Catalogue</a>
      ${ui.header(cours.titre, `${LEVEL_LABELS[cours.niveau]} · ${cours.categorie_nom || 'Général'} · ${cours.professeur_prenom} ${cours.professeur_nom}`, action)}
      ${cours.description ? `<p class="lead-text">${escapeHTML(cours.description)}</p>` : ''}
      <section class="panel-section">
        <div class="section-head"><h2>Programme</h2><span class="muted">${lecons.length} leçon${lecons.length > 1 ? 's' : ''}</span></div>
        ${lecons.length ? `<ol class="outline">${lecons.map((lecon) => `<li>${escapeHTML(lecon.titre)}</li>`).join('')}</ol>` : ui.empty('Le programme sera bientôt disponible.')}
      </section>`;
  };

  root.addEventListener('click', async (event) => {
    if (!event.target.closest('[data-enroll]')) return;
    try {
      const data = await api.post(`/student/catalogue/${id}/inscription`);
      notify(data.message);
      window.location.hash = `#apprendre/${id}`;
    } catch (error) {
      notify(error.message);
    }
  });

  await draw();
};

const vueCatalogue = (root, id) => (id ? vueDetailCatalogue(root, id) : vueListeCatalogue(root));

const vueMesCours = async (root) => {
  let courses = [];

  const card = (course) => `
    <article class="course-card">
      <div class="course-card-top"><span class="chip chip-soft">${escapeHTML(LEVEL_LABELS[course.niveau])}</span></div>
      <h3>${escapeHTML(course.titre)}</h3>
      <p>${escapeHTML(excerpt(course.description)) || 'Aucune description pour le moment.'}</p>
      <div class="progress" aria-hidden="true"><span style="width: ${Number(course.progression)}%"></span></div>
      <small class="muted">${course.lecons_terminees} / ${course.total_lecons} leçons · ${course.progression}%</small>
      <div class="card-actions">
        <a class="button button-primary button-small" href="#apprendre/${course.id}">${course.lecons_terminees ? 'Continuer' : 'Commencer'}</a>
        <button class="button button-ghost button-small" type="button" data-unenroll="${course.id}">Se désinscrire</button>
      </div>
    </article>`;

  const load = async () => {
    courses = (await api.get('/student/mes-cours')).cours;
    root.innerHTML = `
      ${ui.header('Mes cours', 'Reprenez là où vous vous êtes arrêté')}
      ${courses.length ? `<div class="course-grid">${courses.map(card).join('')}</div>` : `${ui.empty('Vous n\'êtes inscrit à aucun cours.')}<p class="center"><a class="button button-primary button-small" href="#catalogue">Explorer le catalogue</a></p>`}`;
  };

  root.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-unenroll]');
    if (!button) return;
    const course = courses.find((item) => String(item.id) === button.dataset.unenroll);
    if (!course || !(await ui.confirm(`Se désinscrire de « ${course.titre} » ?`, 'Se désinscrire'))) return;
    try {
      const data = await api.del(`/student/mes-cours/${course.id}`);
      notify(data.message);
      await load();
    } catch (error) {
      notify(error.message);
    }
  });

  await load();
};

const vueApprendre = async (root, id) => {
  const data = await api.get(`/student/catalogue/${id}`);
  if (!data.inscrit) {
    window.location.hash = `#catalogue/${id}`;
    return;
  }
  const { cours, lecons } = data;
  const done = new Set(data.lecons_terminees);
  let index = Math.max(0, lecons.findIndex((lecon) => !done.has(lecon.id)));

  const percent = () => (lecons.length ? Math.round((done.size / lecons.length) * 100) : 0);

  const draw = () => {
    const lecon = lecons[index];
    const video = lecon?.video_url && /^https?:\/\//i.test(lecon.video_url) ? `<p><a class="row-link" href="${escapeHTML(lecon.video_url)}" target="_blank" rel="noopener noreferrer">Voir la vidéo ↗</a></p>` : '';
    root.innerHTML = `
      <a class="back-link" href="#mes-cours">← Mes cours</a>
      ${ui.header(cours.titre, `${done.size} / ${lecons.length} leçons terminées · ${percent()}%`)}
      <div class="progress progress-large" aria-hidden="true"><span style="width: ${percent()}%"></span></div>
      ${lecons.length ? `
      <div class="player">
        <ol class="lesson-list">
          ${lecons.map((item, position) => `
            <li><button type="button" class="${position === index ? 'is-active' : ''}" data-lesson="${position}">
              <span class="lesson-check">${done.has(item.id) ? '✓' : position + 1}</span>
              <span>${escapeHTML(item.titre)}</span>
            </button></li>`).join('')}
        </ol>
        <article class="panel lesson-panel">
          <h2>${escapeHTML(lecon.titre)}</h2>
          ${video}
          <div class="lesson-content">${escapeHTML(lecon.contenu || 'Aucun contenu pour le moment.')}</div>
          <div class="lesson-actions">
            <button class="button button-ghost button-small" type="button" data-step="-1" ${index === 0 ? 'disabled' : ''}>← Précédente</button>
            <button class="button ${done.has(lecon.id) ? 'button-ghost' : 'button-primary'} button-small" type="button" data-toggle="${lecon.id}">${done.has(lecon.id) ? 'Marquer comme non terminée' : 'Marquer comme terminée'}</button>
            <button class="button button-ghost button-small" type="button" data-step="1" ${index === lecons.length - 1 ? 'disabled' : ''}>Suivante →</button>
          </div>
        </article>
      </div>` : ui.empty('Ce cours ne contient pas encore de leçon.')}`;
  };

  root.addEventListener('click', async (event) => {
    const lessonButton = event.target.closest('[data-lesson]');
    const stepButton = event.target.closest('[data-step]');
    const toggleButton = event.target.closest('[data-toggle]');
    if (lessonButton) {
      index = Number(lessonButton.dataset.lesson);
      draw();
    }
    if (stepButton) {
      index += Number(stepButton.dataset.step);
      draw();
    }
    if (toggleButton) {
      const lessonId = Number(toggleButton.dataset.toggle);
      try {
        if (done.has(lessonId)) {
          await api.del(`/student/mes-cours/${id}/lecons/${lessonId}/terminer`);
          done.delete(lessonId);
        } else {
          await api.post(`/student/mes-cours/${id}/lecons/${lessonId}/terminer`);
          done.add(lessonId);
          if (index < lecons.length - 1) index += 1;
          notify('Leçon terminée');
        }
        draw();
      } catch (error) {
        notify(error.message);
      }
    }
  });

  draw();
};

Dashboard.start({
  roles: ['student'],
  views: [
    { id: 'stats', label: 'Statistiques', render: vueStats },
    { id: 'catalogue', label: 'Catalogue', render: vueCatalogue },
    { id: 'mes-cours', label: 'Mes cours', render: vueMesCours },
    { id: 'apprendre', label: 'Apprendre', parent: 'mes-cours', hidden: true, render: vueApprendre }
  ]
});
