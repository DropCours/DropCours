(() => {
  const navActions = document.querySelector('.nav-actions');
  const grid = document.querySelector('#catalogue-grid');
  const statusText = document.querySelector('#catalogue-status');
  const searchInput = document.querySelector('#filter-search');
  const levelSelect = document.querySelector('#filter-level');
  const categorySelect = document.querySelector('#filter-category');
  let pendingCourse = null;
  let searchTimer;

  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.hidden = true;
  modal.innerHTML = `
    <div class="modal-backdrop" data-close></div>
    <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="auth-title">
      <button class="modal-close" type="button" data-close aria-label="Fermer">×</button>
      <div class="auth-tabs">
        <button type="button" class="is-active" data-tab="connexion">Connexion</button>
        <button type="button" data-tab="inscription">Inscription</button>
      </div>
      <h2 id="auth-title">Content de vous revoir</h2>
      <form class="form" data-form="connexion" novalidate>
        <label class="field"><span>Email</span><input type="email" name="email" autocomplete="email" required /></label>
        <label class="field"><span>Mot de passe</span><input type="password" name="mot_de_passe" autocomplete="current-password" required /></label>
        <p class="form-error" role="alert"></p>
        <button class="button button-primary button-large" type="submit">Se connecter</button>
      </form>
      <form class="form" data-form="inscription" hidden novalidate>
        <div class="field-row">
          <label class="field"><span>Prénom</span><input type="text" name="prenom" autocomplete="given-name" required /></label>
          <label class="field"><span>Nom</span><input type="text" name="nom" autocomplete="family-name" required /></label>
        </div>
        <label class="field"><span>Email</span><input type="email" name="email" autocomplete="email" required /></label>
        <label class="field"><span>Mot de passe (8 caractères minimum)</span><input type="password" name="mot_de_passe" minlength="8" autocomplete="new-password" required /></label>
        <p class="form-error" role="alert"></p>
        <button class="button button-primary button-large" type="submit">Créer mon compte</button>
      </form>
    </div>`;
  document.body.append(modal);

  const titles = { connexion: 'Content de vous revoir', inscription: 'Rejoignez DropCours' };

  const switchTab = (tab) => {
    modal.querySelectorAll('[data-tab]').forEach((button) => button.classList.toggle('is-active', button.dataset.tab === tab));
    modal.querySelectorAll('[data-form]').forEach((form) => {
      form.hidden = form.dataset.form !== tab;
    });
    modal.querySelector('#auth-title').textContent = titles[tab];
    modal.querySelectorAll('.form-error').forEach((error) => {
      error.textContent = '';
    });
  };

  const openAuth = (tab = 'connexion') => {
    switchTab(tab);
    modal.hidden = false;
    document.body.classList.add('modal-open');
    modal.querySelector(`[data-form="${tab}"] input`)?.focus();
  };

  const closeAuth = () => {
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    pendingCourse = null;
  };

  const finishAuth = async (data) => {
    let target = data.redirection || session.dashboard(data.user.role);
    if (pendingCourse && data.user.role === 'student') {
      await api.post(`/student/catalogue/${pendingCourse}/inscription`).catch(() => null);
      target = `${target}#apprendre/${pendingCourse}`;
    }
    window.location.href = target;
  };

  modal.addEventListener('click', (event) => {
    if (event.target.closest('[data-close]')) closeAuth();
    const tab = event.target.closest('[data-tab]');
    if (tab) switchTab(tab.dataset.tab);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.hidden) closeAuth();
  });

  modal.querySelectorAll('[data-form]').forEach((form) => {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const error = form.querySelector('.form-error');
      const button = form.querySelector('button[type="submit"]');
      error.textContent = '';
      if (!form.reportValidity()) return;
      button.disabled = true;
      try {
        const path = form.dataset.form === 'connexion' ? '/auth/connexion' : '/auth/inscription';
        const data = await api.post(path, Object.fromEntries(new FormData(form)), false);
        session.save(data.token, data.user);
        await finishAuth(data);
      } catch (err) {
        error.textContent = err.message;
        button.disabled = false;
      }
    });
  });

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-auth]');
    if (!trigger) return;
    event.preventDefault();
    const user = session.user();
    if (user && session.token()) {
      window.location.href = session.dashboard(user.role);
      return;
    }
    openAuth(trigger.dataset.auth);
  });

  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-logout]')) session.logout();
  });

  const renderNav = () => {
    const user = session.user();
    if (!navActions || !user || !session.token()) return;
    navActions.innerHTML = `
      <a class="button button-primary button-small" href="${session.dashboard(user.role)}">Mon espace</a>
      <button class="button button-ghost button-small" type="button" data-logout>Déconnexion</button>`;
  };

  const loadCatalogue = async () => {
    if (!grid) return;
    const params = new URLSearchParams();
    if (searchInput.value.trim()) params.set('recherche', searchInput.value.trim());
    if (levelSelect.value) params.set('niveau', levelSelect.value);
    if (categorySelect.value) params.set('categorie_id', categorySelect.value);
    try {
      const { cours } = await api.get(`/public/catalogue?${params}`);
      grid.innerHTML = cours.length
        ? cours.map((item) => courseCardHTML(item, 'Commencer ce cours')).join('')
        : '<div class="state">Aucun cours ne correspond à votre recherche pour le moment.</div>';
      if (statusText) statusText.textContent = cours.length ? `${cours.length} cours disponible${cours.length > 1 ? 's' : ''}` : 'Le catalogue se construit avec soin';
    } catch (error) {
      grid.innerHTML = `<div class="state state-error">${escapeHTML(error.message)}</div>`;
    }
  };

  const loadCategories = async () => {
    if (!categorySelect) return;
    try {
      const { categories } = await api.get('/public/categories');
      categorySelect.insertAdjacentHTML('beforeend', categories.map((item) => `<option value="${item.id}">${escapeHTML(item.nom)}</option>`).join(''));
    } catch (error) {
      categorySelect.hidden = true;
    }
  };

  grid?.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-course]');
    if (!button) return;
    const id = button.dataset.course;
    const user = session.user();
    if (!user || !session.token()) {
      pendingCourse = id;
      openAuth('inscription');
      notify('Créez un compte ou connectez-vous pour commencer ce cours.');
      return;
    }
    if (user.role !== 'student') {
      window.location.href = session.dashboard(user.role);
      return;
    }
    try {
      await api.post(`/student/catalogue/${id}/inscription`);
    } catch (error) {
      if (!/déjà/.test(error.message)) {
        notify(error.message);
        return;
      }
    }
    window.location.href = `${session.dashboard('student')}#apprendre/${id}`;
  });

  searchInput?.addEventListener('input', () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(loadCatalogue, 300);
  });
  levelSelect?.addEventListener('change', loadCatalogue);
  categorySelect?.addEventListener('change', loadCatalogue);

  renderNav();
  loadCategories();
  loadCatalogue();
})();
