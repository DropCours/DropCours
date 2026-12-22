/* DropCours — lecture des données de l'étudiant et des quiz. Chargé après shared.js. */
(() => {
  'use strict';
  const DC = window.DropCours;
  if (!DC) return;

  const allLessons = c => (c.curriculum || []).flatMap(m => m.lessons);
  function gradeQuiz(quiz, answers) {
    const total = quiz.questions.length;
    const right = quiz.questions.filter((q, i) => answers[i] === q.correct).length;
    return { right, total, score: total ? Math.round((right / total) * 100) : 0 };
  }

  function studentDashboard(email) {
    const s = DC.load();
    const learner = s.learners.find(l => l.email === String(email || '').trim().toLowerCase());
    if (!learner) return null;
    const published = s.catalog.filter(c => c.status === 'approved');
    const courseIds = new Set();
    const enrollments = s.progress
      .filter(p => p.learnerId === learner.id)
      .map(progress => {
        const course = published.find(c => c.id === progress.courseId);
        if (!course) return null;
        courseIds.add(course.id);
        const lessons = allLessons(course);
        const lesson = lessons.find(l => l.id === progress.lastLessonId) || null;
        const module = lesson && course.curriculum.find(m => m.lessons.some(l => l.id === lesson.id));
        return {
          progress, course,
          lastLesson: lesson ? { title: lesson.title, moduleTitle: module ? module.title : '' } : null,
          attempts: s.attempts.filter(a => a.learnerId === learner.id && a.courseId === course.id)
            .map(attempt => {
              const quiz = lessons.find(l => l.id === attempt.lessonId);
              return { ...attempt, lessonTitle: quiz ? quiz.title : 'Évaluation' };
            })
        };
      })
      .filter(Boolean);
    return {
      learner,
      enrollments,
      availableCourses: published.filter(c => !courseIds.has(c.id))
    };
  }

  /** Compte des dates par jour, semaine ou mois. range : '7d', '30d', '3m' ou '1y'. */
  function timeline(dates, range, lang) {
    const locale = lang === 'en' ? 'en-GB' : 'fr-FR', now = new Date(), starts = [], labels = [];
    const [count, unit] = { '7d': [7, 'day'], '30d': [4, 'week'], '3m': [3, 'month'], '1y': [12, 'month'] }[range];
    for (let i = count - 1; i >= 0; i--) {
      const start = unit === 'month' ? new Date(now.getFullYear(), now.getMonth() - i, 1)
        : new Date(now.getFullYear(), now.getMonth(), now.getDate() - (unit === 'week' ? i * 7 + 6 : i));
      starts.push(start.getTime());
      labels.push(start.toLocaleDateString(locale, unit === 'day' ? { weekday: 'short' } : unit === 'week' ? { day: 'numeric', month: 'short' } : { month: 'short' }));
    }
    const data = starts.map((start, i) => dates.filter(ts => ts >= start && ts < (starts[i + 1] || Infinity)).length);
    return { labels, data };
  }
  const today = lang => {
    const text = new Date().toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return text[0].toUpperCase() + text.slice(1);
  };
  const shortDate = (ts, lang) => new Date(ts).toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  const initials = name => name.split(/[\s-]+/).slice(0, 2).map(part => part[0].toUpperCase()).join('');
  const average = list => (list.length ? Math.round(list.reduce((sum, n) => sum + n, 0) / list.length) : 0);

  DC.data = {
    timeline, today, shortDate, initials, average,
    gradeQuiz, allLessons, studentDashboard };
})();
