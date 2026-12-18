const BRAND_HTML = '<span class="brand-mark" aria-hidden="true"><span></span><span></span><span></span></span><span class="brand-name">DROP<span>COURS</span></span>';

const fieldHTML = (field, current) => {
  const id = `champ-${field.name}`;
  const value = current ?? field.value ?? '';
  const required = field.required ? 'required' : '';
  let input;
  if (field.type === 'textarea') {
    input = `<textarea id="${id}" name="${field.name}" rows="${field.rows || 5}" ${required}>${escapeHTML(value)}</textarea>`;
  } else if (field.type === 'select') {
    const options = field.options.map((option) => `<option value="${escapeHTML(option.value)}" ${String(option.value) === String(value) ? 'selected' : ''}>${escapeHTML(option.label)}</option>`).join('');
    input = `<select id="${id}" name="${field.name}" ${required}>${options}</select>`;
  } else {
    input = `<input id="${id}" type="${field.type || 'text'}" name="${field.name}" value="${escapeHTML(value)}" ${field.min ? `minlength="${field.min}"` : ''} autocomplete="off" ${required} />`;
  }
  return `<label class="field" for="${id}"><span>${escapeHTML(field.label)}</span>${input}</label>`;
};

const ui = {
  badge(text, type = 'neutral') {
    return `<span class="badge badge-${type}">${escapeHTML(text)}</span>`;
  },

  statusBadge(statut) {
    const types = { brouillon: 'neutral', en_attente: 'warning', publie: 'success', refuse: 'danger' };
    return ui.badge(STATUS_LABELS[statut] || statut, types[statut]);
  },

  empty(message) {
    return `<div class="state">${escapeHTML(message)}</div>`;
  },

  loading(container) {
    container.innerHTML = '<div class="state">Chargement…</div>';
  },

  failure(container, error) {
    container.innerHTML = `<div class="state state-error">${escapeHTML(error.message)}</div>`;
  },

  header(title, text = '', actions = '') {
    return `
      <div class="view-header">
        <div><h1>${escapeHTML(title)}</h1>${text ? `<p>${escapeHTML(text)}</p>` : ''}</div>
        <div class="view-actions">${actions}</div>
      </div>`;
  },

  stat(label, value) {
    return `<div class="stat-card"><strong>${escapeHTML(value)}</strong><span>${escapeHTML(label)}</span></div>`;
  },

  count(list, key, value) {
    return list.find((line) => line[key] === value)?.total || 0;
  },

  sum(list) {
    return list.reduce((total, line) => total + line.total, 0);
  },

  table(columns, rows, emptyMessage = 'Aucune donnée à afficher.') {
    if (!rows.length) return ui.empty(emptyMessage);
    const head = columns.map((column) => `<th>${escapeHTML(column.title)}</th>`).join('');
    const body = rows.map((row) => `<tr>${columns.map((column) => `<td>${column.render(row)}</td>`).join('')}</tr>`).join('');
    return `<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
  },

  modal({ title, fields = [], values = {}, submitLabel = 'Enregistrer', onSubmit, wide = false }) {
    const element = document.createElement('div');
    element.className = 'modal';
    element.innerHTML = `
      <div class="modal-backdrop" data-close></div>
      <div class="modal-panel${wide ? ' modal-wide' : ''}" role="dialog" aria-modal="true" aria-label="${escapeHTML(title)}">
        <button class="modal-close" type="button" data-close aria-label="Fermer">×</button>
        <h2>${escapeHTML(title)}</h2>
        <form class="form" novalidate>
          ${fields.map((field) => fieldHTML(field, values[field.name])).join('')}
          <p class="form-error" role="alert"></p>
          <div class="form-actions">
            <button class="button button-ghost button-small" type="button" data-close>Annuler</button>
            <button class="button button-primary button-small" type="submit">${escapeHTML(submitLabel)}</button>
          </div>
        </form>
      </div>`;
    const onKey = (event) => {
      if (event.key === 'Escape') close();
    };
    const close = () => {
      element.remove();
      document.removeEventListener('keydown', onKey);
    };
    element.addEventListener('click', (event) => {
      if (event.target.closest('[data-close]')) close();
    });
    element.querySelector('form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const error = form.querySelector('.form-error');
      const button = form.querySelector('button[type="submit"]');
      error.textContent = '';
      if (!form.reportValidity()) return;
      button.disabled = true;
      try {
        await onSubmit(Object.fromEntries(new FormData(form)));
        close();
      } catch (err) {
        error.textContent = err.message;
        button.disabled = false;
      }
    });
    document.addEventListener('keydown', onKey);
    document.body.append(element);
    element.querySelector('input, textarea, select')?.focus();
  },

  confirm(message, label = 'Confirmer') {
    return new Promise((resolve) => {
      const element = document.createElement('div');
      element.className = 'modal';
      element.innerHTML = `
        <div class="modal-backdrop" data-choice="no"></div>
        <div class="modal-panel modal-small" role="alertdialog" aria-modal="true">
          <h2>${escapeHTML(message)}</h2>
          <div class="form-actions">
            <button class="button button-ghost button-small" type="button" data-choice="no">Annuler</button>
            <button class="button button-danger button-small" type="button" data-choice="yes">${escapeHTML(label)}</button>
          </div>
        </div>`;
      element.addEventListener('click', (event) => {
        const choice = event.target.closest('[data-choice]');
        if (!choice) return;
        element.remove();
        resolve(choice.dataset.choice === 'yes');
      });
      document.body.append(element);
    });
  }
};

const Dashboard = {
  start({ roles, views }) {
    const app = document.querySelector('#app');
    if (!session.token()) {
      window.location.href = '/';
      return;
    }
    api.get('/auth/profil')
      .then(({ user }) => {
        if (!roles.includes(user.role)) {
          window.location.href = session.dashboard(user.role);
          return;
        }
        session.save(session.token(), user);
        const links = views
          .filter((view) => !view.hidden)
          .map((view) => `<a href="#${view.id}" data-view="${view.id}">${escapeHTML(view.label)}</a>`)
          .join('');
        app.innerHTML = `
          <div class="dash">
            <aside class="dash-side">
              <a class="brand" href="/">${BRAND_HTML}</a>
              <nav class="dash-nav" aria-label="Navigation du tableau de bord">${links}</nav>
              <div class="dash-user">
                <strong>${escapeHTML(user.prenom)} ${escapeHTML(user.nom)}</strong>
                <small>${escapeHTML(ROLE_LABELS[user.role])}</small>
                <button class="button button-ghost button-small" type="button" data-logout>Déconnexion</button>
              </div>
            </aside>
            <main class="dash-main" id="dash-view"></main>
          </div>`;
        app.querySelector('[data-logout]').addEventListener('click', session.logout);
        const route = () => {
          const [id, ...rest] = window.location.hash.slice(1).split('/');
          const view = views.find((item) => item.id === id) || views[0];
          const root = document.createElement('div');
          root.className = 'view';
          app.querySelector('#dash-view').replaceChildren(root);
          app.querySelectorAll('.dash-nav a').forEach((link) => link.classList.toggle('is-active', link.dataset.view === (view.parent || view.id)));
          ui.loading(root);
          Promise.resolve(view.render(root, rest.join('/'))).catch((error) => ui.failure(root, error));
          window.scrollTo(0, 0);
        };
        window.addEventListener('hashchange', route);
        route();
      })
      .catch((error) => ui.failure(app, error));
  },

  usersView({ base, roles }) {
    const roleOptions = roles.map((role) => ({ value: role, label: ROLE_LABELS[role] }));
    const createFields = [
      { name: 'prenom', label: 'Prénom', required: true },
      { name: 'nom', label: 'Nom', required: true },
      { name: 'email', label: 'Email', type: 'email', required: true },
      { name: 'mot_de_passe', label: 'Mot de passe (8 caractères minimum)', type: 'password', min: 8, required: true },
      { name: 'role', label: 'Rôle', type: 'select', options: roleOptions, required: true }
    ];
    const editFields = createFields.filter((field) => ['prenom', 'nom', 'email'].includes(field.name));

    return async (root) => {
      let users = [];
      let searchTimer;

      root.innerHTML = `
        ${ui.header('Utilisateurs', 'Gérez les comptes de la plateforme', '<button class="button button-primary button-small" type="button" data-action="create">Nouvel utilisateur</button>')}
        <div class="toolbar">
          <input type="search" placeholder="Rechercher un nom ou un email" data-filter="recherche" aria-label="Rechercher" />
          <select data-filter="role" aria-label="Filtrer par rôle">
            <option value="">Tous les rôles</option>
            ${roleOptions.map((option) => `<option value="${option.value}">${escapeHTML(option.label)}</option>`).join('')}
          </select>
        </div>
        <div data-zone="users"></div>`;

      const zone = root.querySelector('[data-zone="users"]');

      const columns = [
        { title: 'Nom', render: (user) => `<strong>${escapeHTML(user.prenom)} ${escapeHTML(user.nom)}</strong>` },
        { title: 'Email', render: (user) => escapeHTML(user.email) },
        { title: 'Rôle', render: (user) => ui.badge(ROLE_LABELS[user.role], 'info') },
        { title: 'Statut', render: (user) => (user.actif ? ui.badge('Actif', 'success') : ui.badge('Inactif', 'danger')) },
        { title: 'Créé le', render: (user) => formatDate(user.created_at) },
        {
          title: '',
          render: (user) => `
            <div class="row-actions">
              <button class="button button-ghost button-tiny" type="button" data-action="edit" data-id="${user.id}">Modifier</button>
              <button class="button button-ghost button-tiny" type="button" data-action="toggle" data-id="${user.id}">${user.actif ? 'Désactiver' : 'Activer'}</button>
              <button class="button button-ghost button-tiny" type="button" data-action="password" data-id="${user.id}">Mot de passe</button>
              <button class="button button-danger button-tiny" type="button" data-action="delete" data-id="${user.id}">Supprimer</button>
            </div>`
        }
      ];

      const load = async () => {
        const params = new URLSearchParams();
        const recherche = root.querySelector('[data-filter="recherche"]').value.trim();
        const role = root.querySelector('[data-filter="role"]').value;
        if (recherche) params.set('recherche', recherche);
        if (role) params.set('role', role);
        try {
          users = (await api.get(`${base}/utilisateurs?${params}`)).users;
          zone.innerHTML = ui.table(columns, users, 'Aucun utilisateur trouvé.');
        } catch (error) {
          ui.failure(zone, error);
        }
      };

      const run = async (action) => {
        try {
          const data = await action();
          if (data?.message) notify(data.message);
          await load();
        } catch (error) {
          notify(error.message);
        }
      };

      root.addEventListener('input', (event) => {
        if (event.target.dataset.filter !== 'recherche') return;
        window.clearTimeout(searchTimer);
        searchTimer = window.setTimeout(load, 300);
      });

      root.addEventListener('change', (event) => {
        if (event.target.dataset.filter === 'role') load();
      });

      root.addEventListener('click', async (event) => {
        const button = event.target.closest('[data-action]');
        if (!button) return;
        const user = users.find((item) => String(item.id) === button.dataset.id);
        const action = button.dataset.action;
        if (action === 'create') {
          ui.modal({
            title: 'Nouvel utilisateur',
            fields: createFields,
            submitLabel: 'Créer',
            onSubmit: async (data) => {
              await api.post(`${base}/utilisateurs`, data);
              notify('Utilisateur créé');
              await load();
            }
          });
        }
        if (!user) return;
        if (action === 'edit') {
          ui.modal({
            title: 'Modifier l\'utilisateur',
            fields: editFields,
            values: user,
            onSubmit: async (data) => {
              await api.put(`${base}/utilisateurs/${user.id}`, data);
              notify('Utilisateur mis à jour');
              await load();
            }
          });
        }
        if (action === 'toggle') run(() => api.patch(`${base}/utilisateurs/${user.id}/actif`));
        if (action === 'password') {
          ui.modal({
            title: `Nouveau mot de passe pour ${user.prenom} ${user.nom}`,
            fields: [{ name: 'nouveau_mot_de_passe', label: 'Nouveau mot de passe', type: 'password', min: 8, required: true }],
            onSubmit: async (data) => {
              const result = await api.patch(`${base}/utilisateurs/${user.id}/mot-de-passe`, data);
              notify(result.message);
            }
          });
        }
        if (action === 'delete' && (await ui.confirm(`Supprimer ${user.prenom} ${user.nom} ? Cette action est définitive.`, 'Supprimer'))) {
          run(() => api.del(`${base}/utilisateurs/${user.id}`));
        }
      });

      await load();
    };
  }
};
