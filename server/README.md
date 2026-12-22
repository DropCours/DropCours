# Serveur DropCours

Node.js 22.13 ou plus récent, Express et SQLite (intégré à Node, rien à installer).

```
npm install
npm run dev    # http://localhost:3000 (crée la base au premier démarrage)
npm test       # vérifie les règles métier
```

Les comptes de démonstration sont affichés sur la page de connexion et définis dans `server/demo.js`. Ils n'existent jamais en production.

Pour repartir de zéro : arrêter le serveur, supprimer `plateforme.db`, relancer `npm run dev`.

## Règles métier

- **Étudiant** : s'inscrit seul sur le site et aux cours publiés, lit les leçons, passe les quiz. Un quiz réussi valide sa leçon.
- **Formateur** : ne voit que ses cours et ses étudiants. Il modifie un cours en brouillon, à corriger ou refusé, puis le soumet.
- **Admin** : vérifie les cours soumis, puis les transmet au super-admin ou demande une correction. Ses droits se règlent un par un.
- **Super-admin** : approuve ou refuse les cours, modifie ou supprime n'importe quel cours, change le rôle d'un compte, le suspend ou le supprime. Il ne crée aucun compte. Le sien est protégé.
- Tout nouveau compte est étudiant. On devient formateur ou admin uniquement par un changement de rôle.
- Un cours soumis ou publié est verrouillé pour le formateur, et garde toujours au moins une leçon par module.
- Un formateur qui a encore des cours ne peut ni changer de rôle ni être supprimé.

## Organisation

- `server/index.js` : pages et API. `server/actions.js` : toutes les actions et leurs règles.
- `server/state.js` : ce que chaque rôle a le droit de recevoir. `server/rules.js` : droits et vérifications.
- `server/auth.js` : sessions et mots de passe. `server/db.js` : tables.
- `shared.js` (à la racine) : le lien entre les pages et le serveur. Une action = `POST /api/actions/<nom>`.

## En production

Le site doit être en HTTPS. Définir `NODE_ENV=production`, `SUPER_ADMIN_EMAIL` et `SUPER_ADMIN_PASSWORD` avant le premier démarrage : seul le super-admin est créé. `DB_FILE` permet de choisir l'emplacement de la base.
