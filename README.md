# BrainupApp

This project was generated with [Angular CLI](https://github.com/angular/angular-cli) version 18.2.21.

## Development server

Run `ng serve` for a dev server. Navigate to `http://localhost:4200/`. The application will automatically reload if you change any of the source files.

## Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

# BrainUp Innovation Academy

Application Angular 18 standalone pour la gestion de BrainUp Innovation Academy.

## Démarrage

```powershell
npm install
npm start
```

L’application locale est servie sur `http://localhost:4200/`; l’administration est accessible sur `/admin`.

## Configuration Supabase

1. Créez un projet Supabase et appliquez les migrations de `supabase/migrations/`.
2. Créez ou invitez le premier utilisateur dans Supabase Auth.
3. Activez son profil comme administrateur principal depuis l’éditeur SQL Supabase:

```sql
update public.profiles
set full_name = 'Administrateur principal',
	role_name = 'Administrateur principal',
	is_active = true
where id = (select id from auth.users where email = 'admin@exemple.tn');
```

4. Copiez `src/environments/environment.example.ts` vers `src/environments/environment.ts` et renseignez l’URL Supabase ainsi que la clé publishable. Ce fichier est ignoré par Git. Ne mettez jamais une clé `service_role` dans l’application Angular.
5. Avant d’ouvrir les réservations, choisissez `shared` ou `per_module` pour `schedule_slots.capacity_scope`, confirmez les dates d’échéance et les tarifs, et configurez les mentions de reçus.

Les nouveaux profils sont inactifs par défaut. Les guards Angular améliorent le parcours, tandis que les politiques RLS restent l’autorité de sécurité côté données.

## Vérification

```powershell
npm run build
npm test -- --watch=false
```

Le composant de tableau réutilisable exporte les lignes fournies au format `.xlsx`; ExcelJS est chargé uniquement à la demande.
