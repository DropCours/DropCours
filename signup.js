(() => {
  'use strict';
  const DC = window.DropCours;
  const form = document.querySelector('#signup-form');
  const name = document.querySelector('#signup-name');
  const email = document.querySelector('#signup-email');
  const password = document.querySelector('#signup-password');
  const confirm = document.querySelector('#signup-confirm');
  const error = document.querySelector('#signup-error');
  let appearance;
  let errorKey = '';
  const translations = {
    fr: {
      page_title: 'DropCours — Créer un compte étudiant', platform_name: 'Plateforme de formation',
      appearance_preferences: 'Préférences d’affichage', theme_toggle: 'Changer le thème',
      signup_heading: 'Créer mon compte',
      signup_description: 'Rejoignez DropCours et retrouvez vos formations et votre progression dans un espace étudiant.',
      back_home: '← Retour à l’accueil public', full_name: 'Nom complet',
      email_address: 'Adresse e-mail', password_min: 'Mot de passe (8 caractères minimum)',
      confirm_password: 'Confirmer le mot de passe', create_student_account: 'Créer mon compte étudiant',
      already_registered: 'Déjà inscrit·e ?', login: 'Se connecter',
      password_mismatch: 'Les deux mots de passe ne correspondent pas.',
      invalid_name: 'Le nom doit contenir entre 2 et 80 caractères.',
      invalid_email: 'Saisissez une adresse e-mail valide.',
      short_password: 'Le mot de passe doit contenir au moins 8 caractères.',
      email_used: 'Cette adresse e-mail est déjà utilisée.'
    },
    en: {
      page_title: 'DropCours — Create a student account', platform_name: 'Learning platform',
      appearance_preferences: 'Display preferences', theme_toggle: 'Toggle theme',
      signup_heading: 'Create my account',
      signup_description: 'Join DropCours and track your courses and progress in your student space.',
      back_home: '← Back to public home', full_name: 'Full name',
      email_address: 'Email address', password_min: 'Password (at least 8 characters)',
      confirm_password: 'Confirm password', create_student_account: 'Create student account',
      already_registered: 'Already registered?', login: 'Log in',
      password_mismatch: 'The passwords do not match.',
      invalid_name: 'Your name must contain between 2 and 80 characters.',
      invalid_email: 'Enter a valid email address.',
      short_password: 'Your password must contain at least 8 characters.',
      email_used: 'This email address is already in use.'
    }
  };

  function showError(key) {
    errorKey = key;
    error.textContent = appearance.t(errorKey);
    error.hidden = false;
  }
  function keyForRegistrationError(message) {
    if (message.includes('nom doit')) return 'invalid_name';
    if (message.includes('déjà utilisée')) return 'email_used';
    if (message.includes('adresse e-mail')) return 'invalid_email';
    if (message.includes('8 caractères')) return 'short_password';
    return '';
  }

  appearance = window.DropCoursAppearance.initialize(translations, () => {
    if (errorKey) error.textContent = appearance.t(errorKey);
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    errorKey = '';
    error.hidden = true;
    if (password.value !== confirm.value) {
      showError('password_mismatch');
      confirm.focus();
      return;
    }

    const result = DC.registerStudent(name.value, email.value, password.value);
    if (!result.ok) {
      const key = keyForRegistrationError(result.error);
      if (key) showError(key); else { error.textContent = result.error; error.hidden = false; }
      return;
    }
    location.href = DC.spaceUrl('student');
  });
})();
