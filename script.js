(() => {
  const DC = window.DropCours;
  const $ = selector => document.querySelector(selector);
  const form = $('#login-form');
  const email = $('#email');
  const password = $('#password');
  const error = $('#login-error');
  let appearance;
  let loginErrorKey = '';
  let showPassword = false;

  const translations = {
    fr: {
      page_title: 'DropCours — Connexion', platform_name: 'Plateforme de formation',
      appearance_preferences: 'Préférences d’affichage', theme_toggle: 'Changer le thème',
      login_heading: 'Connexion',
      login_description: 'Connectez-vous pour accéder à votre espace Étudiant, Formateur ou Administration.',
      back_home: 'Retour à l’accueil public', email_address: 'Adresse e-mail',
      password: 'Mot de passe', show_password: 'Afficher', hide_password: 'Masquer',
      submit_login: 'Se connecter', no_account: 'Pas encore de compte ?',
      create_student_account: 'Créer un compte étudiant', demo_accounts: 'Comptes de démonstration',
      demo_instruction: 'Cliquez sur un compte pour remplir le formulaire.',
      portal_disclaimer: 'Les comptes, les droits et les données sont simulés dans ce navigateur. En frontend seul, cette protection ne remplace pas une authentification serveur.',
      role_student: 'Étudiant', role_teacher: 'Formateur', role_admin: 'Administrateur',
      role_super_admin: 'Super administrateur', password_label: 'mot de passe :',
      resume_message: 'Vous êtes connecté en tant que', continue: 'Continuer', logout: 'Se déconnecter',
      missing_credentials: 'Saisissez votre adresse e-mail et votre mot de passe.',
      invalid_credentials: 'Adresse e-mail ou mot de passe incorrect. Vérifiez vos informations ou utilisez un compte de démonstration.'
    },
    en: {
      page_title: 'DropCours — Log in', platform_name: 'Learning platform',
      appearance_preferences: 'Display preferences', theme_toggle: 'Toggle theme',
      login_heading: 'Log in',
      login_description: 'Log in to access your student, teacher, or administration space.',
      back_home: 'Back to public home', email_address: 'Email address',
      password: 'Password', show_password: 'Show', hide_password: 'Hide',
      submit_login: 'Log in', no_account: 'Don’t have an account yet?',
      create_student_account: 'Create a student account', demo_accounts: 'Demo accounts',
      demo_instruction: 'Select an account to fill in the form.',
      portal_disclaimer: 'Accounts, permissions, and data are simulated in this browser. A frontend-only prototype does not replace server-side authentication.',
      role_student: 'Student', role_teacher: 'Teacher', role_admin: 'Administrator',
      role_super_admin: 'Super administrator', password_label: 'password:',
      resume_message: 'You are logged in as', continue: 'Continue', logout: 'Log out',
      missing_credentials: 'Enter your email address and password.',
      invalid_credentials: 'Incorrect email address or password. Check your details or use a demo account.'
    }
  };

  function roleName(role, t) {
    const key = role === 'super-admin' ? 'role_super_admin' : `role_${role}`;
    return t(key);
  }

  function renderResume(t) {
    const existing = DC.getSession();
    const box = $('#resume');
    box.hidden = !existing;
    if (!existing) return;
    box.innerHTML = `<p>${t('resume_message')} <b></b> (${roleName(existing.role, t)}).</p>
      <div><button type="button" class="submit" id="continue">${t('continue')}</button><button type="button" class="ghost" id="signout">${t('logout')}</button></div>`;
    box.querySelector('b').textContent = existing.name;
    $('#continue').addEventListener('click', () => goTo(existing));
    $('#signout').addEventListener('click', () => { DC.logout(); location.reload(); });
  }

  function renderDemoAccounts(t) {
    $('#demo-list').innerHTML = DC.accounts.map((account, index) =>
      `<button type="button" class="demo-account" data-i="${index}"><b></b><small></small></button>`).join('');
    document.querySelectorAll('.demo-account').forEach(button => {
      const account = DC.accounts[button.dataset.i];
      button.querySelector('b').textContent = roleName(account.role, t);
      button.querySelector('small').textContent = `${account.name} · ${account.email} · ${t('password_label')} ${account.password}`;
      button.addEventListener('click', () => {
        email.value = account.email;
        password.value = account.password;
        loginErrorKey = '';
        error.hidden = true;
        password.focus();
      });
    });
  }

  function renderError() {
    error.textContent = loginErrorKey ? appearance.t(loginErrorKey) : '';
    error.hidden = !loginErrorKey;
  }

  const goTo = session => { location.href = DC.spaceUrl(session.role); };
  appearance = window.DropCoursAppearance.initialize(translations, (_language, t) => {
    renderResume(t);
    renderDemoAccounts(t);
    renderError();
    $('#toggle-pw').textContent = t(showPassword ? 'hide_password' : 'show_password');
  });

  $('#toggle-pw').addEventListener('click', event => {
    showPassword = !showPassword;
    password.type = showPassword ? 'text' : 'password';
    event.currentTarget.textContent = appearance.t(showPassword ? 'hide_password' : 'show_password');
    event.currentTarget.setAttribute('aria-pressed', String(showPassword));
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!email.value.trim() || !password.value) {
      loginErrorKey = 'missing_credentials';
      renderError();
      (email.value.trim() ? password : email).focus();
      return;
    }
    const session = DC.login(email.value, password.value);
    if (!session) {
      loginErrorKey = 'invalid_credentials';
      renderError();
      password.select();
      return;
    }
    goTo(session);
  });
})();
