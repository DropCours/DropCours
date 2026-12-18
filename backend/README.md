# dropCours v0

Back-end Node.js / Express / MySQL d'une plateforme de cours en ligne.

## Installation

1. `npm install`
2. Copier `.exemple.env` vers `.env` et renseigner les valeurs
3. Importer `src/config/database.sql` dans MySQL
4. `node creer_super_admin/super_admin.js <nom> <prenom> <email> <mot_de_passe>`
5. `npm start`
6. Ouvrir `http://localhost:3000` (le serveur sert le front-end du dossier `DropCours/` et les dashboards de `src/public/`)

## Front-end

- Landing page : `DropCours/index.html` (connexion, inscription, catalogue public)
- Dashboards : `src/public/dashbord_super_admin.html`, `dashbord_admin.html`, `dashbord_teacher.html`, `dashbord_student.html`
- Scripts : `src/public/js/` (`api.js` partagé, `dashboard.js` noyau, un fichier par rôle)
- Styles : `src/public/css/app.css` (réutilise les variables de `DropCours/styles.css`)

## Routes

Toutes les routes protégées utilisent l'en-tête `Authorization: Bearer <token>`.

### Public `/api/public`
- GET `/catalogue?recherche=&categorie_id=&niveau=`
- GET `/categories`

### Auth `/api/auth`
- POST `/inscription` (étudiant)
- POST `/connexion`
- GET `/profil`
- PUT `/profil`
- PUT `/mot-de-passe`

### Super-admin `/api/super-admin`
- GET `/stats`
- POST, GET `/utilisateurs` (admin, teacher, student)
- GET, PUT, DELETE `/utilisateurs/:id`
- PATCH `/utilisateurs/:id/actif`
- PATCH `/utilisateurs/:id/mot-de-passe`
- GET `/cours`
- DELETE `/cours/:id`

### Admin `/api/admin`
- GET `/stats`
- POST, GET `/utilisateurs` (teacher, student)
- GET, PUT, DELETE `/utilisateurs/:id`
- PATCH `/utilisateurs/:id/actif`
- PATCH `/utilisateurs/:id/mot-de-passe`
- POST, GET `/categories`
- PUT, DELETE `/categories/:id`
- GET `/cours?statut=en_attente`
- PATCH `/cours/:id/valider`
- PATCH `/cours/:id/refuser`
- PATCH `/cours/:id/depublier`
- DELETE `/cours/:id`

### Professeur `/api/teacher`
- GET `/stats`
- POST, GET `/cours`
- GET, PUT, DELETE `/cours/:id`
- PATCH `/cours/:id/soumettre`
- GET `/cours/:id/etudiants`
- POST `/cours/:id/lecons`
- PUT, DELETE `/cours/:id/lecons/:leconId`

### Étudiant `/api/student`
- GET `/stats`
- GET `/categories`
- GET `/catalogue?recherche=&categorie_id=&niveau=`
- GET `/catalogue/:id`
- POST `/catalogue/:id/inscription`
- GET `/mes-cours`
- DELETE `/mes-cours/:id`
- GET `/mes-cours/:id/lecons/:leconId`
- POST, DELETE `/mes-cours/:id/lecons/:leconId/terminer`
