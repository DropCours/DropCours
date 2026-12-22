/* DropCours — données de démonstration complémentaires et actions de contenu.
   Chargé après shared.js. Ajoute : contenu des cours (modules, leçons, quiz), étudiants et progression,
   tentatives de quiz, annuaire, droits des administrateurs et journal d'activité. */
(() => {
  'use strict';
  const DC = window.DropCours;
  if (!DC || !DC.core) return;
  const { hooks, mutate, fail, audit, notify, uid, can, Workflow, ROLE_NAMES, EDITABLE, PERMISSIONS, DEFAULT_ADMIN_PERMS, ACCOUNTS, seedData } = DC.core;
  const SCHEMA = 3;
  const DAY = 864e5, HOUR = 36e5;

  /* ---------- Générateur pseudo-aléatoire reproductible ---------- */
  const hash = str => { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return h >>> 0; };
  const rngFrom = seed => { let a = hash(seed); return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
  const slug = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');

  /* ---------- Contenu des cours ---------- */
  const GENERIC_QUIZ = [
    { text: 'Que faut-il faire avant de démarrer un projet pratique ?', good: 'Définir l’objectif et le périmètre', bad: ['Commencer sans plan', 'Attendre la fin du cours', 'Copier un exemple sans le lire'], explain: 'Un objectif clair guide toutes les décisions qui suivent.' },
    { text: 'Quelle habitude aide le plus à progresser ?', good: 'Pratiquer régulièrement par petites sessions', bad: ['Tout réviser la veille', 'Ne jamais relire ses erreurs', 'Éviter les exercices'], explain: 'La régularité ancre durablement les notions.' },
    { text: 'Que faire quand un exercice bloque ?', good: 'Décomposer le problème en étapes plus simples', bad: ['Abandonner le module', 'Passer directement au projet final', 'Ignorer le message d’erreur'], explain: 'Décomposer rend chaque étape vérifiable.' },
    { text: 'Pourquoi présenter son travail à d’autres ?', good: 'Pour recevoir des retours et corriger ses points faibles', bad: ['Pour éviter de relire', 'Pour gagner du temps sur le projet', 'Ce n’est pas utile'], explain: 'Les retours extérieurs révèlent ce qu’on ne voit plus soi-même.' }
  ];
  const REACT_QUIZ = [
    { text: 'Quel hook gère un état local dans un composant fonctionnel ?', good: 'useState', bad: ['useFetch', 'useRoute', 'useClass'], explain: 'useState renvoie la valeur courante et sa fonction de mise à jour.' },
    { text: 'À quoi sert la prop « key » dans une liste ?', good: 'Identifier chaque élément de façon stable', bad: ['Appliquer un style', 'Chiffrer les données', 'Déclencher un appel réseau'], explain: 'React s’en sert pour savoir quels éléments ont changé.' },
    { text: 'Quelle approche limite les re-rendus inutiles ?', good: 'Mémoïser avec React.memo', bad: ['Dupliquer l’état', 'Désactiver le DOM virtuel', 'Utiliser des variables globales'], explain: 'La mémoïsation évite de recalculer un composant dont les props n’ont pas changé.' },
    { text: 'Où placer un appel API dans un composant ?', good: 'Dans useEffect', bad: ['Dans le corps du rendu', 'Dans le JSX', 'Dans le CSS'], explain: 'Les effets de bord se déclenchent après le rendu, dans useEffect.' }
  ];
  function buildQuestions(bank, rnd, prefix) {
    return bank.map((q, i) => {
      const options = [q.good, ...q.bad];
      for (let k = options.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [options[k], options[j]] = [options[j], options[k]]; }
      return { id: `${prefix}-q${i + 1}`, text: q.text, options, correct: options.indexOf(q.good), explain: q.explain };
    });
  }
  function seedCurriculum(c) {
    const rnd = rngFrom(`cur-${c.id}`);
    const n = Math.max(2, Math.min(4, c.modules || 3));
    const names = ['Introduction et prérequis', 'Concepts fondamentaux', 'Mise en pratique', 'Projet final et évaluation'];
    const bank = c.title === 'Architecture React' ? REACT_QUIZ : GENERIC_QUIZ;
    return Array.from({ length: n }, (_, i) => {
      const mid = `${c.id}-m${i + 1}`;
      const lessons = [
        { id: `${mid}-l1`, title: 'Présentation du module', type: 'video', url: `https://videos.dropcours.demo/${c.id}/module-${i + 1}`, minutes: 6 + Math.floor(rnd() * 10) },
        { id: `${mid}-l2`, title: 'Les notions clés', type: 'text', content: 'Résumé des notions abordées dans ce module, avec des exemples concrets et des points de vigilance à retenir avant de passer à la pratique.', minutes: 8 + Math.floor(rnd() * 8) },
        i % 2 === 0
          ? { id: `${mid}-l3`, title: 'Guide à télécharger', type: 'pdf', url: `https://docs.dropcours.demo/${c.id}/guide-${i + 1}.pdf`, minutes: 12 }
          : { id: `${mid}-l3`, title: 'Atelier guidé', type: 'video', url: `https://videos.dropcours.demo/${c.id}/atelier-${i + 1}`, minutes: 15 + Math.floor(rnd() * 10) }
      ];
      if (i === n - 1) lessons.push({ id: `${mid}-l4`, title: 'Quiz de fin de cours', type: 'quiz', minutes: 10, quiz: { passMark: 70, questions: buildQuestions(bank, rnd, `${mid}-l4`) } });
      return { id: mid, title: names[i], lessons: lessons.map(l => ({ url: '', fileName: '', size: 0, content: '', ...l })) };
    });
  }
  const allLessons = c => (c.curriculum || []).flatMap(m => m.lessons);
  const isProgrammingCourse = course => {
    const text = `${course.category || ''} ${course.title || ''}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return /\b(developpement web|programmation|html|css|javascript|typescript|python|php|java|react|node(?:\.js)?|fullstack|front.?end|back.?end)\b/.test(text);
  };

  /* ---------- Étudiants, progression, tentatives ---------- */
  const FIRST = ['Aïcha', 'Moussa', 'Fatou', 'Koffi', 'Awa', 'Yao', 'Mariam', 'Ibrahima', 'Sènami', 'Codjo', 'Nadège', 'Rodrigue', 'Chantal', 'Habib', 'Estelle', 'Brice', 'Salomé', 'Daouda', 'Géraldine', 'Théo', 'Inès', 'Armand', 'Prisca', 'Lucien', 'Rachida', 'Séraphin', 'Adjoa', 'Fabrice'];
  const LAST = ['Adjovi', 'Sow', 'Diallo', 'Kouassi', 'Traoré', 'Houngbo', 'Bamba', 'Hounkpatin', 'Camara', 'Dossou', 'Zinsou', 'Ouedraogo', 'Mensah', 'Koné', 'Agbodjan', 'Sanni', 'Fofana', 'Gbaguidi', 'Tchibozo', 'Akpovi'];
  const STATUS_OF = {
    done: 'Terminé', ok: 'En bonne voie', struggling: 'En difficulté', inactive: 'Inactif'
  };
  function gradeQuiz(quiz, answers) {
    const total = quiz.questions.length;
    const right = quiz.questions.filter((q, i) => answers[i] === q.correct).length;
    return { right, total, score: total ? Math.round((right / total) * 100) : 0 };
  }
  function enrollLearners(s, course, count, now) {
    const rnd = rngFrom(`learn-${course.id}`);
    const lessons = allLessons(course);
    const quizzes = lessons.filter(l => l.type === 'quiz');
    for (let i = 0; i < count; i++) {
      let name, email;
      do { name = `${pick(rnd, FIRST)} ${pick(rnd, LAST)}`; email = `${slug(name)}@etudiant.dropcours.demo`; } while (s.learners.some(l => l.email === email));
      const learner = { id: uid('l'), name, email, joinedAt: now - (10 + Math.floor(rnd() * 110)) * DAY };
      s.learners.push(learner);
      const roll = rnd();
      const progress = roll < 0.16 ? 100 : roll < 0.4 ? Math.floor(rnd() * 30) : Math.floor(30 + rnd() * 65);
      const stale = progress < 100 && rnd() < 0.22;
      const lastActive = now - (stale ? 15 + rnd() * 45 : progress === 100 ? 1 + rnd() * 25 : rnd() * 9) * DAY;
      s.progress.push({ learnerId: learner.id, courseId: course.id, progress, lessonsDone: Math.round((progress / 100) * lessons.length), enrolledAt: learner.joinedAt, lastActive, reminderAt: 0 });
      if (progress >= 70) {
        const skill = 0.3 + rnd() * 0.65;
        const tries = rnd() < 0.3 ? 2 : 1;
        quizzes.forEach(l => {
          for (let t = 0; t < tries; t++) {
            const answers = l.quiz.questions.map(q => (rnd() < skill ? q.correct : (q.correct + 1 + Math.floor(rnd() * (q.options.length - 1))) % q.options.length));
            s.attempts.push({ id: uid('t'), learnerId: learner.id, courseId: course.id, lessonId: l.id, answers, score: gradeQuiz(l.quiz, answers).score, ts: lastActive - (tries - t) * DAY });
          }
        });
      }
    }
  }

  function ensureDemoStudent(s, now) {
    const account = ACCOUNTS.find(a => a.role === 'student');
    if (!account) return false;
    let changed = false;
    let learner = s.learners.find(l => l.email === account.email);
    if (!learner) {
      learner = { id: 'demo-student', name: account.name, email: account.email, joinedAt: now - 20 * DAY };
      s.learners.push(learner);
      changed = true;
    }

    const samples = [
      ['Architecture React', 5],
      ['JavaScript moderne', 'all']
    ];
    samples.forEach(([title, lessonTarget]) => {
      const course = s.catalog.find(c => c.title === title && c.status === 'approved');
      if (!course || s.progress.some(p => p.learnerId === learner.id && p.courseId === course.id)) return;
      const lessons = allLessons(course);
      const lessonsDone = lessonTarget === 'all' ? lessons.length : Math.min(Number(lessonTarget), lessons.length);
      const progress = lessons.length ? Math.round((lessonsDone / lessons.length) * 100) : 0;
      const lastIndex = lessonsDone - 1;
      s.progress.push({
        learnerId: learner.id, courseId: course.id, progress,
        lessonsDone,
        enrolledAt: now - (progress === 100 ? 14 : 6) * DAY,
        lastActive: now - (progress === 100 ? 2 : 1) * DAY,
        lastLessonId: progress > 0 && lessons[lastIndex] ? lessons[lastIndex].id : '',
        reminderAt: 0
      });
      changed = true;
    });

    if (!s.attempts.some(a => a.learnerId === learner.id)) {
      const course = s.catalog.find(c => c.title === 'Architecture React' && c.status === 'approved');
      const quiz = course && allLessons(course).find(l => l.type === 'quiz');
      if (quiz && quiz.quiz && quiz.quiz.questions.length) {
        const answers = quiz.quiz.questions.map((q, i) => i === quiz.quiz.questions.length - 1
          ? (q.correct + 1) % q.options.length
          : q.correct);
        s.attempts.push({
          id: 'demo-student-attempt-1', learnerId: learner.id, courseId: course.id,
          lessonId: quiz.id, answers, score: gradeQuiz(quiz.quiz, answers).score, ts: now - DAY
        });
        changed = true;
      }
    }
    return changed;
  }

  /* ---------- Annuaire, droits, journal ---------- */
  function seedDirectory(s, now) {
    const list = ACCOUNTS.map(a => ({ email: a.email, name: a.name, role: a.role, title: a.title, lastLogin: now - 3 * HOUR, active: true }));
    list.push({ email: 'lea.fontaine@dropcours.demo', name: 'Léa Fontaine', role: 'admin', title: 'Administratrice', lastLogin: now - 2 * DAY, active: true });
    list.push({ email: 'omar.diallo@dropcours.demo', name: 'Omar Diallo', role: 'admin', title: 'Administrateur', lastLogin: now - 6 * DAY, active: true });
    const seen = new Set(list.map(u => u.email));
    s.catalog.forEach(c => { if (!seen.has(c.ownerEmail)) { seen.add(c.ownerEmail); list.push({ email: c.ownerEmail, name: c.ownerName, role: 'teacher', title: 'Formateur', lastLogin: now - (1 + (hash(c.ownerEmail) % 20)) * DAY, active: true }); } });
    return list;
  }
  const ACTION_LABELS = { create: 'Brouillon créé', submit: 'Cours soumis', resubmit: 'Cours soumis à nouveau', forward: 'Cours transmis au Super Admin', changes: 'Modifications demandées', approve: 'Cours publié', reject: 'Cours refusé', edit: 'Cours modifié' };
  function seedAudit(s, now) {
    const roleOf = { teacher: 'teacher', admin: 'admin', 'super-admin': 'super-admin' };
    const emailOf = { 'Thomas Girard': 'thomas.girard@dropcours.demo', 'Claire Lefèvre': 'claire.lefevre@dropcours.demo' };
    const out = [];
    s.catalog.filter(c => c.seed).forEach(c => c.history.forEach(h => out.push({
      id: uid('a'), ts: h.ts, by: h.by, email: emailOf[h.by] || c.ownerEmail, role: roleOf[h.role] || '', category: 'course',
      action: ACTION_LABELS[h.action] || h.action, target: c.title, detail: ['changes', 'reject'].includes(h.action) ? h.note : ''
    })));
    ACCOUNTS.forEach((a, i) => [1, 3, 5].forEach(d => out.push({ id: uid('a'), ts: now - (d * DAY + i * 2 * HOUR), by: a.name, email: a.email, role: a.role, category: 'auth', action: 'Connexion', target: ROLE_NAMES[a.role], detail: '' })));
    out.push({ id: uid('a'), ts: now - 4 * DAY, by: 'Visiteur', email: 'inconnu@example.com', role: '', category: 'auth', action: 'Échec de connexion', target: '', detail: 'Identifiants incorrects' });
    out.push({ id: uid('a'), ts: now - 6 * DAY, by: 'Claire Lefèvre', email: 'claire.lefevre@dropcours.demo', role: 'super-admin', category: 'access', action: 'Droits modifiés', target: 'Léa Fontaine', detail: 'Retiré : Consulter l’annuaire, Exporter en CSV, Consulter le journal d’activité' });
    return out.sort((a, b) => b.ts - a.ts);
  }

  /* ---------- Normalisation : complète l'état avec ces données ---------- */
  hooks.normalize.push(s => {
    let changed = false;
    const now = Date.now();
    if (s.schema !== SCHEMA) {
      const have = new Set(s.catalog.map(c => c.id));
      seedData().catalog.forEach(c => { if (!have.has(c.id)) { s.catalog.push(c); changed = true; } });
    }
    s.catalog.forEach(c => {
      if (!Array.isArray(c.curriculum)) { c.curriculum = c.seed ? seedCurriculum(c) : []; changed = true; }
    });
    if (!Array.isArray(s.learners)) {
      s.learners = []; s.progress = []; s.attempts = [];
      s.catalog.filter(c => c.status === 'approved').forEach(c => enrollLearners(s, c, 8 + (hash(c.id) % 7), now));
      changed = true;
    }
    if (!Array.isArray(s.progress)) { s.progress = []; changed = true; }
    if (!Array.isArray(s.attempts)) { s.attempts = []; changed = true; }
    if (!Array.isArray(s.directory)) { s.directory = seedDirectory(s, now); changed = true; }
    ACCOUNTS.forEach(a => { if (!s.directory.some(u => u.email === a.email)) { s.directory.push({ email: a.email, name: a.name, role: a.role, title: a.title, lastLogin: now, active: true }); changed = true; } });
    if (ensureDemoStudent(s, now)) changed = true;
    if (!s.access || typeof s.access !== 'object') {
      s.access = {
        'thomas.girard@dropcours.demo': { perms: [...DEFAULT_ADMIN_PERMS] },
        'lea.fontaine@dropcours.demo': { perms: ['courses.review', 'students.view', 'quizzes.view'] },
        'omar.diallo@dropcours.demo': { perms: [...DEFAULT_ADMIN_PERMS, 'logs.view'] }
      };
      changed = true;
    }
    if (!Array.isArray(s.auditLog)) { s.auditLog = seedAudit(s, now); changed = true; }
    if (s.schema !== SCHEMA) { s.schema = SCHEMA; changed = true; }
    return changed;
  });

  /* ---------- Actions : contenu des cours ---------- */
  const LESSON_TYPES = ['video', 'pdf', 'text', 'quiz'];
  const trim = v => String(v ?? '').trim();
  function cleanLesson(d) {
    const type = LESSON_TYPES.includes(d.type) ? d.type : 'text';
    const l = { title: trim(d.title).slice(0, 120), type, minutes: Math.max(0, Math.min(600, Number(d.minutes) || 0)), url: trim(d.url).slice(0, 500), fileName: trim(d.fileName).slice(0, 160), size: Math.max(0, Number(d.size) || 0), content: String(d.content ?? '').slice(0, 8000) };
    if (type === 'quiz') {
      const src = d.quiz || {};
      l.quiz = {
        passMark: Math.max(1, Math.min(100, Number(src.passMark) || 70)),
        questions: (src.questions || []).map(q => {
          const raw = q.options || [];
          let correct = -1; const options = [];
          raw.forEach((o, i) => { const t = trim(o).slice(0, 160); if (t) { if (i === Number(q.correct)) correct = options.length; options.push(t); } });
          return { id: q.id || uid('q'), text: trim(q.text).slice(0, 300), options, correct, explain: trim(q.explain).slice(0, 300) };
        })
      };
    }
    return l;
  }
  function validateLesson(l) {
    if (l.title.length < 3) return 'Donnez un titre d’au moins 3 caractères à la leçon.';
    if ((l.type === 'video' || l.type === 'pdf') && !l.url && !l.fileName) return `Indiquez un lien ou choisissez un fichier pour ${l.type === 'video' ? 'la vidéo' : 'le PDF'}.`;
    if (l.url && !/^https?:\/\/\S+$/i.test(l.url)) return 'Le lien doit commencer par http:// ou https://.';
    if (l.type === 'text' && l.content.trim().length < 10) return 'Rédigez le contenu de la leçon (10 caractères minimum).';
    if (l.type === 'quiz') {
      if (!l.quiz.questions.length) return 'Ajoutez au moins une question au quiz.';
      for (let i = 0; i < l.quiz.questions.length; i++) {
        const q = l.quiz.questions[i], n = i + 1;
        if (q.text.length < 3) return `Question ${n} : saisissez l’énoncé.`;
        if (q.options.length < 2) return `Question ${n} : proposez au moins deux réponses.`;
        if (q.correct < 0) return `Question ${n} : indiquez la bonne réponse parmi les réponses renseignées.`;
      }
    }
    return null;
  }
  function editable(s, actor, courseId) {
    const c = s.catalog.find(x => x.id === courseId);
    if (!c) return { err: 'Ce cours est introuvable.' };
    if (actor.space !== 'teacher' || c.ownerEmail !== actor.email) return { err: 'Seul le formateur du cours peut modifier son contenu.' };
    if (!EDITABLE.includes(c.status)) return { err: 'Le contenu est verrouillé : le cours est en validation ou publié.' };
    return { c };
  }
  const findModule = (c, id) => c.curriculum.find(m => m.id === id);
  const touch = c => { c.updatedAt = Date.now(); };
  const move = (arr, from, to) => { const [x] = arr.splice(from, 1); arr.splice(Math.max(0, Math.min(arr.length, to)), 0, x); };

  Object.assign(Workflow, {
    addModule(actor, courseId, title) {
      return mutate(s => {
        const { c, err } = editable(s, actor, courseId); if (err) return fail(err);
        const t = trim(title);
        if (t.length < 3) return fail('Donnez un titre d’au moins 3 caractères au module.');
        if (c.curriculum.length >= 50) return fail('Un cours ne peut pas dépasser 50 modules.');
        const m = { id: uid('m'), title: t.slice(0, 120), lessons: [] };
        c.curriculum.push(m); touch(c);
        audit(s, actor, 'course', 'Module ajouté', c.title, m.title);
        return { ok: true, id: m.id };
      });
    },
    renameModule(actor, courseId, moduleId, title) {
      return mutate(s => {
        const { c, err } = editable(s, actor, courseId); if (err) return fail(err);
        const m = findModule(c, moduleId); if (!m) return fail('Ce module est introuvable.');
        const t = trim(title);
        if (t.length < 3) return fail('Le titre du module doit contenir au moins 3 caractères.');
        m.title = t.slice(0, 120); touch(c);
        return { ok: true };
      });
    },
    removeModule(actor, courseId, moduleId) {
      return mutate(s => {
        const { c, err } = editable(s, actor, courseId); if (err) return fail(err);
        const m = findModule(c, moduleId); if (!m) return fail('Ce module est introuvable.');
        c.curriculum = c.curriculum.filter(x => x.id !== moduleId); touch(c);
        audit(s, actor, 'course', 'Module supprimé', c.title, m.title);
        return { ok: true };
      });
    },
    moveModule(actor, courseId, moduleId, toIndex) {
      return mutate(s => {
        const { c, err } = editable(s, actor, courseId); if (err) return fail(err);
        const from = c.curriculum.findIndex(m => m.id === moduleId); if (from < 0) return fail('Ce module est introuvable.');
        move(c.curriculum, from, toIndex); touch(c);
        return { ok: true };
      });
    },
    saveLesson(actor, courseId, moduleId, lessonId, data) {
      return mutate(s => {
        const { c, err } = editable(s, actor, courseId); if (err) return fail(err);
        const m = findModule(c, moduleId); if (!m) return fail('Ce module est introuvable.');
        const l = cleanLesson(data), e = validateLesson(l);
        if (e) return fail(e);
        if (lessonId) {
          const i = m.lessons.findIndex(x => x.id === lessonId); if (i < 0) return fail('Cette leçon est introuvable.');
          m.lessons[i] = { ...l, id: lessonId };
        } else {
          if (m.lessons.length >= 100) return fail('Un module ne peut pas dépasser 100 leçons.');
          m.lessons.push({ ...l, id: uid('l') });
          audit(s, actor, 'course', 'Leçon ajoutée', c.title, `${m.title} › ${l.title}`);
        }
        if (l.type === 'quiz') audit(s, actor, 'course', 'Quiz enregistré', c.title, `${l.title} · ${l.quiz.questions.length} question${l.quiz.questions.length > 1 ? 's' : ''}`);
        touch(c);
        return { ok: true };
      });
    },
    removeLesson(actor, courseId, moduleId, lessonId) {
      return mutate(s => {
        const { c, err } = editable(s, actor, courseId); if (err) return fail(err);
        const m = findModule(c, moduleId); if (!m) return fail('Ce module est introuvable.');
        const l = m.lessons.find(x => x.id === lessonId); if (!l) return fail('Cette leçon est introuvable.');
        m.lessons = m.lessons.filter(x => x.id !== lessonId); touch(c);
        audit(s, actor, 'course', 'Leçon supprimée', c.title, `${m.title} › ${l.title}`);
        return { ok: true };
      });
    },
    moveLesson(actor, courseId, lessonId, toModuleId, toIndex) {
      return mutate(s => {
        const { c, err } = editable(s, actor, courseId); if (err) return fail(err);
        const from = c.curriculum.find(m => m.lessons.some(l => l.id === lessonId));
        const to = findModule(c, toModuleId);
        if (!from || !to) return fail('Leçon ou module introuvable.');
        const i = from.lessons.findIndex(l => l.id === lessonId);
        const [l] = from.lessons.splice(i, 1);
        const idx = from === to && i < toIndex ? toIndex - 1 : toIndex; // l'index cible est exprimé avant retrait
        to.lessons.splice(Math.max(0, Math.min(to.lessons.length, idx)), 0, l);
        touch(c);
        return { ok: true };
      });
    },

    /* ---------- Étudiants ---------- */
    enroll(actor) {
      return mutate(s => {
        const pool = s.catalog.filter(c => c.status === 'approved' && (actor.space !== 'teacher' || c.ownerEmail === actor.email));
        if (!pool.length) return fail('Aucun cours publié n’est disponible pour une inscription.');
        const course = pool[Math.floor(Math.random() * pool.length)];
        const before = s.learners.length;
        enrollLearners(s, course, 1, Date.now());
        const learner = s.learners[before], p = s.progress[s.progress.length - 1];
        Object.assign(p, { progress: 0, lessonsDone: 0, lastActive: Date.now(), enrolledAt: Date.now() });
        learner.joinedAt = Date.now();
        s.attempts = s.attempts.filter(a => a.learnerId !== learner.id);
        s.students += 1; s.users += 1; s.enrollments += 1;
        notify(s, { toEmail: course.ownerEmail, text: `${learner.name} s’est inscrit(e) à « ${course.title} ».`, courseId: course.id });
        audit(s, actor, 'student', 'Inscription (simulation)', learner.name, course.title);
        return { ok: true, message: `${learner.name} inscrit(e) à « ${course.title} » (simulation).` };
      });
    },
    remind(actor, learnerId, courseId) {
      return mutate(s => {
        if (!can(s, actor, 'students.view')) return fail('Vous n’avez pas accès au suivi des étudiants.');
        const p = s.progress.find(x => x.learnerId === learnerId && x.courseId === courseId);
        const l = s.learners.find(x => x.id === learnerId), c = s.catalog.find(x => x.id === courseId);
        if (!p || !l || !c) return fail('Inscription introuvable.');
        if (actor.space === 'teacher' && c.ownerEmail !== actor.email) return fail('Cet étudiant n’est pas inscrit à l’un de vos cours.');
        if (Date.now() - p.reminderAt < DAY) return fail('Un rappel a déjà été envoyé dans les dernières 24 heures.');
        p.reminderAt = Date.now();
        audit(s, actor, 'student', 'Rappel envoyé', l.name, c.title);
        return { ok: true, message: `Rappel envoyé à ${l.name} (simulation).` };
      });
    },

    /* ---------- Droits des administrateurs ---------- */
    setPermissions(actor, email, perms) {
      return mutate(s => {
        if (actor.role !== 'super-admin' || actor.space !== 'super-admin') return fail('Seul un Super Admin peut modifier les droits.');
        const target = s.directory.find(u => u.email === email && u.role === 'admin');
        if (!target) return fail('Cet administrateur est introuvable.');
        const valid = PERMISSIONS.map(p => p.id);
        const next = [...new Set(perms)].filter(p => valid.includes(p));
        const prev = (s.access[email] && s.access[email].perms) || DEFAULT_ADMIN_PERMS;
        const label = id => PERMISSIONS.find(p => p.id === id).label;
        const added = next.filter(p => !prev.includes(p)), removed = prev.filter(p => !next.includes(p));
        if (!added.length && !removed.length) return { ok: true, unchanged: true };
        s.access[email] = { perms: next };
        audit(s, actor, 'access', 'Droits modifiés', target.name, [added.length ? `Accordé : ${added.map(label).join(', ')}` : '', removed.length ? `Retiré : ${removed.map(label).join(', ')}` : ''].filter(Boolean).join(' · '));
        notify(s, { toEmail: email, text: `Vos droits d’administration ont été modifiés par ${actor.name}.${removed.length ? ` Retiré : ${removed.map(label).join(', ')}.` : ''}${added.length ? ` Accordé : ${added.map(label).join(', ')}.` : ''}` });
        return { ok: true };
      });
    },
    resetPermissions(actor, email) { return Workflow.setPermissions(actor, email, DEFAULT_ADMIN_PERMS); }
  });

  function studentDashboard(email) {
    const s = DC.load();
    const learner = s.learners.find(l => l.email === String(email || '').trim().toLowerCase());
    if (!learner) return null;
    const published = s.catalog.filter(c => c.status === 'approved' && isProgrammingCourse(c));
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

  function updateStudentName(email, value) {
    const name = String(value || '').trim().replace(/\s+/g, ' ');
    if (name.length < 2 || name.length > 80) return fail('Le nom doit contenir entre 2 et 80 caractères.');
    return mutate(s => {
      const learner = s.learners.find(l => l.email === String(email || '').trim().toLowerCase());
      if (!learner) return fail('Profil étudiant introuvable.');
      const previousName = learner.name;
      learner.name = name;
      const directoryEntry = s.directory.find(u => u.email === learner.email);
      if (directoryEntry) directoryEntry.name = name;
      const account = (s.registeredStudents || []).find(a => a.email === learner.email);
      if (account) account.name = name;
      audit(s, { name: previousName, email: learner.email, role: 'student' }, 'profile', 'Profil modifié', name);
      return { ok: true, name };
    });
  }

  DC.data = { gradeQuiz, allLessons, STATUS_OF, isProgrammingCourse, studentDashboard, updateStudentName };
})();
