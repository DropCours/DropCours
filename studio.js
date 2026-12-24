/* DropCours — Studio : modules, leçons (vidéo, PDF, texte, quiz), réorganisation, aperçu avant publication. */
(() => {
  'use strict';
  const DC = window.DropCours;
  if (!DC || !DC.registerApp) return;
  const TYPE_LABEL = { video: 'Vidéo', pdf: 'PDF', text: 'Texte', quiz: 'Quiz' };
  const isRealUrl = u => /^https?:\/\//i.test(u || '') && !/dropcours\.demo/i.test(u);
  const lessonsOf = c => (c.curriculum || []).reduce((n, m) => n + m.lessons.length, 0);
  const minutesOf = c => (c.curriculum || []).reduce((n, m) => n + m.lessons.reduce((k, l) => k + (l.minutes || 0), 0), 0);
  const fmtMin = m => (m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`);
  const blankQuestion = () => ({ id: `q-${Math.random().toString(36).slice(2, 8)}`, text: '', options: ['', '', '', ''], correct: 0, explain: '' });
  const blankLesson = () => ({ title: '', type: 'video', minutes: 10, url: '', fileName: '', size: 0, content: '', quiz: { passMark: 70, questions: [blankQuestion()] } });

  const app = {
    id: 'studio', label: 'Contenu des cours', spaces: ['teacher', 'admin', 'super-admin'], toolSpaces: ['teacher'],

    // Le formateur modifie ses cours non publiés ; le Super Admin peut tout modifier.
    canEdit: (ctx, c) => ctx.space === 'super-admin' || (ctx.space === 'teacher' && c.ownerEmail === ctx.actor.email && ctx.EDITABLE.includes(c.status)),

    render(ctx) {
      const { esc, ui } = ctx, st = ctx.st('studio'), s = ctx.load();
      if (!st.view) st.view = 'list';
      const c = st.courseId ? ctx.findCourse(s, st.courseId) : null;
      if (st.view !== 'list' && !c) { st.view = 'list'; st.courseId = null; }
      const canEdit = !!c && this.canEdit(ctx, c);
      ui.hold = ['lesson', 'quiz', 'edit'].includes(st.view) || !!st.dialog;
      let html;
      if (st.view === 'edit') html = this.edit(ctx, c, canEdit);
      else if (st.view === 'lesson') html = this.lesson(ctx, c);
      else if (st.view === 'preview') html = this.preview(ctx, c, canEdit);
      else if (st.view === 'quiz') html = this.quiz(ctx, c);
      else html = this.list(ctx, s);
      return html + this.dialog(ctx, c);
    },

    /* ---------- Liste ---------- */
    list(ctx, s) {
      const { esc, chip } = ctx;
      const courses = ctx.scopeCourses(s);
      return `${ctx.headView('Contenu des cours', 'Construisez le programme de chaque cours : modules, leçons, vidéos, PDF et quiz.')}
        <div class="dc-drawer-body">
          ${courses.length ? courses.map(c => `<article class="dc-card">
            <div class="dc-card-top"><h3>${esc(c.title)}</h3>${chip(c.status)}</div>
            <p class="dc-meta">${(c.curriculum || []).length} module${(c.curriculum || []).length > 1 ? 's' : ''} · ${lessonsOf(c)} leçon${lessonsOf(c) > 1 ? 's' : ''} · ${esc(fmtMin(minutesOf(c)))}</p>
            <div class="dc-actions"><button type="button" class="dc-btn primary" data-dc="studio:open" data-id="${esc(c.id)}">${this.canEdit(ctx, c) ? 'Gérer le contenu' : 'Consulter le contenu'}</button>
            <button type="button" class="dc-btn" data-dc="studio:preview" data-id="${esc(c.id)}">Aperçu</button></div></article>`).join('')
          : '<div class="dc-empty"><b>Aucun cours</b>Créez d’abord un cours avec « Nouveau cours », puis revenez construire son contenu.</div>'}
        </div>`;
    },

    /* ---------- Éditeur de programme ---------- */
    edit(ctx, c, canEdit) {
      const { esc, chip } = ctx, st = ctx.st('studio');
      const lock = !canEdit ? `<p class="dc-reason">Contenu en lecture seule : ${ctx.EDITABLE.includes(c.status) ? 'seul le formateur du cours peut le modifier.' : 'le cours est en validation ou publié.'}</p>` : '';
      const dis = canEdit ? '' : ' disabled';
      const mods = c.curriculum;
      return `${ctx.headView(c.title, 'Programme du cours')}
        <div class="dc-drawer-body">
          <div class="dc-actions"><button type="button" class="dc-btn" data-dc="studio:list">← Mes cours</button><button type="button" class="dc-btn" data-dc="studio:preview" data-id="${esc(c.id)}">Aperçu avant publication</button></div>
          <div>${chip(c.status)} <span class="dc-meta">${mods.length} module${mods.length > 1 ? 's' : ''} · ${lessonsOf(c)} leçon${lessonsOf(c) > 1 ? 's' : ''} · ${esc(fmtMin(minutesOf(c)))}</span></div>
          ${lock}
          ${canEdit && mods.length ? '<p class="dc-meta">Astuce : faites glisser les modules et les leçons pour les réorganiser, ou utilisez les flèches.</p>' : ''}
          <div class="dc-modules" data-modules>
            ${mods.length ? mods.map((m, mi) => `<section class="dc-module" ${canEdit ? 'draggable="true"' : ''} data-mid="${esc(m.id)}" data-drag="module">
              <div class="dc-module-head">
                ${canEdit ? '<span class="dc-grip" aria-hidden="true" title="Glisser pour déplacer">⋮⋮</span>' : ''}
                <input class="dc-module-title" value="${esc(m.title)}" maxlength="120" aria-label="Titre du module ${mi + 1}" data-dc-change="studio:rename" data-mid="${esc(m.id)}"${dis}>
                ${canEdit ? `<button type="button" class="dc-icon-btn sm" data-dc="studio:mod-up" data-mid="${esc(m.id)}" aria-label="Monter le module"${mi === 0 ? ' disabled' : ''}>↑</button>
                <button type="button" class="dc-icon-btn sm" data-dc="studio:mod-down" data-mid="${esc(m.id)}" aria-label="Descendre le module"${mi === mods.length - 1 ? ' disabled' : ''}>↓</button>
                <button type="button" class="dc-icon-btn sm danger" data-dc="studio:ask-del-module" data-mid="${esc(m.id)}" aria-label="Supprimer le module">✕</button>` : ''}
              </div>
              <ol class="dc-lessons" data-lessons data-mid="${esc(m.id)}">
                ${m.lessons.map((l, li) => `<li class="dc-lesson" ${canEdit ? 'draggable="true"' : ''} data-drag="lesson" data-lid="${esc(l.id)}" data-mid="${esc(m.id)}">
                  <span class="dc-type t-${l.type}">${TYPE_LABEL[l.type]}</span>
                  <span class="dc-lesson-title">${esc(l.title)}<small>${l.minutes || 0} min${l.type === 'quiz' && l.quiz ? ` · ${l.quiz.questions.length} question${l.quiz.questions.length > 1 ? 's' : ''}` : ''}</small></span>
                  ${canEdit ? `<button type="button" class="dc-link" data-dc="studio:edit-lesson" data-mid="${esc(m.id)}" data-lid="${esc(l.id)}">Modifier</button>
                  <button type="button" class="dc-icon-btn sm" data-dc="studio:les-up" data-mid="${esc(m.id)}" data-lid="${esc(l.id)}" aria-label="Monter la leçon"${li === 0 ? ' disabled' : ''}>↑</button>
                  <button type="button" class="dc-icon-btn sm" data-dc="studio:les-down" data-mid="${esc(m.id)}" data-lid="${esc(l.id)}" aria-label="Descendre la leçon"${li === m.lessons.length - 1 ? ' disabled' : ''}>↓</button>
                  <button type="button" class="dc-icon-btn sm danger" data-dc="studio:ask-del-lesson" data-mid="${esc(m.id)}" data-lid="${esc(l.id)}" aria-label="Supprimer la leçon">✕</button>` : ''}
                </li>`).join('') || '<li class="dc-lesson-empty">Aucune leçon dans ce module.</li>'}
              </ol>
              ${canEdit ? `<button type="button" class="dc-btn sm" data-dc="studio:new-lesson" data-mid="${esc(m.id)}">+ Ajouter une leçon</button>` : ''}
            </section>`).join('') : '<div class="dc-empty"><b>Aucun module</b>Ajoutez un premier module pour structurer votre cours.</div>'}
          </div>
          ${canEdit ? `<div class="dc-add-module"><input id="dc-new-module" placeholder="Titre du nouveau module" maxlength="120" aria-label="Titre du nouveau module"><button type="button" class="dc-btn primary" data-dc="studio:add-module">+ Ajouter un module</button></div>` : ''}
        </div>`;
    },

    /* ---------- Éditeur de leçon ---------- */
    lesson(ctx, c) {
      const { esc } = ctx, st = ctx.st('studio'), d = st.draft;
      const t = d.type;
      const sel = (v, cur) => (v === cur ? ' selected' : '');
      return `${ctx.headView(st.lessonId ? 'Modifier la leçon' : 'Nouvelle leçon', c.title)}
        <div class="dc-drawer-body">
          <form id="dc-lesson" class="dc-form" novalidate>
            <label>Titre de la leçon<input name="title" maxlength="120" value="${esc(d.title)}" autocomplete="off"></label>
            <div class="dc-row">
              <label>Type de contenu<select name="type" data-dc-change="studio:type"><option value="video"${sel('video', t)}>Vidéo</option><option value="pdf"${sel('pdf', t)}>Document PDF</option><option value="text"${sel('text', t)}>Texte</option><option value="quiz"${sel('quiz', t)}>Quiz</option></select></label>
              <label>Durée estimée (min)<input name="minutes" type="number" min="0" max="600" value="${d.minutes}"></label>
            </div>
            ${t === 'video' || t === 'pdf' ? `<label>${t === 'video' ? 'Lien de la vidéo' : 'Lien du PDF'}<input name="url" type="url" placeholder="https://…" value="${esc(d.url)}"><small>Collez le lien d’hébergement (YouTube, Vimeo, Drive, serveur…).</small></label>
` : ''}
            ${t === 'text' ? `<label>Contenu<textarea name="content" rows="12">${esc(d.content)}</textarea><small>Mise en forme : ## titre, **gras**, - liste.</small></label>
              <div class="dc-actions"><button type="button" class="dc-btn sm" data-dc="studio:add-code">+ Bloc de code</button></div>` : ''}
            ${t === 'quiz' ? this.quizEditor(ctx, d) : ''}
            ${st.error ? `<p class="dc-error" role="alert">${esc(st.error)}</p>` : ''}
            <div class="dc-actions"><button type="button" class="dc-btn primary" data-dc="studio:lesson-save">Enregistrer la leçon</button><button type="button" class="dc-btn" data-dc="studio:lesson-cancel">Annuler</button></div>
          </form>
        </div>`;
    },
    quizEditor(ctx, d) {
      const { esc } = ctx;
      return `<div class="dc-quiz-editor">
        <label>Note minimale pour réussir (%)<input name="passMark" type="number" min="1" max="100" value="${d.quiz.passMark}"></label>
        ${d.quiz.questions.map((q, i) => `<fieldset class="dc-question"><legend>Question ${i + 1}</legend>
          <label>Énoncé<input name="q${i}_text" value="${esc(q.text)}" maxlength="300"></label>
          <div class="dc-options">${q.options.map((o, j) => `<div class="dc-option"><input type="radio" name="q${i}_correct" value="${j}"${q.correct === j ? ' checked' : ''} aria-label="Bonne réponse : réponse ${j + 1}"><input name="q${i}_o${j}" value="${esc(o)}" placeholder="Réponse ${j + 1}" maxlength="160" aria-label="Réponse ${j + 1}">${q.options.length > 2 ? `<button type="button" class="dc-icon-btn sm" data-dc="studio:del-option" data-i="${i}" data-j="${j}" aria-label="Retirer la réponse ${j + 1}">✕</button>` : ''}</div>`).join('')}</div>
          <small>Cochez la bonne réponse. Les réponses vides sont ignorées.</small>
          <label>Explication affichée après la correction (facultatif)<input name="q${i}_explain" value="${esc(q.explain)}" maxlength="300"></label>
          <div class="dc-actions">${q.options.length < 5 ? `<button type="button" class="dc-btn sm" data-dc="studio:add-option" data-i="${i}">+ Réponse</button>` : ''}${d.quiz.questions.length > 1 ? `<button type="button" class="dc-btn sm danger" data-dc="studio:del-question" data-i="${i}">Supprimer la question</button>` : ''}</div>
        </fieldset>`).join('')}
        <button type="button" class="dc-btn sm" data-dc="studio:add-question">+ Ajouter une question</button>
      </div>`;
    },
    readLesson(ctx) {
      const st = ctx.st('studio'), f = ctx.drawer.querySelector('#dc-lesson');
      if (!f) return;
      const g = n => (f.elements[n] ? f.elements[n].value : '');
      const d = st.draft;
      d.title = g('title'); d.type = g('type') || d.type; d.minutes = g('minutes') === '' ? 0 : Number(g('minutes'));
      if (f.elements.url) d.url = g('url');
      if (f.elements.content) d.content = g('content');
      if (d.type === 'quiz' && f.elements.passMark) {
        d.quiz.passMark = Number(g('passMark')) || 70;
        d.quiz.questions.forEach((q, i) => {
          q.text = g(`q${i}_text`); q.explain = g(`q${i}_explain`);
          q.options = q.options.map((_, j) => g(`q${i}_o${j}`));
          const r = f.querySelector(`input[name="q${i}_correct"]:checked`); q.correct = r ? Number(r.value) : 0;
        });
      }
    },

    /* ---------- Aperçu étudiant ---------- */
    preview(ctx, c, canEdit) {
      const { esc, chip } = ctx;
      const mods = c.curriculum || [];
      const ok = [
        ['Titre et description renseignés (30 caractères minimum)', c.title.length >= 5 && (c.description || '').length >= 30, true],
        ['Au moins un module', mods.length > 0, true],
        ['Chaque module contient au moins une leçon', mods.length > 0 && mods.every(m => m.lessons.length > 0), true],
        ['Au moins une évaluation (quiz) — recommandé', mods.some(m => m.lessons.some(l => l.type === 'quiz')), false]
      ];
      const real = u => (isRealUrl(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">Ouvrir la source</a>` : '');
      return `${ctx.headView(c.title, `Aperçu tel que les étudiants le verront · par ${c.ownerName}`)}
        <div class="dc-drawer-body">
          <div class="dc-actions"><button type="button" class="dc-btn" data-dc="studio:back-from-preview">← Retour</button>${this.canEdit(ctx, c) ? `<button type="button" class="dc-btn primary" data-dc="studio:open" data-id="${esc(c.id)}">Modifier le contenu</button>` : ''}</div>
          <div>${chip(c.status)} <span class="dc-meta">${esc(c.category || '')} · ${esc(c.level || '')} · ${mods.length} module${mods.length > 1 ? 's' : ''} · ${lessonsOf(c)} leçons · ${esc(fmtMin(minutesOf(c)))}</span></div>
          ${canEdit ? `<div class="dc-section"><h4>Prêt pour la validation ?</h4><ul class="dc-checklist">${ok.map(([l, good, req]) => `<li class="${good ? 'ok' : req ? 'ko' : 'warn'}"><span aria-hidden="true">${good ? '✓' : req ? '✕' : '!'}</span> ${esc(l)}<span class="dc-sr">${good ? ' : fait' : req ? ' : à compléter' : ' : conseillé'}</span></li>`).join('')}</ul></div>` : ''}
          <div class="dc-section"><h4>Description</h4><p>${esc(c.description || 'Aucune description.')}</p></div>
          <div class="dc-section"><h4>Programme</h4>
          ${mods.length ? mods.map((m, mi) => `<details class="dc-pv-module" open><summary><b>Module ${mi + 1} · ${esc(m.title)}</b> <small>${m.lessons.length} leçon${m.lessons.length > 1 ? 's' : ''}</small></summary>
            ${m.lessons.map(l => `<details class="dc-pv-lesson"><summary><span class="dc-type t-${l.type}">${TYPE_LABEL[l.type]}</span> ${esc(l.title)} <small>${l.minutes || 0} min</small></summary>
              <div class="dc-pv-body">${l.type === 'video' ? `<p class="dc-meta">${l.fileName ? `Fichier : ${esc(l.fileName)}` : `Source : ${esc(l.url)}`} ${real(l.url)}</p>`
                : l.type === 'pdf' ? `<p>Document PDF : ${esc(l.fileName || l.url)} ${real(l.url)}</p>`
                  : l.type === 'text' ? ctx.richText(l.content)
                    : `<p>${l.quiz.questions.length} question${l.quiz.questions.length > 1 ? 's' : ''} · réussite à partir de ${l.quiz.passMark} %</p><button type="button" class="dc-btn primary sm" data-dc="studio:quiz-start" data-lid="${esc(l.id)}">Passer le quiz</button>`}</div></details>`).join('') || '<p class="dc-meta">Aucune leçon.</p>'}
          </details>`).join('') : '<div class="dc-empty"><b>Aucun contenu</b>Ce cours ne contient pas encore de module.</div>'}</div>
        </div>`;
    },

    /* ---------- Passage d'un quiz (auto-correction, non enregistré) ---------- */
    quiz(ctx, c) {
      const { esc } = ctx, st = ctx.st('studio');
      const lesson = (c.curriculum || []).flatMap(m => m.lessons).find(l => l.id === st.lessonId);
      if (!lesson || !lesson.quiz) return `${ctx.headView('Quiz introuvable', c.title)}<div class="dc-drawer-body"><button type="button" class="dc-btn" data-dc="studio:quiz-exit">← Retour</button></div>`;
      const q = lesson.quiz, r = st.result;
      const body = q.questions.map((qq, i) => {
        const chosen = r ? r.answers[i] : undefined;
        return `<fieldset class="dc-question${r ? (chosen === qq.correct ? ' good' : ' bad') : ''}"><legend>${i + 1}. ${esc(qq.text)}</legend>
          ${qq.options.map((o, j) => `<label class="dc-choice${r && j === qq.correct ? ' is-correct' : ''}${r && chosen === j && j !== qq.correct ? ' is-wrong' : ''}"><input type="radio" name="a${i}" value="${j}"${chosen === j ? ' checked' : ''}${r ? ' disabled' : ''}> ${esc(o)}</label>`).join('')}
          ${r ? `<p class="dc-meta">${chosen === qq.correct ? '✓ Bonne réponse.' : `✕ Réponse attendue : ${esc(qq.options[qq.correct])}.`} ${esc(qq.explain)}</p>` : ''}</fieldset>`;
      }).join('');
      const pass = r && r.score >= q.passMark;
      return `${ctx.headView(lesson.title, `${c.title} · aperçu du quiz`)}
        <div class="dc-drawer-body">
          ${r ? `<div class="dc-score ${pass ? 'pass' : 'fail'}" role="status"><b>${r.score} %</b> · ${r.right}/${r.total} bonnes réponses · ${pass ? 'Réussi' : `Échec (seuil : ${q.passMark} %)`}</div>` : '<p class="dc-meta">Ce passage est un test : il n’est pas enregistré dans les statistiques.</p>'}
          <form id="dc-quiz" class="dc-form" novalidate>${body}</form>
          <div class="dc-actions">${r ? '<button type="button" class="dc-btn primary" data-dc="studio:quiz-retry">Recommencer</button>' : '<button type="button" class="dc-btn primary" data-dc="studio:quiz-submit">Valider mes réponses</button>'}<button type="button" class="dc-btn" data-dc="studio:quiz-exit">Retour à l’aperçu</button></div>
        </div>`;
    },

    dialog(ctx, c) {
      const st = ctx.st('studio'), d = st.dialog, { esc } = ctx;
      if (!d || !c) return '';
      const m = c.curriculum.find(x => x.id === d.mid), l = m && m.lessons.find(x => x.id === d.lid);
      const name = d.type === 'module' ? (m && m.title) : (l && l.title);
      if (!name) return '';
      return `<div class="dc-dialog-wrap"><div class="dc-dialog" role="alertdialog" aria-labelledby="dc-dlg-t"><h3 id="dc-dlg-t">Supprimer ${d.type === 'module' ? 'ce module' : 'cette leçon'} ?</h3>
        <p>« ${esc(name)} » ${d.type === 'module' ? `et ses ${m.lessons.length} leçon${m.lessons.length > 1 ? 's' : ''} seront supprimés` : 'sera supprimée'} définitivement.</p>
        <div class="dc-dialog-actions"><button type="button" class="dc-btn" data-dc="studio:dialog-cancel">Annuler</button><button type="button" class="dc-btn danger" data-dc="studio:dialog-ok">Supprimer</button></div></div></div>`;
    },

    /* ---------- Actions ---------- */
    handle(act, el, ctx) {
      const st = ctx.st('studio'), W = ctx.Workflow, a = ctx.actor;
      const run = (r, msg) => { if (!r.ok) { ctx.toast(r.error, true); return false; } if (msg) ctx.toast(msg); return true; };
      const open = (view, patch = {}) => { Object.assign(st, { view }, patch); ctx.go('studio', { focus: null }); };
      const course = () => ctx.findCourse(ctx.load(), st.courseId);
      const accessible = id => { const c = ctx.findCourse(ctx.load(), id); return c && !(c.status === 'draft' && c.ownerEmail !== a.email) ? c : null; };
      switch (act) {
        case 'list': open('list', { courseId: null, dialog: null }); break;
        case 'open': if (accessible(el.dataset.id)) open('edit', { courseId: el.dataset.id, dialog: null }); else ctx.toast('Ce cours n’est pas accessible.', true); break;
        case 'preview': if (accessible(el.dataset.id)) open('preview', { courseId: el.dataset.id, from: ctx.ui.app === 'studio' && st.view === 'edit' ? 'edit' : ctx.ui.app === 'studio' ? 'list' : 'detail', dialog: null }); else ctx.toast('Ce cours n’est pas accessible.', true); break;
        case 'back-from-preview':
          if (st.from === 'detail') { ctx.go('courses', { view: 'detail', courseId: st.courseId }); } else open(st.from === 'edit' ? 'edit' : 'list', st.from === 'edit' ? {} : { courseId: null });
          break;
        case 'add-module': {
          const input = ctx.drawer.querySelector('#dc-new-module');
          if (run(W.addModule(a, st.courseId, input ? input.value : ''), 'Module ajouté.')) open('edit', { focus: null }); else if (input) input.focus();
          break;
        }
        case 'mod-up': case 'mod-down': {
          const c = course(), i = c.curriculum.findIndex(m => m.id === el.dataset.mid);
          if (run(W.moveModule(a, st.courseId, el.dataset.mid, act === 'mod-up' ? i - 1 : i + 1))) open('edit');
          break;
        }
        case 'les-up': case 'les-down': {
          const c = course(), m = c.curriculum.find(x => x.id === el.dataset.mid), i = m.lessons.findIndex(l => l.id === el.dataset.lid);
          if (run(W.moveLesson(a, st.courseId, el.dataset.lid, m.id, act === 'les-up' ? i - 1 : i + 2))) open('edit');
          break;
        }
        case 'ask-del-module': st.dialog = { type: 'module', mid: el.dataset.mid }; ctx.render(); break;
        case 'ask-del-lesson': st.dialog = { type: 'lesson', mid: el.dataset.mid, lid: el.dataset.lid }; ctx.render(); break;
        case 'dialog-cancel': st.dialog = null; ctx.render(); break;
        case 'dialog-ok': {
          const d = st.dialog; if (!d) break;
          const r = d.type === 'module' ? W.removeModule(a, st.courseId, d.mid) : W.removeLesson(a, st.courseId, d.mid, d.lid);
          st.dialog = null; if (run(r, d.type === 'module' ? 'Module supprimé.' : 'Leçon supprimée.')) ctx.render(); else ctx.render();
          break;
        }
        case 'new-lesson': open('lesson', { moduleId: el.dataset.mid, lessonId: null, draft: blankLesson(), error: '' }); break;
        case 'edit-lesson': {
          const c = course(), m = c.curriculum.find(x => x.id === el.dataset.mid), l = m && m.lessons.find(x => x.id === el.dataset.lid);
          if (!l) break;
          const draft = JSON.parse(JSON.stringify({ ...blankLesson(), ...l }));
          if (!draft.quiz) draft.quiz = blankLesson().quiz;
          open('lesson', { moduleId: m.id, lessonId: l.id, draft, error: '' });
          break;
        }
        case 'type': this.readLesson(ctx); if (st.draft.type === 'quiz' && !st.draft.quiz.questions.length) st.draft.quiz.questions.push(blankQuestion()); ctx.render(); break;
        case 'add-code': {
          // Entoure la sélection de ``` : elle s'affichera dans un cadre de code.
          const area = ctx.drawer.querySelector('#dc-lesson').elements.content, { selectionStart: start, selectionEnd: end, value } = area;
          const code = value.slice(start, end) || 'Votre code ici';
          const before = start && value[start - 1] !== '\n' ? '\n```\n' : '```\n';
          area.setRangeText(`${before}${code}\n\`\`\`\n`, start, end);
          area.focus(); area.setSelectionRange(start + before.length, start + before.length + code.length);
          break;
        }
        case 'add-question': this.readLesson(ctx); st.draft.quiz.questions.push(blankQuestion()); ctx.render(); break;
        case 'del-question': this.readLesson(ctx); st.draft.quiz.questions.splice(Number(el.dataset.i), 1); ctx.render(); break;
        case 'add-option': { this.readLesson(ctx); const q = st.draft.quiz.questions[Number(el.dataset.i)]; if (q.options.length < 5) q.options.push(''); ctx.render(); break; }
        case 'del-option': {
          this.readLesson(ctx); const q = st.draft.quiz.questions[Number(el.dataset.i)], j = Number(el.dataset.j);
          if (q.options.length > 2) { q.options.splice(j, 1); if (q.correct === j) q.correct = 0; else if (q.correct > j) q.correct--; }
          ctx.render(); break;
        }
        case 'lesson-save': {
          this.readLesson(ctx);
          const r = W.saveLesson(a, st.courseId, st.moduleId, st.lessonId, st.draft);
          if (!r.ok) { st.error = r.error; ctx.render(); const e = ctx.drawer.querySelector('.dc-error'); if (e) e.scrollIntoView({ block: 'nearest' }); break; }
          ctx.toast('Leçon enregistrée.'); open('edit', { draft: null, error: '' });
          break;
        }
        case 'lesson-cancel': open('edit', { draft: null, error: '' }); break;
        case 'quiz-start': st.lessonId = el.dataset.lid; open('quiz', { result: null }); break;
        case 'quiz-submit': {
          const c = course(), l = c.curriculum.flatMap(m => m.lessons).find(x => x.id === st.lessonId);
          const answers = l.quiz.questions.map((_, i) => { const r = ctx.drawer.querySelector(`input[name="a${i}"]:checked`); return r ? Number(r.value) : -1; });
          if (answers.includes(-1)) { ctx.toast('Répondez à toutes les questions avant de valider.', true); break; }
          const g = DC.data.gradeQuiz(l.quiz, answers);
          st.result = { ...g, answers }; ctx.render();
          break;
        }
        case 'quiz-retry': st.result = null; ctx.render(); break;
        case 'quiz-exit': open('preview', { result: null }); break;
        default: break;
      }
    },
    onChange(act, el, ctx) {
      const st = ctx.st('studio');
      if (act === 'rename') {
        const r = ctx.Workflow.renameModule(ctx.actor, st.courseId, el.dataset.mid, el.value);
        if (!r.ok) { ctx.toast(r.error, true); ctx.render(); }
      } else this.handle(act, el, ctx);
    },
    onEscape(ctx) {
      const st = ctx.st('studio');
      if (st.dialog) { st.dialog = null; ctx.render(); return true; }
      if (st.view === 'lesson') { this.handle('lesson-cancel', null, ctx); return true; }
      if (st.view === 'quiz') { this.handle('quiz-exit', null, ctx); return true; }
      return false;
    },

    /* ---------- Glisser-déposer ---------- */
    afterRender(ctx) {
      const st = ctx.st('studio');
      if (st.view !== 'edit') return;
      const root = ctx.drawer.querySelector('[data-modules]');
      if (!root || !root.querySelector('[draggable="true"]')) return;
      let drag = null;
      const clear = () => root.querySelectorAll('.drop-before, .drop-end').forEach(e => e.classList.remove('drop-before', 'drop-end'));
      const indexAt = (list, y, sel) => {
        const items = [...list.querySelectorAll(sel)];
        for (let i = 0; i < items.length; i++) { const r = items[i].getBoundingClientRect(); if (y < r.top + r.height / 2) return { index: i, el: items[i] }; }
        return { index: items.length, el: null };
      };
      root.addEventListener('dragstart', e => {
        const t = e.target.closest('[data-drag]'); if (!t) return;
        e.stopPropagation();
        drag = { kind: t.dataset.drag, mid: t.dataset.mid, lid: t.dataset.lid };
        e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', drag.lid || drag.mid);
        t.classList.add('dragging');
      });
      root.addEventListener('dragend', () => { drag = null; clear(); root.querySelectorAll('.dragging').forEach(e => e.classList.remove('dragging')); });
      root.addEventListener('dragover', e => {
        if (!drag) return;
        e.preventDefault(); clear();
        if (drag.kind === 'lesson') {
          const list = e.target.closest('[data-lessons]'); if (!list) return;
          const { el } = indexAt(list, e.clientY, '[data-drag="lesson"]'); (el || list).classList.add(el ? 'drop-before' : 'drop-end');
        } else {
          const { el } = indexAt(root, e.clientY, ':scope > [data-drag="module"]'); (el || root).classList.add(el ? 'drop-before' : 'drop-end');
        }
      });
      root.addEventListener('drop', e => {
        if (!drag) return;
        e.preventDefault();
        const d = drag; drag = null; clear();
        const c = ctx.findCourse(ctx.load(), st.courseId); if (!c) return;
        let r;
        if (d.kind === 'lesson') {
          const list = e.target.closest('[data-lessons]'); if (!list) return;
          const { index } = indexAt(list, e.clientY, '[data-drag="lesson"]');
          r = ctx.Workflow.moveLesson(ctx.actor, st.courseId, d.lid, list.dataset.mid, index);
        } else {
          const from = c.curriculum.findIndex(m => m.id === d.mid);
          const { index } = indexAt(root, e.clientY, ':scope > [data-drag="module"]');
          r = ctx.Workflow.moveModule(ctx.actor, st.courseId, d.mid, from < index ? index - 1 : index);
        }
        if (!r.ok) ctx.toast(r.error, true);
        ctx.render();
      });
    }
  };
  DC.registerApp(app);
})();
