/* DropCours — noyau partagé.
   Contenu : lien avec le serveur · session · notifications · interface commune des dashboards
   (panneau + tiroir "Cours et validation"). Les comptes, les droits et les règles sont dans server/. */
(() => {
  'use strict';

  /* =====================================================================
     1. Constantes, utilitaires
     ===================================================================== */
  const BASE = ((document.currentScript && document.currentScript.src) || '').replace(/shared\.js.*$/, '');
  const ROLE_NAMES = { student: 'Étudiant', teacher: 'Formateur', admin: 'Administrateur', 'super-admin': 'Super Admin' };
  const SPACE_ACCESS = { student: ['student'], teacher: ['teacher'], admin: ['admin'], 'super-admin': ['super-admin', 'admin', 'teacher'] };

  const CATEGORIES = ['Développement web', 'Data & IA', 'DevOps & Cloud', 'Design & UX', 'Marketing', 'Gestion de projet', 'Finance', 'Langues'];
  const LEVELS = ['Débutant', 'Intermédiaire', 'Avancé'];

  const STATUS = {
    draft: { label: 'Brouillon', tone: 'neutral' },
    submitted: { label: 'En attente de vérification', tone: 'info' },
    reviewed: { label: 'En attente d’approbation', tone: 'review' },
    changes_requested: { label: 'Modifications demandées', tone: 'warn' },
    rejected: { label: 'Refusé', tone: 'danger' },
    approved: { label: 'Publié', tone: 'ok' }
  };
  const EDITABLE = ['draft', 'changes_requested', 'rejected'];
  const HISTORY_LABELS = {
    create: 'Brouillon créé', edit: 'Cours modifié', submit: 'Soumis pour vérification', resubmit: 'Soumis à nouveau',
    forward: 'Transmis au Super Admin', changes: 'Modifications demandées', approve: 'Approuvé et publié', reject: 'Refusé'
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const rel = ts => {
    if (!ts) return 'Jamais';
    const m = Math.round((Date.now() - ts) / 60000);
    if (m < 1) return 'À l’instant';
    if (m < 60) return `Il y a ${m} min`;
    const h = Math.round(m / 60);
    if (h < 24) return `Il y a ${h} h`;
    const d = Math.round(h / 24);
    if (d < 8) return `Il y a ${d} j`;
    return new Date(ts).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  };
  const fullDate = ts => new Date(ts).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

  /** Texte d'une leçon : paragraphes, ## titres, - listes, **gras**, `code` et blocs de code entre lignes de ```. */
  function richText(value) {
    const inline = t => esc(t).replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    const blocks = t => t.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean).map(b => {
      const title = b.match(/^#{1,4} +(.+)$/);
      if (title) return `<h4>${inline(title[1])}</h4>`;
      const lines = b.split('\n');
      if (lines.every(l => /^\s*[-*] +/.test(l))) return `<ul>${lines.map(l => `<li>${inline(l.replace(/^\s*[-*] +/, ''))}</li>`).join('')}</ul>`;
      return `<p>${lines.map(inline).join('<br>')}</p>`;
    }).join('');
    return `<div class="dc-rich">${String(value ?? '').replace(/\r\n/g, '\n').split(/^```.*$/m)
      .map((part, i) => (i % 2 ? `<pre><code>${esc(part.replace(/^\n|\n$/g, ''))}</code></pre>` : blocks(part))).join('')}</div>`;
  }

  /* =====================================================================
     2. Lien avec le serveur
        `state` contient ce que le serveur autorise à voir. Chaque action renvoie un état à jour.
     ===================================================================== */
  const EMPTY = { session: null, demoAccounts: [], catalog: [], learners: [], progress: [], attempts: [], notifications: [], directory: [], access: {}, auditLog: [], users: 0, students: 0, teachers: 0, enrollments: 0 };

  // Appel synchrone : les pages attendent un résultat immédiat de chaque action.
  function request(method, path, body) {
    const xhr = new XMLHttpRequest();
    try {
      xhr.open(method, `${BASE}api/${path}`, false);
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.send(body ? JSON.stringify(body) : null);
      return { status: xhr.status, data: JSON.parse(xhr.responseText) };
    } catch {
      return { status: 0, data: { ok: false, error: 'Le serveur ne répond pas. Vérifiez votre connexion, puis réessayez.' } };
    }
  }

  const first = request('GET', 'state');
  let state = first.status === 200 ? first.data : EMPTY;
  const load = () => state;
  const getSession = () => state.session;
  function setState(next) {
    // Les pages gardent une référence sur la session : on la met à jour au lieu de la remplacer.
    if (state.session && next.session) next.session = Object.assign(state.session, next.session);
    state = next;
    window.dispatchEvent(new CustomEvent('dropcours:statechange'));
  }

  /** Exécute une action du serveur (voir server/actions.js) et renvoie { ok, error, ... }. */
  function call(name, ...args) {
    const { status, data } = request('POST', `actions/${name}`, { space, args });
    if (status === 401) location.reload();
    if (data.state) setState(data.state);
    return data;
  }
  function authenticate(path, body) {
    const { data } = request('POST', path, body);
    if (data.ok) state = data.state;
    return data;
  }
  const login = (email, password) => authenticate('login', { email, password });
  const registerStudent = (name, email, password) => authenticate('register', { name, email, password });
  function logout() { request('POST', 'logout'); state = EMPTY; }

  // Récupère régulièrement ce que les autres utilisateurs ont fait.
  async function refresh() {
    if (document.hidden || (document.activeElement && document.activeElement.matches('input, textarea, select'))) return; // saisie en cours
    try {
      const before = state;
      const res = await fetch(`${BASE}api/state`);
      if (!res.ok || state !== before) return; // une action a eu lieu entre-temps : elle est plus récente
      const next = await res.json();
      if (!next.session) location.reload(); else setState(next);
    } catch { /* hors ligne : on réessaiera */ }
  }

  /* =====================================================================
     3. Droits et actions
     ===================================================================== */
  const PERMISSIONS = [
    { id: 'courses.review', label: 'Vérifier les cours', desc: 'Transmettre un cours au Super Admin ou le renvoyer au formateur.' },
    { id: 'students.view', label: 'Suivre les étudiants', desc: 'Voir la progression, l’activité et les alertes des étudiants.' },
    { id: 'quizzes.view', label: 'Consulter les résultats de quiz', desc: 'Voir les notes et les statistiques de réussite.' },
    { id: 'users.view', label: 'Consulter l’annuaire', desc: 'Voir la liste des utilisateurs et leur rôle.' },
    { id: 'logs.view', label: 'Consulter le journal d’activité', desc: 'Voir qui a fait quoi et quand (lecture seule).' },
    { id: 'export.csv', label: 'Exporter en CSV', desc: 'Télécharger les listes et statistiques.' }
  ];
  const DEFAULT_ADMIN_PERMS = ['courses.review', 'students.view', 'quizzes.view', 'users.view', 'export.csv'];
  const TEACHER_PERMS = ['students.view', 'quizzes.view', 'export.csv']; // limités à leurs propres cours
  function can(s, who, perm) {
    if (!who) return false;
    if (who.role === 'super-admin') return true;
    if (who.role === 'teacher') return TEACHER_PERMS.includes(perm);
    if (who.role === 'admin') { const a = s.access && s.access[who.email]; return (a ? a.perms : DEFAULT_ADMIN_PERMS).includes(perm); }
    return false;
  }
  const clean = d => ({
    title: String(d.title || '').trim(), category: d.category || '', level: d.level || '',
    hours: Number(d.hours) || 0, modules: Number(d.modules) || 0,
    description: String(d.description || '').trim(), objectives: String(d.objectives || '').trim()
  });
  const findCourse = (s, id) => s.catalog.find(c => c.id === String(id));

  // Workflow.approve(actor, id) appelle l'action « approve » du serveur, qui identifie l'auteur par sa session.
  const Workflow = Object.fromEntries([
    'save', 'submit', 'remove', 'forward', 'requestChanges', 'approve', 'reject', 'logExport', 'remind',
    'addModule', 'renameModule', 'removeModule', 'moveModule', 'saveLesson', 'removeLesson', 'moveLesson',
    'setPermissions', 'resetPermissions', 'setRole', 'setActive', 'deleteUser', 'setSignupOpen', 'updateName', 'changePassword'
  ].map(name => [name, (_actor, ...args) => call(name, ...args)]));

  const notificationsFor = (s, user, space) =>
    s.notifications.filter(n => n.toEmail === user.email || (n.toRole && (n.toRole === user.role || n.toRole === space)));

  /* =====================================================================
     5. API publique (utilisée par la page de connexion et les tests)
     ===================================================================== */
  const APPS = [];
  let onAppRegistered = () => {};
  window.DropCours = {
    core: { esc, rel, richText, STATUS },
    registerApp: app => { APPS.push(app); onAppRegistered(app); },
    accounts: state.demoAccounts, roleNames: ROLE_NAMES, spaceAccess: SPACE_ACCESS,
    getSession, login, registerStudent, logout, load, call, Workflow, STATUS,
    spaceUrl: role => `${BASE}${role}/index.html`, homeUrl: `${BASE}index.html`
  };

  /* =====================================================================
     6. Interface des dashboards (uniquement si la page déclare un rôle)
     ===================================================================== */
  const body = document.body;
  const space = body && body.dataset.dashboardRole;
  if (!space) return;

  const session = getSession();
  if (!session || !SPACE_ACCESS[session.role].includes(space)) {
    window.DROPCOURS_ACCESS_DENIED = true;
    const who = session ? `Votre compte (<b>${esc(ROLE_NAMES[session.role])}</b>) n’a pas accès à l’espace ${esc(ROLE_NAMES[space])}.`
      : `Vous n’êtes pas connecté. Connectez-vous pour accéder à l’espace ${esc(ROLE_NAMES[space])}.`;
    body.innerHTML = `<main class="frontend-guard"><div><span class="guard-mark">!</span><h1>Accès non autorisé</h1><p>${who}</p>`
      + `<a href="${session ? `${BASE}index.html` : `${BASE}login.html`}">${session ? 'Retour à l’accueil' : 'Se connecter'}</a>`
      + `</div></main>`;
    return;
  }

  setInterval(refresh, 60000);
  if (space === 'student') return;

  function startUI() {
  const actor = { name: session.name, email: session.email, role: session.role, space };
  const isTeacher = space === 'teacher';

  /* ---------- Onglets du tiroir selon l’espace ---------- */
  const inStatus = (...list) => c => list.includes(c.status);
  const TABS = {
    teacher: [
      { id: 'all', label: 'Tous', f: () => true },
      { id: 'draft', label: 'Brouillons', f: inStatus('draft') },
      { id: 'review', label: 'En validation', f: inStatus('submitted', 'reviewed') },
      { id: 'fix', label: 'À corriger', f: inStatus('changes_requested', 'rejected'), todo: true },
      { id: 'live', label: 'Publiés', f: inStatus('approved') }
    ],
    admin: [
      { id: 'todo', label: 'À vérifier', f: inStatus('submitted'), todo: true },
      { id: 'sent', label: 'Transmis', f: inStatus('reviewed') },
      { id: 'all', label: 'Tous', f: () => true }
    ],
    'super-admin': [
      { id: 'todo', label: 'À approuver', f: inStatus('submitted', 'reviewed'), todo: true },
      { id: 'live', label: 'Publiés', f: inStatus('approved') },
      { id: 'all', label: 'Tous', f: () => true }
    ]
  }[space];

  const visibleCourses = s => {
    const list = isTeacher ? s.catalog.filter(c => c.ownerEmail === actor.email)
      : s.catalog.filter(c => space === 'super-admin' || c.status !== 'draft');
    return list.slice().sort((a, b) => b.updatedAt - a.updatedAt);
  };
  const todoCount = s => {
    const tab = TABS.find(t => t.todo);
    return tab ? visibleCourses(s).filter(tab.f).length : 0;
  };

  /* ---------- Panneau en haut de page ---------- */
  const mount = $('main') || $('.content');
  const panel = document.createElement('section');
  panel.className = 'dc-panel';
  panel.setAttribute('aria-label', 'Plateforme partagée');
  panel.innerHTML = `
    <div class="dc-who"><strong>${esc(session.name)}</strong><small>Espace ${esc(ROLE_NAMES[space])} · connecté en tant que ${esc(session.title)}</small></div>
    <div class="dc-metrics" aria-live="polite">
      <div class="dc-metric"><b data-m="students"></b><span>Étudiants</span></div>
      <div class="dc-metric"><b data-m="published"></b><span>Cours publiés</span></div>
      <div class="dc-metric"><b data-m="pending"></b><span>En validation</span></div>
      <div class="dc-metric"><b data-m="enrollments"></b><span>Inscriptions</span></div>
    </div>
    <div class="dc-panel-actions">
      <button type="button" class="dc-btn primary" data-dc="open">Cours et validation <span class="dc-badge" data-m="todo" hidden></span></button>
      ${isTeacher ? '<button type="button" class="dc-btn" data-dc="new">+ Nouveau cours</button>' : ''}
    </div>
    <div class="dc-tools" data-tools hidden></div>
    <nav class="dc-switch" aria-label="Changer d’espace">
      <span>Espace :</span>
      ${SPACE_ACCESS[session.role].slice().reverse().map(r => `<a href="${BASE}${r}/index.html"${r === space ? ' aria-current="page"' : ''}>${esc(ROLE_NAMES[r])}</a>`).join('')}
      <button type="button" class="dc-logout" data-dc="logout">Se déconnecter</button>
    </nav>`;
  if (mount) mount.prepend(panel);

  function updatePanel() {
    const s = load();
    const mine = visibleCourses(s);
    const vals = {
      students: s.students.toLocaleString('fr-FR'),
      published: mine.filter(c => c.status === 'approved').length,
      pending: mine.filter(c => ['submitted', 'reviewed'].includes(c.status)).length,
      enrollments: s.enrollments
    };
    $$('[data-m]', panel).forEach(el => {
      const k = el.dataset.m;
      if (k === 'todo') { const n = todoCount(s); el.textContent = n; el.hidden = n === 0; }
      else el.textContent = vals[k];
    });
  }

  /* ---------- Tiroir "Cours et validation" ---------- */
  const overlay = document.createElement('div');
  overlay.className = 'dc-overlay'; overlay.hidden = true;
  const drawer = document.createElement('aside');
  drawer.className = 'dc-drawer'; drawer.hidden = true;
  drawer.setAttribute('role', 'dialog'); drawer.setAttribute('aria-modal', 'true'); drawer.setAttribute('aria-label', 'Cours et validation');
  const toastEl = document.createElement('div');
  toastEl.className = 'dc-toast'; toastEl.hidden = true; toastEl.setAttribute('role', 'status');
  body.append(overlay, drawer, toastEl);

  const ui = { open: false, app: 'courses', tab: TABS[0].id, view: 'list', courseId: null, formId: null, form: null, formError: '', dialog: null, focus: null, opener: null, hold: false, tb: {}, st: {} };
  let toastTimer;
  function toast(msg, isError) {
    toastEl.textContent = msg; toastEl.className = `dc-toast${isError ? ' error' : ''}`; toastEl.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastEl.hidden = true; }, 4200);
  }

  const chip = st => `<span class="dc-chip ${STATUS[st].tone}">${esc(STATUS[st].label)}</span>`;
  const meta = c => `Par ${esc(c.ownerName)} · ${esc(c.category || 'Sans catégorie')} · ${esc(c.level || 'Niveau à définir')} · ${c.modules || 0} module${c.modules > 1 ? 's' : ''} · ${c.hours || 0} h`;

  /** Actions possibles sur un cours selon l’espace et l’état du cours. */
  function actionsFor(c) {
    const a = [];
    if (isTeacher && c.ownerEmail === actor.email) {
      if (EDITABLE.includes(c.status)) {
        a.push({ act: 'edit', label: 'Modifier' });
        a.push({ act: 'submit', label: c.status === 'draft' ? 'Soumettre pour validation' : 'Soumettre à nouveau', primary: true });
      }
      if (c.status === 'draft') a.push({ act: 'delete', label: 'Supprimer', danger: true });
    }
    if (space === 'admin' && c.status === 'submitted' && can(load(), actor, 'courses.review')) {
      a.push({ act: 'forward', label: 'Transmettre au Super Admin', primary: true });
      a.push({ act: 'changes', label: 'Demander des modifications' });
    }
    if (space === 'super-admin' && ['submitted', 'reviewed'].includes(c.status)) {
      a.push({ act: 'approve', label: 'Approuver et publier', primary: true });
      a.push({ act: 'changes', label: 'Demander des modifications' });
      a.push({ act: 'reject', label: 'Refuser', danger: true });
    }
    if (space === 'super-admin') {
      a.push({ act: 'edit', label: 'Modifier' });
      a.push({ act: 'delete', label: 'Supprimer', danger: true });
    }
    return a;
  }
  const actionButtons = (c, withDetail) => {
    const btns = actionsFor(c).map(x => `<button type="button" class="dc-btn${x.primary ? ' primary' : ''}${x.danger ? ' danger' : ''}" data-dc="${x.act}" data-id="${esc(c.id)}">${esc(x.label)}</button>`).join('');
    return `<div class="dc-actions">${withDetail ? `<button type="button" class="dc-btn" data-dc="detail" data-id="${esc(c.id)}">Voir le détail</button>` : ''}${btns}</div>`;
  };

  function headView(title, sub) {
    return `<div class="dc-drawer-head"><div><h2>${esc(title)}</h2><p>${esc(sub)}</p></div><button type="button" class="dc-icon-btn" data-dc="close" aria-label="Fermer">×</button></div>`;
  }

  const tb = id => (ui.tb[id] = ui.tb[id] || { q: '', sort: '', f: {} });
  const COURSE_SORTS = [['recent', 'Plus récents'], ['title', 'Titre (A–Z)'], ['teacher', 'Formateur (A–Z)']];
  function filteredCourses(s) {
    const t = tb('courses');
    const tab = TABS.find(x => x.id === ui.tab) || TABS[0];
    const q = t.q.trim().toLowerCase();
    let list = visibleCourses(s).filter(tab.f);
    if (q) list = list.filter(c => `${c.title} ${c.ownerName} ${c.category}`.toLowerCase().includes(q));
    if (t.f.category) list = list.filter(c => c.category === t.f.category);
    const cmp = { recent: (a, b) => b.updatedAt - a.updatedAt, title: (a, b) => a.title.localeCompare(b.title, 'fr'), teacher: (a, b) => a.ownerName.localeCompare(b.ownerName, 'fr') || a.title.localeCompare(b.title, 'fr') }[t.sort || 'recent'];
    return list.sort(cmp);
  }
  function courseCards(s) {
    const shown = filteredCourses(s), t = tb('courses');
    const filtering = t.q.trim() || t.f.category;
    const empties = {
      all: isTeacher ? ['Aucun cours pour le moment', 'Cliquez sur « Nouveau cours » pour commencer un brouillon.'] : ['Aucun cours', 'Les cours soumis par les formateurs apparaîtront ici.'],
      todo: ['Rien à traiter', 'Tous les cours en attente ont été traités.'], fix: ['Rien à corriger', 'Aucun de vos cours n’attend de correction.'],
      draft: ['Aucun brouillon', 'Vos brouillons apparaîtront ici.'], review: ['Rien en cours de validation', 'Les cours que vous soumettez apparaissent ici.'],
      sent: ['Aucun cours transmis', 'Les cours transmis au Super Admin apparaissent ici.'], live: ['Aucun cours publié', 'Les cours approuvés apparaîtront ici.']
    };
    const [et, em] = filtering ? ['Aucun résultat', 'Essayez avec d’autres mots-clés ou retirez un filtre.'] : (empties[ui.tab] || empties.all);
    return `<p class="dc-count" aria-live="polite">${shown.length} cours</p>` + (shown.length ? shown.map(c => `
          <article class="dc-card">
            <div class="dc-card-top"><h3>${esc(c.title)}</h3>${chip(c.status)}</div>
            <p class="dc-meta">${meta(c)}</p>
            ${c.reason && ['changes_requested', 'rejected'].includes(c.status) ? `<p class="dc-reason${c.status === 'rejected' ? ' danger' : ''}"><b>${c.status === 'rejected' ? 'Motif du refus' : 'À corriger'} :</b> ${esc(c.reason)}</p>` : ''}
            <p class="dc-meta">Mis à jour : ${esc(rel(c.updatedAt))}</p>
            ${actionButtons(c, true)}
          </article>`).join('') : `<div class="dc-empty"><b>${esc(et)}</b>${esc(em)}</div>`);
  }
  function toolbar(id, cfg) {
    const t = tb(id), canCsv = cfg.csv && can(load(), actor, 'export.csv');
    return `<div class="dc-toolbar" role="search">
      ${cfg.search ? `<input type="search" class="dc-search" data-tb="q" data-app="${id}" placeholder="${esc(cfg.search)}" value="${esc(t.q)}" aria-label="${esc(cfg.search)}" autocomplete="off">` : ''}
      ${(cfg.filters || []).map(f => `<select data-tb="f:${f.key}" data-app="${id}" aria-label="${esc(f.label)}"><option value="">${esc(f.label)}</option>${f.options.map(([v, l]) => `<option value="${esc(v)}"${t.f[f.key] === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`).join('')}
      ${cfg.sorts ? `<select data-tb="sort" data-app="${id}" aria-label="Trier">${cfg.sorts.map(([v, l]) => `<option value="${esc(v)}"${(t.sort || cfg.sorts[0][0]) === v ? ' selected' : ''}>Tri : ${esc(l)}</option>`).join('')}</select>` : ''}
      ${canCsv ? `<button type="button" class="dc-btn" data-dc="csv" data-app="${id}">Exporter en CSV</button>` : ''}
    </div>`;
  }
  const csvCell = v => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`; return `"${t.replace(/"/g, '""')}"`; };
  function doExport(name, headers, rows) {
    if (!can(load(), actor, 'export.csv')) { toast('Votre compte n’a pas le droit d’exporter des données.', true); return; }
    const csv = '\ufeff' + [headers, ...rows].map(r => r.map(csvCell).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    Workflow.logExport(actor, name, rows.length);
    toast(`Export prêt : ${name} (${rows.length} ligne${rows.length > 1 ? 's' : ''}).`);
  }
  const stamp = () => new Date().toISOString().slice(0, 10);
  function exportCourses() {
    const list = filteredCourses(load());
    doExport(`cours-${stamp()}.csv`, ['Titre', 'Formateur', 'Catégorie', 'Niveau', 'Durée (h)', 'Modules prévus', 'Statut', 'Dernière mise à jour'],
      list.map(c => [c.title, c.ownerName, c.category, c.level, c.hours, c.modules, STATUS[c.status].label, new Date(c.updatedAt).toLocaleString('fr-FR')]));
  }

  function listView(s) {
    const courses = visibleCourses(s);
    const tab = TABS.find(t => t.id === ui.tab) || TABS[0];
    const sub = isTeacher ? 'Créez vos cours, suivez leur validation et corrigez-les si besoin.'
      : space === 'admin' ? 'Vérifiez les cours soumis, puis transmettez-les au Super Admin ou renvoyez-les au formateur.'
        : 'Approuvez les cours vérifiés pour les publier, ou demandez des corrections.';
    const cats = [...new Set(courses.map(c => c.category).filter(Boolean))].sort().map(c => [c, c]);
    return `${headView('Cours et validation', sub)}
      <div class="dc-tabs" role="tablist">${TABS.map(t => `<button type="button" role="tab" class="dc-tab" aria-selected="${t.id === tab.id}" data-dc="tab" data-tab="${t.id}">${esc(t.label)}<small>${courses.filter(t.f).length}</small></button>`).join('')}</div>
      <div class="dc-drawer-body">
        ${isTeacher ? '<button type="button" class="dc-btn primary" data-dc="new">+ Nouveau cours</button>' : ''}
        ${toolbar('courses', { search: 'Rechercher un cours ou un formateur', filters: [{ key: 'category', label: 'Toutes les catégories', options: cats }], sorts: COURSE_SORTS, csv: true })}
        <div id="dc-results" class="dc-results">${courseCards(s)}</div>
      </div>`;
  }

  function detailView(s) {
    const c = findCourse(s, ui.courseId);
    if (!c) return `${headView('Cours introuvable', 'Ce cours n’existe plus.')}<div class="dc-drawer-body"><button type="button" class="dc-btn" data-dc="back">← Retour à la liste</button></div>`;
    const objectives = c.objectives ? c.objectives.split('\n').map(x => x.trim()).filter(Boolean) : [];
    return `${headView(c.title, `Par ${c.ownerName}`)}
      <div class="dc-drawer-body">
        <button type="button" class="dc-btn" data-dc="back">← Retour à la liste</button>
        <div>${chip(c.status)}</div>
        ${c.reason && ['changes_requested', 'rejected'].includes(c.status) ? `<p class="dc-reason${c.status === 'rejected' ? ' danger' : ''}"><b>${c.status === 'rejected' ? 'Motif du refus' : 'À corriger'} :</b> ${esc(c.reason)}</p>` : ''}
        <dl class="dc-detail-grid">
          <div><dt>Catégorie</dt><dd>${esc(c.category || '—')}</dd></div><div><dt>Niveau</dt><dd>${esc(c.level || '—')}</dd></div>
          <div><dt>Durée</dt><dd>${c.hours || 0} h</dd></div><div><dt>Modules</dt><dd>${c.modules || 0}</dd></div>
        </dl>
        <div class="dc-section"><h4>Description</h4><p>${esc(c.description || 'Aucune description.')}</p></div>
        ${objectives.length ? `<div class="dc-section"><h4>Objectifs pédagogiques</h4><ul>${objectives.map(o => `<li>${esc(o)}</li>`).join('')}</ul></div>` : ''}
        ${APPS.some(a => a.id === 'studio') ? (() => { const L = (c.curriculum || []).reduce((n, m) => n + m.lessons.length, 0); return `<div class="dc-section"><h4>Contenu du cours</h4><p>${(c.curriculum || []).length} module${(c.curriculum || []).length > 1 ? 's' : ''} · ${L} leçon${L > 1 ? 's' : ''}</p><div class="dc-actions"><button type="button" class="dc-btn" data-dc="studio:preview" data-id="${esc(c.id)}">Voir l’aperçu du contenu</button></div></div>`; })() : ''}
        ${actionButtons(c, false)}
        <div class="dc-section"><h4>Historique</h4>
          <ol class="dc-timeline">${c.history.slice().reverse().map(h => `<li><b>${esc(HISTORY_LABELS[h.action] || h.action)}</b><small>${esc(h.by)} · ${esc(ROLE_NAMES[h.role] || '')} · ${esc(fullDate(h.ts))}</small>${h.note && !['create', 'submit', 'resubmit'].includes(h.action) ? `<em>${esc(h.note)}</em>` : ''}</li>`).join('')}</ol>
        </div>
      </div>`;
  }

  function formView(s) {
    const f = ui.form || clean({});
    const editing = ui.formId ? findCourse(s, ui.formId) : null;
    const opts = (list, cur, ph) => `<option value="">${ph}</option>${list.map(x => `<option${x === cur ? ' selected' : ''}>${esc(x)}</option>`).join('')}`;
    return `${headView(editing ? 'Modifier le cours' : 'Nouveau cours', editing && editing.reason ? 'Corrigez les points signalés puis soumettez à nouveau.' : isTeacher ? 'Enregistrez un brouillon, ajoutez son contenu, puis soumettez-le à validation.' : 'Les changements sont visibles immédiatement.')}
      <div class="dc-drawer-body">
        ${editing && editing.reason ? `<p class="dc-reason"><b>À corriger :</b> ${esc(editing.reason)}</p>` : ''}
        <form id="dc-form" class="dc-form" novalidate>
          <label>Titre du cours<input name="title" maxlength="90" value="${esc(f.title)}" autocomplete="off"></label>
          <div class="dc-row">
            <label>Catégorie<select name="category">${opts(CATEGORIES, f.category, 'Choisir…')}</select></label>
            <label>Niveau<select name="level">${opts(LEVELS, f.level, 'Choisir…')}</select></label>
          </div>
          <div class="dc-row">
            <label>Durée (heures)<input name="hours" type="number" min="1" max="500" value="${f.hours || ''}"></label>
            <label>Nombre de modules<input name="modules" type="number" min="1" max="100" value="${f.modules || ''}"></label>
          </div>
          <label>Description<textarea name="description" rows="5">${esc(f.description)}</textarea><small>30 caractères minimum pour soumettre. Présentez le contenu et le public visé.</small></label>
          <label>Objectifs pédagogiques (facultatif)<textarea name="objectives" rows="3">${esc(f.objectives)}</textarea><small>Un objectif par ligne.</small></label>
          ${ui.formError ? `<p class="dc-error" role="alert">${esc(ui.formError)}</p>` : ''}
          <div class="dc-actions">
            ${isTeacher ? `<button type="button" class="dc-btn primary" data-dc="form-submit">Soumettre pour validation</button>
            <button type="button" class="dc-btn" data-dc="form-save">Enregistrer le brouillon</button>` : '<button type="button" class="dc-btn primary" data-dc="form-save">Enregistrer les modifications</button>'}
            <button type="button" class="dc-btn" data-dc="back">Annuler</button>
          </div>
        </form>
      </div>`;
  }

  function dialogView(s) {
    const d = ui.dialog;
    if (!d) return '';
    const c = findCourse(s, d.id);
    if (!c) return '';
    if (d.type === 'delete') {
      return `<div class="dc-dialog-wrap"><div class="dc-dialog" role="alertdialog" aria-labelledby="dc-dlg-t"><h3 id="dc-dlg-t">Supprimer ce cours ?</h3><p>« ${esc(c.title)} » sera définitivement supprimé${s.progress.some(p => p.courseId === c.id) ? ', ainsi que la progression des étudiants inscrits' : ''}.</p>
        <div class="dc-dialog-actions"><button type="button" class="dc-btn" data-dc="dialog-cancel">Annuler</button><button type="button" class="dc-btn danger" data-dc="dialog-ok">Supprimer</button></div></div></div>`;
    }
    const reject = d.type === 'reject';
    return `<div class="dc-dialog-wrap"><div class="dc-dialog" role="dialog" aria-labelledby="dc-dlg-t"><h3 id="dc-dlg-t">${reject ? 'Refuser' : 'Demander des modifications sur'} « ${esc(c.title)} »</h3>
      <p>${reject ? 'Le motif sera transmis au formateur, qui pourra corriger puis soumettre à nouveau.' : 'Expliquez précisément ce qu’il faut corriger. Le formateur sera notifié.'}</p>
      <textarea id="dc-reason" rows="4" placeholder="${reject ? 'Motif du refus' : 'Points à corriger'} (10 caractères minimum)" aria-label="Motif">${esc(d.text || '')}</textarea>
      ${d.error ? `<p class="dc-error" role="alert">${esc(d.error)}</p>` : ''}
      <div class="dc-dialog-actions"><button type="button" class="dc-btn" data-dc="dialog-cancel">Annuler</button><button type="button" class="dc-btn primary" data-dc="dialog-ok">${reject ? 'Refuser le cours' : 'Envoyer la demande'}</button></div></div></div>`;
  }

  function render() {
    if (!ui.open) return;
    const s = load();
    let app = ui.app !== 'courses' ? APPS.find(a => a.id === ui.app) : null;
    if (ui.app !== 'courses' && !(app && appAllowed(app, s))) { ui.app = 'courses'; ui.view = 'list'; ui.hold = false; app = null; toast('Cette section n’est pas accessible avec vos droits actuels.', true); }
    drawer.classList.toggle('wide', !!(app && app.wide));
    drawer.innerHTML = app ? app.render(ctx) : (ui.view === 'form' ? formView(s) : ui.view === 'detail' ? detailView(s) : listView(s)) + dialogView(s);
    if (app && app.afterRender) app.afterRender(ctx);
    if (ui.focus) { const el = $(ui.focus, drawer); if (el) el.focus(); ui.focus = null; }
  }
  function openDrawer(opts = {}) {
    if (!ui.open) ui.opener = document.activeElement;
    Object.assign(ui, { open: true, app: 'courses', view: 'list', dialog: null, formError: '', hold: false, focus: '[data-dc="close"]' }, opts);
    overlay.hidden = false; drawer.hidden = false;
    render();
  }
  function closeDrawer() {
    ui.open = false; ui.dialog = null; overlay.hidden = true; drawer.hidden = true;
    if (ui.opener && ui.opener.focus) ui.opener.focus();
  }
  const readForm = () => { const f = $('#dc-form', drawer); return f ? clean(Object.fromEntries(new FormData(f))) : ui.form; };

  function afterResult(r, okMsg, onOk) {
    if (!r.ok) { toast(r.error, true); return false; }
    if (okMsg) toast(okMsg);
    if (onOk) onOk(r);
    return true;
  }

  function handleAction(act, el) {
    const id = el && el.dataset.id;
    switch (act) {
      case 'open': openDrawer({ tab: (TABS.find(t => t.todo) || TABS[0]).id }); break;
      case 'new': openDrawer({ view: 'form', formId: null, form: clean({}), focus: '#dc-form [name="title"]' }); break;
      case 'close': closeDrawer(); break;
      case 'tab': ui.tab = el.dataset.tab; render(); break;
      case 'detail': ui.view = 'detail'; ui.courseId = id; ui.focus = '[data-dc="back"]'; render(); break;
      case 'back': ui.view = 'list'; ui.formError = ''; ui.focus = '[data-dc="close"]'; render(); break;
      case 'edit': { const c = findCourse(load(), id); if (c) { ui.view = 'form'; ui.formId = id; ui.form = clean(c); ui.formError = ''; ui.focus = '#dc-form [name="title"]'; render(); } break; }
      case 'form-save': case 'form-submit': {
        const data = readForm(); ui.form = data;
        const submit = act === 'form-submit';
        const r = Workflow.save(actor, data, ui.formId, submit);
        if (!r.ok) { ui.formError = r.error; render(); const f = $('.dc-error', drawer); if (f) f.scrollIntoView({ block: 'nearest' }); break; }
        ui.formError = ''; ui.view = 'list'; if (isTeacher) ui.tab = submit ? 'review' : 'draft'; ui.form = null; ui.formId = null;
        toast(submit ? 'Cours soumis pour validation. L’administration a été notifiée.' : isTeacher ? 'Brouillon enregistré.' : 'Cours modifié.');
        ui.focus = '[data-dc="close"]'; render();
        break;
      }
      case 'submit': afterResult(Workflow.submit(actor, id), 'Cours soumis pour validation. L’administration a été notifiée.', () => { ui.tab = 'review'; render(); }); break;
      case 'forward': afterResult(Workflow.forward(actor, id), 'Cours transmis au Super Admin.', render); break;
      case 'approve': afterResult(Workflow.approve(actor, id), 'Cours approuvé et publié.', render); break;
      case 'delete': ui.dialog = { type: 'delete', id }; ui.focus = '[data-dc="dialog-ok"]'; render(); break;
      case 'changes': case 'reject': ui.dialog = { type: act, id, text: '', error: '' }; ui.focus = '#dc-reason'; render(); break;
      case 'dialog-cancel': ui.dialog = null; render(); break;
      case 'dialog-ok': {
        const d = ui.dialog; if (!d) break;
        if (d.type === 'delete') { afterResult(Workflow.remove(actor, d.id), 'Cours supprimé.', () => { ui.dialog = null; ui.view = 'list'; render(); }); break; }
        const text = ($('#dc-reason', drawer) || {}).value || '';
        const r = d.type === 'reject' ? Workflow.reject(actor, d.id, text) : Workflow.requestChanges(actor, d.id, text);
        if (!r.ok) { ui.dialog = { ...d, text, error: r.error }; ui.focus = '#dc-reason'; render(); break; }
        toast(d.type === 'reject' ? 'Cours refusé. Le formateur a été notifié.' : 'Demande envoyée. Le formateur a été notifié.');
        ui.dialog = null; render();
        break;
      }
      case 'app': go(el.dataset.app); break;
      case 'csv': { const app = el.dataset.app; if (app === 'courses') exportCourses(); else { const a = APPS.find(x => x.id === app); const out = a && a.csv && a.csv(ctx); if (out) doExport(out.name, out.headers, out.rows); } break; }
      case 'logout': logout(); location.href = `${BASE}index.html`; break;
      default: break;
    }
  }

  document.addEventListener('click', e => {
    // Déconnexion : boutons existants des menus profil (Tailwind et Super Admin)
    const btn = e.target.closest('button');
    if (btn && (btn.matches('[data-action="logout"]') || btn.querySelector('[data-i18n="logout"]'))) {
      e.preventDefault(); e.stopImmediatePropagation(); logout(); location.href = `${BASE}index.html`; return;
    }
    if (e.target === overlay) { closeDrawer(); return; }
    const el = e.target.closest('[data-dc]');
    if (!el || !(panel.contains(el) || drawer.contains(el))) return;
    const act = el.dataset.dc, i = act.indexOf(':');
    if (i > 0) { const app = APPS.find(a => a.id === act.slice(0, i)); if (app && app.handle) app.handle(act.slice(i + 1), el, ctx); return; }
    handleAction(act, el);
  }, true);
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !ui.open) return;
    const app = APPS.find(a => a.id === ui.app);
    if (app && app.onEscape && app.onEscape(ctx)) return;
    if (ui.dialog) { ui.dialog = null; render(); } else closeDrawer();
  });

  /* ---------- Notifications : on réutilise la cloche et le menu existants ---------- */
  const bell = $('#notif-btn') || $('#notification-button');
  const menu = $('#notif-dropdown') || $('#notification-menu');

  function updateNotifications() {
    if (!bell || !menu) return;
    const s = load();
    const list = notificationsFor(s, session, space).sort((a, b) => b.ts - a.ts);
    const unread = list.filter(n => !n.readBy.includes(session.email));
    menu.innerHTML = `<div class="dc-notif"><div class="dc-notif-head"><strong>Notifications</strong><span>${unread.length ? `${unread.length} non lue${unread.length > 1 ? 's' : ''}` : 'Tout est lu'}</span>${unread.length ? '<button type="button" data-nf="read-all">Tout marquer comme lu</button>' : ''}</div>
      ${list.length ? `<ul>${list.slice(0, 30).map(n => `<li><button type="button" class="dc-notif-item${n.readBy.includes(session.email) ? '' : ' unread'}" data-nf="open" data-nid="${esc(n.id)}" data-course="${esc(n.courseId || '')}">${esc(n.text)}<small>${esc(rel(n.ts))}</small></button></li>`).join('')}</ul>`
        : '<p class="dc-notif-empty">Aucune notification pour le moment. Les décisions et nouvelles soumissions apparaîtront ici.</p>'}</div>`;
    const dot = $('[role="status"]', bell);
    if (dot) { dot.hidden = unread.length === 0; dot.classList.toggle('hidden', unread.length === 0); } else bell.classList.toggle('has-dot', unread.length > 0);
    bell.setAttribute('aria-label', unread.length ? `Notifications, ${unread.length} non lue${unread.length > 1 ? 's' : ''}` : 'Notifications');
  }
  if (menu) {
    menu.addEventListener('click', e => {
      const el = e.target.closest('[data-nf]');
      if (!el) return;
      e.stopPropagation();
      const markRead = ids => call('readNotifications', ids);
      if (el.dataset.nf === 'read-all') {
        markRead(notificationsFor(load(), session, space).map(n => n.id));
      } else {
        markRead([el.dataset.nid]);
        const courseId = el.dataset.course;
        if (courseId && findCourse(load(), courseId)) {
          menu.classList.add('hidden');
          const c = findCourse(load(), courseId);
          const visible = visibleCourses(load()).some(x => x.id === courseId);
          if (visible) openDrawer({ view: 'detail', courseId, tab: ui.tab, focus: '[data-dc="back"]' });
          else toast(`Ce cours n’est pas accessible depuis l’espace ${ROLE_NAMES[space]} : « ${c.title} ».`, true);
        }
      }
    });
  }

  /* ---------- Synchronisation ---------- */
  function refreshAll() {
    actor.name = session.name; $('.dc-who strong', panel).textContent = session.name;
    updatePanel(); updateNotifications(); renderTools();
    if (ui.open && ui.view !== 'form' && !ui.dialog && !ui.hold) render(); // on ne réécrit pas un formulaire ou une saisie en cours
  }
  /* ---------- Sections branchables (studio, suivi, journal…) ---------- */
  const appAllowed = (a, s) => a.spaces.includes(space) && (!a.perm || can(s, actor, a.perm));
  const toolsEl = $('[data-tools]', panel);
  function renderTools() {
    const s = load();
    const list = APPS.filter(a => a.tool !== false && (a.toolSpaces || a.spaces).includes(space) && appAllowed(a, s));
    toolsEl.hidden = !list.length;
    toolsEl.innerHTML = list.length ? `<span>Outils :</span>${list.map(a => `<button type="button" class="dc-btn" data-dc="app" data-app="${esc(a.id)}">${esc(a.label)}</button>`).join('')}` : '';
  }
  function go(appId, patch = {}) {
    if (!ui.open) { ui.opener = document.activeElement; ui.open = true; overlay.hidden = false; drawer.hidden = false; }
    Object.assign(ui, { app: appId, view: 'list', dialog: null, hold: false, focus: '[data-dc="close"]' }, patch);
    render();
  }
  function refreshResults(appId) {
    const region = $('#dc-results', drawer);
    if (!region) return;
    const a = appId === 'courses' ? null : APPS.find(x => x.id === appId);
    region.innerHTML = a ? a.results(ctx) : courseCards(load());
  }
  function tbChange(el) {
    const id = el.dataset.app, k = el.dataset.tb, t = tb(id);
    if (k === 'q') t.q = el.value; else if (k === 'sort') t.sort = el.value; else if (k.startsWith('f:')) t.f[k.slice(2)] = el.value;
    refreshResults(id);
  }
  const route = (spec, el) => { const i = spec.indexOf(':'); const a = APPS.find(x => x.id === spec.slice(0, i)); if (a && a.onChange) a.onChange(spec.slice(i + 1), el, ctx); };
  drawer.addEventListener('input', e => {
    const t = e.target.closest('[data-tb="q"]'); if (t) tbChange(t);
    const c = e.target.closest('[data-dc-input]'); if (c) route(c.dataset.dcInput, c);
  });
  drawer.addEventListener('change', e => {
    const t = e.target.closest('[data-tb]'); if (t && t.dataset.tb !== 'q') tbChange(t);
    const c = e.target.closest('[data-dc-change]'); if (c) route(c.dataset.dcChange, c);
  });
  const ctx = {
    actor, space, session, ui, drawer, esc, rel, fullDate, richText, chip, headView, toast, render, go, tb, toolbar, doExport, refreshResults, stamp,
    STATUS, ROLE_NAMES, CATEGORIES, LEVELS, EDITABLE, PERMISSIONS, Workflow, findCourse, load,
    can: perm => can(load(), actor, perm), scopeCourses: s => visibleCourses(s), st: id => (ui.st[id] = ui.st[id] || {}), close: closeDrawer
  };
  onAppRegistered = () => { renderTools(); };
  // Utilisés par les pages pour ouvrir le tiroir.
  Object.assign(window.DropCours, {
    openCourse: id => openDrawer({ view: 'detail', courseId: String(id), focus: '[data-dc="back"]' }),
    newCourse: () => handleAction('new'),
    openApp: id => (id === 'courses' ? openDrawer({ tab: TABS[0].id }) : go(id))
  });

  window.addEventListener('dropcours:statechange', refreshAll);

  // Les liens du menu de gauche ouvrent l'outil correspondant (le Super Admin a ses propres pages).
  const SIDEBAR = { users: 'users', teachers: 'users', students: 'students', progress: 'students', courses: 'courses', approvals: 'courses', modules: 'studio', resources: 'studio', quizzes: 'quizzes', assessments: 'quizzes', activity: 'logs', profile: 'profile', settings: 'settings' };
  if (space !== 'super-admin') document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]');
    if (!link || !link.closest('#sidebar, #profile-dropdown')) return;
    const target = link.getAttribute('href').slice(1), app = SIDEBAR[target];
    if (['dashboard', 'overview'].includes(target)) return;
    e.preventDefault();
    if (target === 'support') { location.href = `${BASE}support.html`; return; }
    if (target === 'notifications') { setTimeout(() => bell.click()); return; } // après ce clic, qui refermerait le menu
    if (!app) { toast('Cette page n’est pas encore disponible.', true); return; }
    const section = APPS.find(a => a.id === app);
    if (app === 'courses') openDrawer({ tab: TABS[0].id });
    else if (section && appAllowed(section, load())) go(app);
    else toast('Cette section n’est pas accessible avec vos droits actuels.', true);
  });
  refreshAll();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startUI); else startUI();
})();
