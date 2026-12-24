/* DropCours — inscription à un cours, lecture des leçons et passage des quiz. */
(() => {
  'use strict';
  const DC = window.DropCours;
  if (!DC.getSession()) return;
  const { esc, richText } = DC.core;
  const TEXT = {
    fr: { close: 'Fermer', previous: '← Précédente', next: 'Suivante →', finish: 'Marquer comme terminée', done: '✓ Leçon terminée', lesson: 'Leçon', of: 'sur', open: 'Ouvrir', soon: 'Ce support n’est pas encore disponible.', submit: 'Valider mes réponses', retry: 'Recommencer', passed: 'Réussi', failed: 'À retravailler', threshold: 'réussite à partir de', good: 'Bonne réponse.', expected: 'Réponse attendue :', completed: 'Bravo, vous avez terminé cette formation !', video: 'la vidéo', pdf: 'le PDF' },
    en: { close: 'Close', previous: '← Previous', next: 'Next →', finish: 'Mark as completed', done: '✓ Lesson completed', lesson: 'Lesson', of: 'of', open: 'Open', soon: 'This material is not available yet.', submit: 'Submit my answers', retry: 'Try again', passed: 'Passed', failed: 'Keep practising', threshold: 'pass mark', good: 'Correct.', expected: 'Expected answer:', completed: 'Well done, you have completed this course!', video: 'the video', pdf: 'the PDF' }
  };
  const t = key => (TEXT[document.documentElement.lang] || TEXT.fr)[key];

  const overlay = document.createElement('div');
  overlay.className = 'dc-overlay'; overlay.hidden = true;
  const drawer = document.createElement('aside');
  drawer.className = 'dc-drawer wide'; drawer.hidden = true;
  drawer.setAttribute('role', 'dialog'); drawer.setAttribute('aria-modal', 'true');
  document.body.append(overlay, drawer);

  let courseId, lessonId, result = null, error = '', opener = null;
  const current = () => {
    const { catalog, progress } = DC.load();
    const course = catalog.find(c => c.id === courseId), lessons = DC.data.allLessons(course);
    return { course, lessons, progress: progress.find(p => p.courseId === courseId), index: lessons.findIndex(l => l.id === lessonId) };
  };

  function open(id, lesson) {
    courseId = id; result = null; error = '';
    const { lessons, progress } = current();
    // Sans leçon précisée : la première qui n'est pas terminée.
    lessonId = lesson || (lessons.find(l => !progress.doneLessons.includes(l.id)) || lessons[0]).id;
    if (drawer.hidden) opener = document.activeElement;
    overlay.hidden = drawer.hidden = false;
    render();
    drawer.querySelector('[data-close]').focus();
  }
  function close() {
    overlay.hidden = drawer.hidden = true;
    if (opener && opener.isConnected) opener.focus();
  }

  function quizHtml(quiz) {
    const { answers, corrections } = result || {};
    return `${result ? `<div class="dc-score ${result.passed ? 'pass' : 'fail'}" role="status"><b>${result.score} %</b> · ${result.right}/${result.total} · ${t(result.passed ? 'passed' : 'failed')}</div>` : ''}
      <p class="dc-meta">${t('threshold')} ${quiz.passMark} %</p>
      <form id="learn-quiz" class="dc-form" novalidate>${quiz.questions.map((q, i) => {
        const fix = corrections && corrections[i], good = fix && answers[i] === fix.correct;
        return `<fieldset class="dc-question${fix ? (good ? ' good' : ' bad') : ''}"><legend>${i + 1}. ${esc(q.text)}</legend>
          ${q.options.map((o, j) => `<label class="dc-choice${fix && j === fix.correct ? ' is-correct' : ''}${fix && !good && j === answers[i] ? ' is-wrong' : ''}"><input type="radio" name="a${i}" value="${j}"${fix ? ' disabled' : ''}${fix && j === answers[i] ? ' checked' : ''}> ${esc(o)}</label>`).join('')}
          ${fix ? `<p class="dc-meta">${good ? `✓ ${t('good')}` : `✕ ${t('expected')} ${esc(q.options[fix.correct])}.`} ${esc(fix.explain)}</p>` : ''}</fieldset>`;
      }).join('')}</form>`;
  }
  function bodyHtml(lesson) {
    if (lesson.type === 'quiz') return quizHtml(lesson.quiz);
    if (lesson.type === 'text') return richText(lesson.content);
    const real = /^https?:\/\//i.test(lesson.url) && !/dropcours\.demo/i.test(lesson.url);
    return real ? `<p><a class="dc-btn primary" href="${esc(lesson.url)}" target="_blank" rel="noopener noreferrer">${t('open')} ${t(lesson.type)}</a></p>` : `<p class="dc-meta">${t('soon')}</p>`;
  }

  function render() {
    const { course, lessons, progress, index } = current();
    const lesson = lessons[index], done = progress.doneLessons.includes(lesson.id);
    const step = (target, label) => (target ? `<button type="button" class="dc-btn" data-go="${esc(target.id)}">${label}</button>` : '');
    const main = lesson.type === 'quiz'
      ? `<button type="button" class="dc-btn primary" data-quiz="${result ? 'retry' : 'submit'}">${t(result ? 'retry' : 'submit')}</button>`
      : done ? `<span class="dc-chip ok">${t('done')}</span>` : `<button type="button" class="dc-btn primary" data-finish>${t('finish')}</button>`;
    drawer.setAttribute('aria-label', course.title);
    drawer.innerHTML = `<div class="dc-drawer-head"><div><h2>${esc(lesson.title)}</h2><p>${esc(course.title)} · ${t('lesson')} ${index + 1} ${t('of')} ${lessons.length} · ${progress.progress} %</p></div>
        <button type="button" class="dc-icon-btn" data-close aria-label="${t('close')}">×</button></div>
      <div class="dc-drawer-body">
        ${progress.progress === 100 ? `<div class="dc-score pass">${t('completed')}</div>` : ''}
        ${bodyHtml(lesson)}
        ${error ? `<p class="dc-error" role="alert">${esc(error)}</p>` : ''}
        <div class="dc-actions">${step(lessons[index - 1], t('previous'))}${main}${step(lessons[index + 1], t('next'))}</div>
      </div>`;
  }

  function submitQuiz() {
    const { lessons, index } = current();
    const answers = lessons[index].quiz.questions.map((_, i) => {
      const checked = drawer.querySelector(`input[name="a${i}"]:checked`);
      return checked ? Number(checked.value) : -1;
    });
    const r = DC.call('submitQuiz', courseId, lessonId, answers);
    if (!r.ok) { // on garde les réponses déjà cochées
      const box = drawer.querySelector('.dc-error') || drawer.querySelector('.dc-actions').insertAdjacentElement('beforebegin', document.createElement('p'));
      box.className = 'dc-error'; box.setAttribute('role', 'alert'); box.textContent = r.error;
      return;
    }
    result = r;
    render();
    drawer.querySelector('.dc-drawer-body').scrollTop = 0;
  }

  document.addEventListener('click', event => {
    const enroll = event.target.closest('[data-enroll]');
    if (enroll) {
      const id = enroll.dataset.enroll, r = DC.call('enroll', id);
      if (r.ok) open(id); else window.alert(r.error);
      return;
    }
    const learn = event.target.closest('[data-learn]');
    if (learn) { open(learn.dataset.learn, learn.dataset.lesson); return; }
    if (event.target === overlay || event.target.closest('[data-close]')) { close(); return; }
    const button = drawer.contains(event.target) && event.target.closest('button');
    if (!button) return;
    if (button.dataset.go) open(courseId, button.dataset.go);
    else if ('finish' in button.dataset) {
      const r = DC.call('finishLesson', courseId, lessonId);
      error = r.ok ? '' : r.error;
      render();
    } else if (button.dataset.quiz === 'retry') { result = null; render(); }
    else if (button.dataset.quiz === 'submit') submitQuiz();
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !drawer.hidden) close(); });
})();
