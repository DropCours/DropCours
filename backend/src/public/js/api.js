const API_URL = '/api';
const STORAGE_KEYS = { token: 'dc_token', user: 'dc_user' };
const DASHBOARDS = {
  super_admin: '/dashbord_super_admin.html',
  admin: '/dashbord_admin.html',
  teacher: '/dashbord_teacher.html',
  student: '/dashbord_student.html'
};
const ROLE_LABELS = { super_admin: 'Super-admin', admin: 'Administrateur', teacher: 'Professeur', student: 'Étudiant' };
const STATUS_LABELS = { brouillon: 'Brouillon', en_attente: 'En attente', publie: 'Publié', refuse: 'Refusé' };
const LEVEL_LABELS = { debutant: 'Débutant', intermediaire: 'Intermédiaire', avance: 'Avancé' };

const session = {
  token() {
    return localStorage.getItem(STORAGE_KEYS.token);
  },
  user() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.user));
    } catch (error) {
      return null;
    }
  },
  save(token, user) {
    localStorage.setItem(STORAGE_KEYS.token, token);
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem(STORAGE_KEYS.token);
    localStorage.removeItem(STORAGE_KEYS.user);
  },
  dashboard(role) {
    return DASHBOARDS[role] || '/';
  },
  logout() {
    session.clear();
    window.location.href = '/';
  }
};

const request = async (method, path, body, auth = true) => {
  const headers = {};
  const token = session.token();
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && token) headers.Authorization = `Bearer ${token}`;
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch (error) {
    throw new Error('Serveur injoignable');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && auth && token) session.logout();
    throw new Error(data.message || 'Une erreur est survenue');
  }
  return data;
};

const api = {
  get: (path) => request('GET', path),
  post: (path, body, auth = true) => request('POST', path, body ?? {}, auth),
  put: (path, body) => request('PUT', path, body ?? {}),
  patch: (path, body) => request('PATCH', path, body ?? {}),
  del: (path) => request('DELETE', path)
};

const escapeHTML = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const formatDate = (value) => (value ? new Date(value).toLocaleDateString('fr-FR') : '—');

const excerpt = (text, max = 110) => {
  const clean = (text || '').trim();
  return clean.length > max ? `${clean.slice(0, max).trim()}…` : clean;
};

let notifyTimer;

const notify = (message) => {
  let region = document.querySelector('.toast');
  if (!region) {
    region = document.createElement('div');
    region.className = 'toast';
    region.setAttribute('role', 'status');
    region.setAttribute('aria-live', 'polite');
    region.innerHTML = '<span class="toast-dot"></span><span data-toast-message></span>';
    document.body.append(region);
  }
  region.querySelector('[data-toast-message]').textContent = message;
  region.setAttribute('aria-hidden', 'false');
  region.classList.add('is-visible');
  window.clearTimeout(notifyTimer);
  notifyTimer = window.setTimeout(() => {
    region.classList.remove('is-visible');
    region.setAttribute('aria-hidden', 'true');
  }, 3600);
};

const courseCardHTML = (cours, label = 'Voir le cours') => `
  <article class="course-card">
    <div class="course-card-top">
      <span class="chip">${escapeHTML(cours.categorie_nom || 'Général')}</span>
      <span class="chip chip-soft">${escapeHTML(LEVEL_LABELS[cours.niveau] || cours.niveau)}</span>
    </div>
    <h3>${escapeHTML(cours.titre)}</h3>
    <p>${escapeHTML(excerpt(cours.description)) || 'Aucune description pour le moment.'}</p>
    <div class="course-meta">
      <span>${escapeHTML(cours.professeur_prenom)} ${escapeHTML(cours.professeur_nom)}</span>
      <span>${cours.total_lecons} leçon${cours.total_lecons > 1 ? 's' : ''}</span>
    </div>
    <button class="button button-primary button-small" type="button" data-course="${cours.id}">${escapeHTML(label)}</button>
  </article>`;
