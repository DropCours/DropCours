# Back-end DropCours (v0)

Node.js 22.13 ou plus récent, Express et SQLite (intégré à Node, rien à installer).

```
npm install
npm run seed   # crée la base et les comptes de démonstration
npm run dev    # http://localhost:3000
npm test       # vérifie les règles métier
```

## Comptes de démonstration

Page de connexion : http://localhost:3000/connexion. Mot de passe de tous les comptes : `dropcours-demo`

| Rôle | E-mail | Page |
|---|---|---|
| Super-admin | superadmin@dropcours.test | /super-admin |
| Admin | admin@dropcours.test | /admin |
| Enseignant | teacher@dropcours.test | /teacher |
| Étudiant | student@dropcours.test | /student |

Pour repartir de zéro : arrêter le serveur, supprimer `dropcours.db`, relancer `npm run seed`.

## E-mail du super-admin

Copier `.env.example` sous le nom `.env`, modifier `SUPER_ADMIN_EMAIL`, puis redémarrer le serveur. Le compte garde son mot de passe. `SUPER_ADMIN_PASSWORD` ne sert qu'au premier `npm run seed`.

## Règles métier

- **Super-admin** : ne crée aucun compte. Il change le rôle d'un utilisateur (c'est ainsi qu'on nomme un admin), le suspend ou le supprime. Il modifie ou supprime n'importe quel cours, et peut aussi le publier. Il est unique et son compte ne peut être ni modifié ni supprimé.
- **Admin** : crée et suspend les enseignants et les étudiants, publie les cours ou demande une correction avec un motif.
- **Enseignant** : ne voit que ses cours. Il les modifie en brouillon ou « à corriger », puis les soumet (une leçon minimum).
- **Étudiant** : s'inscrit aux cours publiés, lit les leçons et les marque terminées. L'inscription publique crée toujours un étudiant.
- Un cours en attente ou publié est verrouillé pour l'enseignant. S'il est retiré pour correction, les étudiants gardent leur progression.
- Un enseignant qui a encore des cours ne peut ni changer de rôle ni être supprimé : il faut d'abord supprimer ses cours ou les confier à un autre.
- L'enseignant ne peut pas supprimer un cours qui a des inscrits. Le super-admin le peut.

## Organisation

- `server/index.js` : pages et API. `server/routes/` : un fichier par rôle (`admin.js` est partagé, `superAdmin.js` est réservé au super-admin).
- `server/auth.js` : sessions et mots de passe. `server/db.js` : tables.
- `dashboards/` : les pages de connexion et des tableaux de bord.

## En production

Le site doit être en HTTPS. Avant le premier `npm run seed`, définir `NODE_ENV=production`, `SUPER_ADMIN_EMAIL` et `SUPER_ADMIN_PASSWORD` : seul le super-admin est alors créé.
