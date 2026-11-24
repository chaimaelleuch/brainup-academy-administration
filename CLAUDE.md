# BrainUp Innovation Academy

Lire SPEC.md avant toute tâche : c'est la source de vérité.

## Stack imposée
Angular 18+ (standalone, Signals, Reactive Forms), TypeScript, Tailwind CSS,
lucide-angular, Supabase (PostgreSQL, Auth, RLS, RPC), ExcelJS, pdfmake.
Interdit : React, Vue, Next, Nuxt, Spring Boot, Laravel, Django.

## Règles métier non négociables
- Accueil public : uniquement les boutons Réserver et Emploi du temps, aucun lien admin.
- Admin sur /admin, protégé par Guards ET par RLS Supabase.
- Réservations : AUCUN statut. Max 20 places par séance/créneau, vérifié par RPC atomique.
- Appels : statut par défaut « Pas encore appelé », jamais de statut « Inscrit ».
- Inscriptions : aucun champ module, aucun statut d'abonnement.
- Jamais de conversion automatique réservation → inscription.
- Chaque tableau a un bouton « Exporter Excel » (composant tableau générique réutilisé).
- Reçus immuables ; corrections par écriture inverse traçable.
- Devise TND, dates JJ/MM/AAAA, fuseau Africa/Tunis, interface en français.
- Logo : ne jamais le modifier. Palette : #0E8A96, #1AA6A6, #F7841E.
- Ne jamais committer de clés. Utiliser environment.ts / .env ignorés par git.

## Méthode
Travailler par phases, compiler (`ng build`) et tester après chaque phase.
Les SQL vont dans supabase/migrations/.