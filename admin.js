/* DropCours — Administration : journal d'activité (logs) et rôles & permissions. */
(() => {
  'use strict';
  const DC = window.DropCours;
  if (!DC || !DC.registerApp) return;
  const DAY = 864e5, PAGE = 50;
  const CATS = { auth: ['Connexion', 'info'], course: ['Cours', 'review'], access: ['Droits', 'warn'], student: ['Étudiants', 'ok'], profile: ['Profil', 'neutral'], data: ['Données', 'neutral'] };

  /* ---------- Journal d'activité ---------- */
  const logs = {
    id: 'logs', label: 'Journal d’activité', perm: 'logs.view', spaces: ['admin', 'super-admin'], wide: true,
    sorts: [['recent', 'Plus récents'], ['oldest', 'Plus anciens'], ['actor', 'Acteur (A–Z)']],
    filtered(ctx) {
      const s = ctx.load(), t = ctx.tb('logs'), q = t.q.trim().toLowerCase(), now = Date.now();
      let rows = s.auditLog.slice();
      if (q) rows = rows.filter(e => `${e.by} ${e.email} ${e.action} ${e.target} ${e.detail}`.toLowerCase().includes(q));
      if (t.f.category) rows = rows.filter(e => e.category === t.f.category);
      if (t.f.role) rows = rows.filter(e => e.role === t.f.role);
      if (t.f.days) rows = rows.filter(e => now - e.ts <= Number(t.f.days) * DAY);
      const cmp = { recent: (a, b) => b.ts - a.ts, oldest: (a, b) => a.ts - b.ts, actor: (a, b) => a.by.localeCompare(b.by, 'fr') || b.ts - a.ts }[t.sort || 'recent'];
      return rows.sort(cmp);
    },
    render(ctx) {
      const ro = ctx.actor.role !== 'super-admin';
      return `${ctx.headView('Journal d’activité', ro ? 'Historique des actions sur la plateforme (lecture seule).' : 'Qui a fait quoi, et quand, sur la plateforme.')}
        <div class="dc-drawer-body">
          ${ctx.toolbar('logs', {
            search: 'Rechercher un acteur, une action, une cible',
            filters: [{ key: 'category', label: 'Toutes les catégories', options: Object.entries(CATS).map(([k, v]) => [k, v[0]]) }, { key: 'role', label: 'Tous les rôles', options: Object.entries(ctx.ROLE_NAMES) }, { key: 'days', label: 'Toute la période', options: [['1', '24 dernières heures'], ['7', '7 derniers jours'], ['30', '30 derniers jours']] }],
            sorts: this.sorts, csv: true
          })}
          <div id="dc-results" class="dc-results">${this.results(ctx)}</div>
        </div>`;
    },
    results(ctx) {
      const { esc, rel, fullDate } = ctx, st = ctx.st('logs'), rows = this.filtered(ctx);
      if (!rows.length) return '<div class="dc-empty"><b>Aucune entrée</b>Aucune action ne correspond à ces filtres.</div>';
      const limit = st.limit || PAGE, shown = rows.slice(0, limit);
      return `<p class="dc-count" aria-live="polite">${rows.length} entrée${rows.length > 1 ? 's' : ''}${rows.length > limit ? ` · ${limit} affichées` : ''}</p>
        <div class="dc-table-wrap"><table class="dc-table"><thead><tr><th scope="col">Date</th><th scope="col">Acteur</th><th scope="col">Action</th><th scope="col">Cible</th><th scope="col">Détail</th></tr></thead><tbody>
        ${shown.map(e => { const [lab, tone] = CATS[e.category] || ['Autre', 'neutral']; return `<tr><td class="nowrap" title="${esc(fullDate(e.ts))}">${esc(rel(e.ts))}<small>${esc(fullDate(e.ts))}</small></td>
          <td><b>${esc(e.by)}</b><small>${esc(ctx.ROLE_NAMES[e.role] || 'Hors session')}</small></td><td><span class="dc-chip ${tone}">${esc(lab)}</span> ${esc(e.action)}</td><td>${esc(e.target)}</td><td class="dc-detail-cell">${esc(e.detail)}</td></tr>`; }).join('')}</tbody></table></div>
        ${rows.length > limit ? '<button type="button" class="dc-btn" data-dc="logs:more">Afficher plus</button>' : ''}`;
    },
    csv(ctx) {
      return { name: `journal-${ctx.stamp()}.csv`, headers: ['Date', 'Acteur', 'E-mail', 'Rôle', 'Catégorie', 'Action', 'Cible', 'Détail'],
        rows: this.filtered(ctx).map(e => [new Date(e.ts).toLocaleString('fr-FR'), e.by, e.email, ctx.ROLE_NAMES[e.role] || '', (CATS[e.category] || ['Autre'])[0], e.action, e.target, e.detail]) };
    },
    handle(act, el, ctx) { if (act === 'more') { const st = ctx.st('logs'); st.limit = (st.limit || PAGE) + PAGE; ctx.refreshResults('logs'); } }
  };

  /* ---------- Rôles et permissions ---------- */
  const access = {
    id: 'access', label: 'Rôles et permissions', spaces: ['super-admin'], wide: true,
    render(ctx) {
      const { esc } = ctx, s = ctx.load(), P = ctx.PERMISSIONS;
      const admins = s.directory.filter(u => u.role === 'admin').sort((a, b) => a.name.localeCompare(b.name, 'fr'));
      const roleHas = { teacher: ['students.view', 'quizzes.view', 'export.csv'], 'super-admin': P.map(p => p.id) };
      return `${ctx.headView('Rôles et permissions', 'Accordez ou retirez des droits précis à chaque administrateur. Les modifications sont immédiates, notifiées et journalisées.')}
        <div class="dc-drawer-body">
          <div class="dc-section"><h4>Droits par rôle</h4><div class="dc-table-wrap"><table class="dc-table compact"><thead><tr><th scope="col">Droit</th><th scope="col">Formateur</th><th scope="col">Administrateur</th><th scope="col">Super Admin</th></tr></thead><tbody>
            ${P.map(p => `<tr><td>${esc(p.label)}</td><td>${roleHas.teacher.includes(p.id) ? '✓<small>ses cours</small>' : '—'}</td><td>Réglable</td><td>✓</td></tr>`).join('')}</tbody></table></div>
            <p class="dc-meta">Le formateur crée et modifie ses cours. Le Super Admin peut modifier ou supprimer tout cours, et lui seul approuve ou refuse une publication.</p></div>
          <div class="dc-section"><h4>Administrateurs (${admins.length})</h4></div>
          ${admins.map(u => {
            const cur = (s.access[u.email] && s.access[u.email].perms) || ctx.PERMISSIONS.filter(p => p.id !== 'logs.view').map(p => p.id);
            const isDefault = cur.length === 5 && !cur.includes('logs.view');
            return `<article class="dc-card" data-admin="${esc(u.email)}"><div class="dc-card-top"><div><h3>${esc(u.name)}</h3><p class="dc-meta">${esc(u.email)}</p></div><span class="dc-chip info">${cur.length} droit${cur.length > 1 ? 's' : ''} sur ${P.length}</span></div>
              <div class="dc-perms">${P.map(p => `<label class="dc-perm"><input type="checkbox" data-dc-change="access:toggle" data-email="${esc(u.email)}" value="${esc(p.id)}"${cur.includes(p.id) ? ' checked' : ''}><span><b>${esc(p.label)}</b><small>${esc(p.desc)}</small></span></label>`).join('')}</div>
              <div class="dc-actions"><button type="button" class="dc-btn sm" data-dc="access:reset" data-email="${esc(u.email)}"${isDefault ? ' disabled' : ''}>Rétablir les droits par défaut</button></div></article>`;
          }).join('') || '<div class="dc-empty"><b>Aucun administrateur</b>Il n’y a pas encore d’administrateur à gérer.</div>'}
        </div>`;
    },
    onChange(act, el, ctx) {
      if (act !== 'toggle') return;
      const card = el.closest('[data-admin]');
      const perms = [...card.querySelectorAll('input[type="checkbox"]:checked')].map(i => i.value);
      const r = ctx.Workflow.setPermissions(ctx.actor, el.dataset.email, perms);
      if (!r.ok) { ctx.toast(r.error, true); ctx.render(); return; }
      if (!r.unchanged) ctx.toast('Droits mis à jour. L’administrateur a été notifié.');
    },
    handle(act, el, ctx) {
      if (act !== 'reset') return;
      const r = ctx.Workflow.resetPermissions(ctx.actor, el.dataset.email);
      ctx.toast(r.ok ? 'Droits par défaut rétablis.' : r.error, !r.ok);
    }
  };

  [logs, access].forEach(a => DC.registerApp(a));
})();
