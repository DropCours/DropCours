/* DropCours — Suivi : progression des étudiants, résultats de quiz, annuaire des utilisateurs. */
(() => {
  'use strict';
  const DC = window.DropCours;
  if (!DC || !DC.registerApp) return;
  const DAY = 864e5;
  const STATUS = { done: ['Terminé', 'ok'], ok: ['En bonne voie', 'info'], struggling: ['En difficulté', 'warn'], inactive: ['Inactif', 'danger'] };
  const avg = a => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null);
  const pct = v => (v == null ? '—' : `${v} %`);
  const kpi = (v, l) => `<div class="dc-kpi"><b>${v}</b><span>${l}</span></div>`;
  const bar = (v, tone = '') => `<div class="dc-bar ${tone}" role="img" aria-label="${v} %"><i style="width:${Math.max(0, Math.min(100, v))}%"></i></div>`;

  /* Cours accessibles selon l'espace : un formateur ne voit que les siens. */
  const scopeIds = (ctx, s) => new Set(s.catalog.filter(c => c.status !== 'draft' || c.ownerEmail === ctx.actor.email).filter(c => ctx.space !== 'teacher' || c.ownerEmail === ctx.actor.email).map(c => c.id));

  /* ---------- Étudiants ---------- */
  function studentRows(ctx, s) {
    const ids = scopeIds(ctx, s), now = Date.now();
    const learners = new Map(s.learners.map(l => [l.id, l])), courses = new Map(s.catalog.map(c => [c.id, c]));
    return s.progress.filter(p => ids.has(p.courseId) && learners.has(p.learnerId)).map(p => {
      const l = learners.get(p.learnerId), c = courses.get(p.courseId);
      const best = {};
      s.attempts.filter(a => a.learnerId === p.learnerId && a.courseId === p.courseId).forEach(a => { best[a.lessonId] = Math.max(best[a.lessonId] || 0, a.score); });
      const quiz = avg(Object.values(best));
      const idle = (now - p.lastActive) / DAY;
      const status = p.progress >= 100 ? 'done' : idle >= 14 ? 'inactive' : ((quiz != null && quiz < 50) || (p.progress < 30 && (now - p.enrolledAt) / DAY > 30)) ? 'struggling' : 'ok';
      return { learner: l, course: c, p, quiz, status, idle };
    });
  }
  const students = {
    id: 'students', label: 'Suivi des étudiants', perm: 'students.view', spaces: ['teacher', 'admin', 'super-admin'], wide: true,
    sorts: [['progress-desc', 'Progression (haute)'], ['progress-asc', 'Progression (basse)'], ['recent', 'Activité récente'], ['stale', 'Activité ancienne'], ['name', 'Nom (A–Z)']],
    filtered(ctx) {
      const s = ctx.load(), t = ctx.tb('students'), q = t.q.trim().toLowerCase();
      let rows = studentRows(ctx, s);
      if (q) rows = rows.filter(r => `${r.learner.name} ${r.learner.email} ${r.course.title}`.toLowerCase().includes(q));
      if (t.f.course) rows = rows.filter(r => r.course.id === t.f.course);
      if (t.f.status) rows = rows.filter(r => r.status === t.f.status);
      const cmp = {
        'progress-desc': (a, b) => b.p.progress - a.p.progress, 'progress-asc': (a, b) => a.p.progress - b.p.progress,
        recent: (a, b) => b.p.lastActive - a.p.lastActive, stale: (a, b) => a.p.lastActive - b.p.lastActive,
        name: (a, b) => a.learner.name.localeCompare(b.learner.name, 'fr')
      }[t.sort || 'progress-desc'];
      return rows.sort(cmp);
    },
    render(ctx) {
      const s = ctx.load(), all = studentRows(ctx, s);
      const courses = [...new Map(all.map(r => [r.course.id, r.course.title])).entries()];
      const n = all.length, done = all.filter(r => r.status === 'done').length;
      return `${ctx.headView('Suivi des étudiants', ctx.space === 'teacher' ? 'Progression, activité et alertes sur les étudiants de vos cours.' : 'Progression et activité des étudiants sur l’ensemble des cours publiés.')}
        <div class="dc-drawer-body">
          <div class="dc-kpis">${kpi(n, 'Inscriptions')}${kpi(pct(avg(all.map(r => r.p.progress))), 'Progression moyenne')}${kpi(n ? `${Math.round((done / n) * 100)} %` : '—', 'Taux d’achèvement')}${kpi(all.filter(r => r.status === 'struggling').length, 'En difficulté')}${kpi(all.filter(r => r.status === 'inactive').length, 'Inactifs (14 j+)')}</div>
          ${ctx.toolbar('students', { search: 'Rechercher un étudiant ou un cours', filters: [{ key: 'course', label: 'Tous les cours', options: courses }, { key: 'status', label: 'Tous les statuts', options: Object.entries(STATUS).map(([k, v]) => [k, v[0]]) }], sorts: this.sorts, csv: true })}
          <div id="dc-results" class="dc-results">${this.results(ctx)}</div>
          <p class="dc-meta">« En difficulté » : moyenne aux quiz inférieure à 50 %, ou moins de 30 % de progression après 30 jours. « Inactif » : aucune activité depuis 14 jours ou plus.</p>
        </div>`;
    },
    results(ctx) {
      const { esc, rel } = ctx, rows = this.filtered(ctx);
      if (!rows.length) return '<div class="dc-empty"><b>Aucun étudiant à afficher</b>Aucune inscription ne correspond à votre recherche, ou aucun étudiant n’est encore inscrit.</div>';
      return `<p class="dc-count" aria-live="polite">${rows.length} inscription${rows.length > 1 ? 's' : ''}</p>
        <div class="dc-table-wrap"><table class="dc-table"><thead><tr><th scope="col">Étudiant</th><th scope="col">Cours</th><th scope="col">Progression</th><th scope="col">Dernière activité</th><th scope="col">Quiz</th><th scope="col">Statut</th><th scope="col"><span class="dc-sr">Action</span></th></tr></thead><tbody>
        ${rows.map(r => { const [lab, tone] = STATUS[r.status]; const needs = r.status === 'struggling' || r.status === 'inactive'; const sent = Date.now() - r.p.reminderAt < DAY; return `<tr>
          <td><b>${esc(r.learner.name)}</b><small>${esc(r.learner.email)}</small></td><td>${esc(r.course.title)}</td>
          <td class="nowrap">${bar(r.p.progress, r.status === 'inactive' ? 'muted' : '')}<small>${r.p.progress} % · ${r.p.lessonsDone} leçon${r.p.lessonsDone > 1 ? 's' : ''}</small></td>
          <td class="nowrap">${esc(rel(r.p.lastActive))}</td><td>${pct(r.quiz)}</td><td><span class="dc-chip ${tone}">${lab}</span></td>
          <td>${needs ? `<button type="button" class="dc-btn sm" data-dc="students:remind" data-l="${esc(r.learner.id)}" data-c="${esc(r.course.id)}"${sent ? ' disabled' : ''}>${sent ? 'Rappel envoyé' : 'Envoyer un rappel'}</button>` : ''}</td></tr>`; }).join('')}
        </tbody></table></div>`;
    },
    csv(ctx) {
      return { name: `etudiants-${ctx.stamp()}.csv`, headers: ['Étudiant', 'E-mail', 'Cours', 'Progression (%)', 'Leçons terminées', 'Dernière activité', 'Moyenne quiz (%)', 'Statut'],
        rows: this.filtered(ctx).map(r => [r.learner.name, r.learner.email, r.course.title, r.p.progress, r.p.lessonsDone, new Date(r.p.lastActive).toLocaleDateString('fr-FR'), r.quiz ?? '', STATUS[r.status][0]]) };
    },
    handle(act, el, ctx) {
      if (act !== 'remind') return;
      const r = ctx.Workflow.remind(ctx.actor, el.dataset.l, el.dataset.c);
      ctx.toast(r.ok ? r.message : r.error, !r.ok);
    }
  };

  /* ---------- Quiz et évaluations ---------- */
  function quizStats(s, course, lesson) {
    const at = s.attempts.filter(a => a.lessonId === lesson.id && a.courseId === course.id);
    const pass = lesson.quiz.passMark;
    const qs = lesson.quiz.questions.map((q, i) => ({ q, rate: at.length ? Math.round((at.filter(a => a.answers[i] === q.correct).length / at.length) * 100) : null }));
    const bins = [0, 0, 0, 0, 0]; at.forEach(a => { bins[Math.min(4, Math.floor(a.score / 20))]++; });
    return { at, n: at.length, learners: new Set(at.map(a => a.learnerId)).size, mean: avg(at.map(a => a.score)), rate: at.length ? Math.round((at.filter(a => a.score >= pass).length / at.length) * 100) : null, qs, bins, pass };
  }
  function quizRows(ctx, s) {
    const ids = scopeIds(ctx, s), out = [];
    s.catalog.filter(c => ids.has(c.id)).forEach(c => (c.curriculum || []).forEach(m => m.lessons.filter(l => l.type === 'quiz' && l.quiz).forEach(l => out.push({ c, m, l, st: quizStats(s, c, l) }))));
    return out;
  }
  const quizzes = {
    id: 'quizzes', label: 'Quiz et résultats', perm: 'quizzes.view', spaces: ['teacher', 'admin', 'super-admin'], wide: true,
    sorts: [['attempts', 'Plus de tentatives'], ['mean-asc', 'Moyenne (basse)'], ['mean-desc', 'Moyenne (haute)'], ['course', 'Cours (A–Z)']],
    filtered(ctx) {
      const s = ctx.load(), t = ctx.tb('quizzes'), q = t.q.trim().toLowerCase();
      let rows = quizRows(ctx, s);
      if (q) rows = rows.filter(r => `${r.c.title} ${r.l.title}`.toLowerCase().includes(q));
      if (t.f.state === 'with') rows = rows.filter(r => r.st.n > 0); else if (t.f.state === 'without') rows = rows.filter(r => r.st.n === 0);
      const cmp = { attempts: (a, b) => b.st.n - a.st.n, 'mean-asc': (a, b) => (a.st.mean ?? 101) - (b.st.mean ?? 101), 'mean-desc': (a, b) => (b.st.mean ?? -1) - (a.st.mean ?? -1), course: (a, b) => a.c.title.localeCompare(b.c.title, 'fr') }[t.sort || 'attempts'];
      return rows.sort(cmp);
    },
    render(ctx) {
      const st = ctx.st('quizzes');
      if (st.view === 'detail') return this.detail(ctx);
      return `${ctx.headView('Quiz et résultats', 'Notes calculées automatiquement : moyenne, taux de réussite et questions les plus difficiles.')}
        <div class="dc-drawer-body">
          ${ctx.toolbar('quizzes', { search: 'Rechercher un quiz ou un cours', filters: [{ key: 'state', label: 'Tous les quiz', options: [['with', 'Avec tentatives'], ['without', 'Sans tentative']] }], sorts: this.sorts, csv: true })}
          <div id="dc-results" class="dc-results">${this.results(ctx)}</div>
        </div>`;
    },
    results(ctx) {
      const { esc } = ctx, rows = this.filtered(ctx);
      if (!rows.length) return '<div class="dc-empty"><b>Aucun quiz</b>Ajoutez une leçon de type « Quiz » dans le contenu d’un cours pour suivre ses résultats ici.</div>';
      return `<p class="dc-count" aria-live="polite">${rows.length} quiz</p><div class="dc-table-wrap"><table class="dc-table"><thead><tr><th scope="col">Quiz</th><th scope="col">Questions</th><th scope="col">Tentatives</th><th scope="col">Moyenne</th><th scope="col">Réussite</th><th scope="col"><span class="dc-sr">Action</span></th></tr></thead><tbody>
        ${rows.map(r => `<tr><td><b>${esc(r.l.title)}</b><small>${esc(r.c.title)} · seuil ${r.st.pass} %</small></td><td>${r.l.quiz.questions.length}</td><td>${r.st.n}<small>${r.st.learners} étudiant${r.st.learners > 1 ? 's' : ''}</small></td>
          <td>${pct(r.st.mean)}</td><td>${pct(r.st.rate)}</td><td><button type="button" class="dc-btn sm" data-dc="quizzes:detail" data-c="${esc(r.c.id)}" data-l="${esc(r.l.id)}">Détail</button></td></tr>`).join('')}</tbody></table></div>`;
    },
    detail(ctx) {
      const { esc } = ctx, st = ctx.st('quizzes'), s = ctx.load();
      const row = quizRows(ctx, s).find(r => r.c.id === st.c && r.l.id === st.l);
      if (!row) { st.view = 'list'; return this.render(ctx); }
      const x = row.st, max = Math.max(1, ...x.bins), hardest = x.n ? x.qs.reduce((a, b) => (b.rate < a.rate ? b : a)) : null;
      const labels = ['0–19', '20–39', '40–59', '60–79', '80–100'];
      return `${ctx.headView(row.l.title, row.c.title)}
        <div class="dc-drawer-body">
          <div class="dc-actions"><button type="button" class="dc-btn" data-dc="quizzes:back">← Tous les quiz</button></div>
          <div class="dc-kpis">${kpi(x.n, 'Tentatives')}${kpi(pct(x.mean), 'Note moyenne')}${kpi(pct(x.rate), `Réussite (seuil ${x.pass} %)`)}${kpi(x.learners, 'Étudiants')}</div>
          ${x.n ? `<div class="dc-section"><h4>Répartition des notes</h4><div class="dc-hist" role="img" aria-label="Histogramme des notes">${x.bins.map((b, i) => `<div><i style="height:${Math.round((b / max) * 100)}%"></i><b>${b}</b><span>${labels[i]} %</span></div>`).join('')}</div></div>
          <div class="dc-section"><h4>Réussite par question</h4>${x.qs.map(({ q, rate }, i) => `<div class="dc-qrate"><p>${i + 1}. ${esc(q.text)}${hardest && q === hardest.q && x.qs.length > 1 ? ' <span class="dc-chip warn">Plus difficile</span>' : ''}</p>${bar(rate, rate < 50 ? 'warn' : '')}<small>${rate} % de bonnes réponses</small></div>`).join('')}</div>`
          : '<div class="dc-empty"><b>Pas encore de tentatives</b>Les statistiques apparaîtront dès que des étudiants passeront ce quiz (le cours doit être publié).</div>'}
        </div>`;
    },
    csv(ctx) {
      return { name: `quiz-${ctx.stamp()}.csv`, headers: ['Cours', 'Quiz', 'Questions', 'Tentatives', 'Étudiants', 'Moyenne (%)', 'Réussite (%)', 'Seuil (%)'],
        rows: this.filtered(ctx).map(r => [r.c.title, r.l.title, r.l.quiz.questions.length, r.st.n, r.st.learners, r.st.mean ?? '', r.st.rate ?? '', r.st.pass]) };
    },
    handle(act, el, ctx) {
      const st = ctx.st('quizzes');
      if (act === 'detail') { Object.assign(st, { view: 'detail', c: el.dataset.c, l: el.dataset.l }); ctx.go('quizzes'); }
      else if (act === 'back') { st.view = 'list'; ctx.go('quizzes'); }
    },
    onEscape(ctx) { const st = ctx.st('quizzes'); if (st.view === 'detail') { st.view = 'list'; ctx.render(); return true; } return false; }
  };

  /* ---------- Annuaire des utilisateurs ---------- */
  const users = {
    id: 'users', label: 'Utilisateurs', perm: 'users.view', spaces: ['admin', 'super-admin'], wide: true,
    sorts: [['name', 'Nom (A–Z)'], ['login', 'Dernière connexion'], ['role', 'Rôle']],
    rows(ctx) {
      const s = ctx.load(), t = ctx.tb('users'), q = t.q.trim().toLowerCase();
      let rows = s.directory.map(u => ({ ...u, courses: s.catalog.filter(c => c.ownerEmail === u.email).length, perms: u.role === 'admin' ? ((s.access[u.email] || {}).perms || ctx.PERMISSIONS.map(p => p.id).slice(0, 5)).length : null }));
      if (q) rows = rows.filter(u => `${u.name} ${u.email}`.toLowerCase().includes(q));
      if (t.f.role) rows = rows.filter(u => u.role === t.f.role);
      const order = { 'super-admin': 0, admin: 1, teacher: 2, student: 3 };
      const cmp = { name: (a, b) => a.name.localeCompare(b.name, 'fr'), login: (a, b) => b.lastLogin - a.lastLogin, role: (a, b) => order[a.role] - order[b.role] || a.name.localeCompare(b.name, 'fr') }[t.sort || 'name'];
      return rows.sort(cmp);
    },
    render(ctx) {
      return `${ctx.headView('Utilisateurs', ctx.space === 'super-admin' ? 'Changez un rôle, suspendez ou supprimez un compte. Pour nommer un administrateur, changez le rôle d’un compte existant.' : 'Annuaire des utilisateurs de la plateforme.')}
        <div class="dc-drawer-body">
          ${ctx.toolbar('users', { search: 'Rechercher par nom ou e-mail', filters: [{ key: 'role', label: 'Tous les rôles', options: Object.entries(ctx.ROLE_NAMES) }], sorts: this.sorts, csv: true })}
          <div id="dc-results" class="dc-results">${this.results(ctx)}</div>
        </div>${this.dialog(ctx)}`;
    },
    /* Gestion des comptes, réservée au Super Admin (vérifiée aussi par le serveur). */
    dialog(ctx) {
      const u = ctx.st('users').deleting;
      ctx.ui.hold = !!u;
      return u ? `<div class="dc-dialog-wrap"><div class="dc-dialog" role="alertdialog" aria-labelledby="dc-dlg-t"><h3 id="dc-dlg-t">Supprimer le compte de ${ctx.esc(u.name)} ?</h3>
        <p>Le compte, ses inscriptions et sa progression seront définitivement supprimés. Pour seulement bloquer l’accès, suspendez-le.</p>
        <div class="dc-dialog-actions"><button type="button" class="dc-btn" data-dc="users:cancel">Annuler</button><button type="button" class="dc-btn danger" data-dc="users:confirm">Supprimer</button></div></div></div>` : '';
    },
    roleCell(ctx, u) {
      const { esc } = ctx, perms = u.perms != null ? `<small>${u.perms} droit${u.perms > 1 ? 's' : ''} sur ${ctx.PERMISSIONS.length}</small>` : '';
      if (ctx.space !== 'super-admin' || u.role === 'super-admin') return esc(ctx.ROLE_NAMES[u.role]) + perms;
      return `<select data-dc-change="users:role" data-id="${esc(u.id)}" aria-label="Rôle de ${esc(u.name)}">${['student', 'teacher', 'admin'].map(r => `<option value="${r}"${r === u.role ? ' selected' : ''}>${esc(ctx.ROLE_NAMES[r])}</option>`).join('')}</select>${perms}`;
    },
    result(ctx, r, message) { ctx.toast(r.ok ? message : r.error, !r.ok); ctx.render(); },
    onChange(act, el, ctx) { if (act === 'role') this.result(ctx, ctx.Workflow.setRole(ctx.actor, el.dataset.id, el.value), 'Rôle modifié. La personne devra se reconnecter.'); },
    handle(act, el, ctx) {
      const st = ctx.st('users'), u = el.dataset.id && ctx.load().directory.find(x => x.id === el.dataset.id);
      if (act === 'active') this.result(ctx, ctx.Workflow.setActive(ctx.actor, u.id, !u.active), u.active ? 'Compte suspendu.' : 'Compte réactivé.');
      else if (act === 'delete') { st.deleting = u; ctx.render(); }
      else if (act === 'cancel') { st.deleting = null; ctx.render(); }
      else if (act === 'confirm') { const target = st.deleting; st.deleting = null; this.result(ctx, ctx.Workflow.deleteUser(ctx.actor, target.id), 'Compte supprimé.'); }
    },
    onEscape(ctx) { const st = ctx.st('users'); if (!st.deleting) return false; st.deleting = null; ctx.render(); return true; },
    results(ctx) {
      const { esc, rel } = ctx, rows = this.rows(ctx), manage = ctx.space === 'super-admin';
      if (!rows.length) return '<div class="dc-empty"><b>Aucun utilisateur</b>Aucun résultat ne correspond à votre recherche.</div>';
      return `<p class="dc-count" aria-live="polite">${rows.length} utilisateur${rows.length > 1 ? 's' : ''}</p><div class="dc-table-wrap"><table class="dc-table"><thead><tr><th scope="col">Utilisateur</th><th scope="col">Rôle</th><th scope="col">Dernière connexion</th><th scope="col">Cours</th><th scope="col">Statut</th>${manage ? '<th scope="col"><span class="dc-sr">Actions</span></th>' : ''}</tr></thead><tbody>
        ${rows.map(u => `<tr><td><b>${esc(u.name)}</b><small>${esc(u.email)}</small></td><td>${this.roleCell(ctx, u)}</td><td class="nowrap">${esc(rel(u.lastLogin))}</td><td>${u.role === 'teacher' ? u.courses : '—'}</td><td><span class="dc-chip ${u.active ? 'ok' : 'neutral'}">${u.active ? 'Actif' : 'Suspendu'}</span></td>${manage ? `<td>${u.role === 'super-admin' ? '' : `<div class="dc-actions"><button type="button" class="dc-btn sm" data-dc="users:active" data-id="${esc(u.id)}">${u.active ? 'Suspendre' : 'Réactiver'}</button><button type="button" class="dc-btn sm danger" data-dc="users:delete" data-id="${esc(u.id)}">Supprimer</button></div>`}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
    },
    csv(ctx) {
      return { name: `utilisateurs-${ctx.stamp()}.csv`, headers: ['Nom', 'E-mail', 'Rôle', 'Dernière connexion', 'Cours', 'Statut'],
        rows: this.rows(ctx).map(u => [u.name, u.email, ctx.ROLE_NAMES[u.role], u.lastLogin ? new Date(u.lastLogin).toLocaleString('fr-FR') : 'Jamais', u.role === 'teacher' ? u.courses : '', u.active ? 'Actif' : 'Suspendu']) };
    }
  };

  /* ---------- Mon profil ---------- */
  const profile = {
    id: 'profile', label: 'Mon profil', spaces: ['teacher', 'admin', 'super-admin'],
    render(ctx) {
      const { esc, session } = ctx;
      ctx.ui.hold = true; // ne pas effacer la saisie en cours
      const password = (name, label, auto) => `<label>${label}<input name="${name}" type="password" autocomplete="${auto}"></label>`;
      return `${ctx.headView('Mon profil', `${session.title} · compte créé le ${new Date(session.createdAt).toLocaleDateString('fr-FR')}`)}<div class="dc-drawer-body">
        <form id="dc-profile" class="dc-form" novalidate>
          <label>Nom complet<input name="name" autocomplete="name" maxlength="80" value="${esc(session.name)}"></label>
          <label>Adresse e-mail<input type="email" value="${esc(session.email)}" readonly><small>L’adresse e-mail sert d’identifiant et ne peut pas être modifiée ici.</small></label>
          <div class="dc-actions"><button type="button" class="dc-btn primary" data-dc="profile:name">Enregistrer mon nom</button></div>
        </form>
        <h3 class="dc-h">Mot de passe</h3>
        <form id="dc-password" class="dc-form" novalidate>
          ${password('current', 'Mot de passe actuel', 'current-password')}${password('next', 'Nouveau mot de passe (8 caractères minimum)', 'new-password')}
          <div class="dc-actions"><button type="button" class="dc-btn primary" data-dc="profile:password">Changer mon mot de passe</button></div>
        </form></div>`;
    },
    handle(act, el, ctx) {
      const form = id => ctx.drawer.querySelector(id).elements;
      if (act === 'name') {
        const r = ctx.Workflow.updateName(ctx.actor, form('#dc-profile').name.value);
        ctx.toast(r.ok ? 'Nom enregistré.' : r.error, !r.ok);
      } else if (act === 'password') {
        const { current, next } = form('#dc-password');
        const r = ctx.Workflow.changePassword(ctx.actor, current.value, next.value);
        ctx.toast(r.ok ? 'Mot de passe modifié. Vos autres appareils sont déconnectés.' : r.error, !r.ok);
        if (r.ok) current.value = next.value = '';
      }
    }
  };

  /* ---------- Paramètres : affichage, enregistré dans ce navigateur (le Super Admin a sa propre page) ---------- */
  const settings = {
    id: 'settings', label: 'Paramètres', spaces: ['teacher', 'admin'],
    render(ctx) {
      const dark = document.documentElement.classList.contains('dark'), english = document.documentElement.lang === 'en';
      const choice = (act, label, on) => `<button type="button" class="dc-btn${on ? ' primary' : ''}" data-dc="settings:${act}" aria-pressed="${on}">${label}</button>`;
      return `${ctx.headView('Paramètres', 'Préférences d’affichage sur cet appareil.')}<div class="dc-drawer-body">
        <h3 class="dc-h">Thème</h3><div class="dc-actions">${choice('light', 'Clair', !dark)}${choice('dark', 'Sombre', dark)}</div>
        <h3 class="dc-h">Langue du tableau de bord</h3><div class="dc-actions">${choice('fr', 'Français', !english)}${choice('en', 'English', english)}</div>
        <h3 class="dc-h">Compte</h3><div class="dc-actions"><button type="button" class="dc-btn" data-dc="app" data-app="profile">Modifier mon nom ou mon mot de passe</button></div></div>`;
    },
    handle(act, el, ctx) { // on réutilise les boutons de la barre du haut
      const dark = document.documentElement.classList.contains('dark');
      if (act === 'fr' || act === 'en') document.getElementById(`lang-${act}-btn`).click();
      else if ((act === 'dark') !== dark) document.getElementById('theme-toggle-btn').click();
      ctx.render();
    }
  };

  [students, quizzes, users, profile, settings].forEach(a => DC.registerApp(a));
})();
