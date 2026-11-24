1. PRÉSENTATION DU PROJET
Développe une application web complète, moderne, futuriste, premium et responsive pour BrainUp Innovation Academy, une académie d'innovation et de technologies destinée aux enfants et adolescents, située à Sfax, en Tunisie.

L'application doit permettre de gérer les réservations, les appels, les entretiens, les inscriptions, les paiements, la comptabilité, les utilisateurs et les statistiques.

Le site doit être professionnel, élégant, intuitif et extrêmement facile à comprendre, même pour une personne qui n'a aucune connaissance technique.

Je vais fournir le logo officiel BrainUp Innovation Academy.

Consignes obligatoires concernant le logo :
- Utiliser exactement le logo fourni.
- Ne jamais modifier ses formes, ses lettres, ses couleurs, sa typographie ou ses proportions.
- Extraire la palette graphique du logo pour harmoniser toute l'interface.
- Utiliser principalement le bleu, le bleu-vert et l'orange du logo.
- Ne pas inventer un nouveau logo ou une nouvelle mascotte.
Slogan : Petites mains, grands talents de demain.

Langue : français.

Devise : dinar tunisien (TND / DT).

Format des dates : JJ/MM/AAAA.

Fuseau horaire : Africa/Tunis.
2. DESIGN ET EXPÉRIENCE UTILISATEUR
Créer une interface futuriste inspirée des meilleures plateformes SaaS modernes, avec une identité visuelle propre à BrainUp.
Direction artistique
- Design premium, technologique et minimaliste.
- Fond principalement blanc ou très légèrement bleuté.
- Bleu et bleu-vert pour les éléments principaux.
- Orange pour les accents, les indicateurs importants et certains boutons.
- Cartes modernes avec coins arrondis.
- Ombres légères et élégantes.
- Typographie moderne, lisible et professionnelle.
- Icônes cohérentes, fines et modernes.
- Animations fluides et discrètes.
- Effets de survol élégants.
- Transitions douces entre les pages.
- Tableaux professionnels et faciles à lire.
- Graphiques interactifs.
- Formulaires bien espacés et organisés.
- Calendriers modernes et intuitifs.
- Messages de confirmation, erreurs et alertes visuellement soignés.
Éviter les interfaces enfantines, trop colorées, chargées ou compliquées.

Le site représente une académie sérieuse spécialisée dans les technologies du futur.
Responsive
Le site doit fonctionner parfaitement sur ordinateur, tablette et téléphone.

Sur ordinateur, l'administration doit avoir une sidebar élégante, un header et une zone principale.

Sur mobile, les tableaux doivent rester utilisables et la navigation doit être adaptée.
Export Excel obligatoire
Tous les tableaux de l'application doivent posséder un bouton « Exporter Excel ».

Cette fonctionnalité doit être présente dans toutes les sections administratives contenant des tableaux, sans exception.
- Exporter au format .xlsx.
- Utiliser des en-têtes de colonnes clairs.
- Conserver les données exactes.
- Respecter les formats des dates et des montants.
- Permettre l'exportation des résultats filtrés.
- Permettre l'exportation de toutes les données autorisées.
- Générer un fichier avec un nom explicite et la date d'exportation.
- Respecter les permissions des utilisateurs.
- Ne pas limiter l'exportation aux lignes visibles de la page lorsque plusieurs pages de résultats existent.
Utiliser une bibliothèque Angular compatible comme SheetJS ou ExcelJS.
3. ARCHITECTURE DES ACCÈS
L'application possède deux types d'accès, mais la page d'accueil publique ne doit pas afficher de choix entre parents et administration.
Accès public
URL : /

La page d'accueil est exclusivement destinée aux parents.

Afficher :
- Logo BrainUp.
- Nom BrainUp Innovation Academy.
- Slogan.
- Une courte présentation élégante.
- Deux grands boutons : Réserver et Emploi du temps.
Aucun bouton « Administration », « Espace admin » ou « Connexion administrateur » ne doit apparaître sur la page publique.
Accès administrateur
URL : /admin

Lorsque l'administrateur écrit /admin dans l'URL, il accède à une page de connexion privée.

Après authentification, il accède au tableau de bord administratif.

Les routes administratives doivent être protégées par des mécanismes d'authentification et d'autorisation. Il ne suffit pas de cacher le lien /admin pour sécuriser l'application.

L'administrateur principal possède tous les droits et peut créer d'autres utilisateurs avec des permissions personnalisées.
4. ESPACE PUBLIC — RÉSERVATION
Créer un parcours de réservation simple, progressif et agréable.
Étape 1 — Tranche d'âge
Afficher deux grandes cartes sélectionnables :
- Enfant.
- Adolescent.
La tranche d'âge sélectionnée doit être visuellement mise en évidence.
Étape 2 — Choix du module
Afficher les modules disponibles :
- Intelligence artificielle.
- Création film cartoon.
- Développement web et mobile.
- Réalité virtuelle.
- Anglais.
- Développement personnel.
- Design & création audiovisuelle.
- Python.
- Robotique.
- Création de jeux vidéo.
Présenter les modules sous forme de cartes modernes avec des icônes adaptées.

Le parent sélectionne un module.
Étape 3 — Calendrier
Afficher un calendrier mensuel interactif.

Les dates correspondant au jour du module sélectionné sont disponibles, à condition qu'elles ne soient pas complètes, bloquées ou passées.

Les autres dates sont désactivées.

Utiliser :
- Bleu-vert pour les dates disponibles.
- Gris pour les dates indisponibles.
- Orange pour la date sélectionnée.
Afficher le nombre de places restantes si possible.

Correspondance des modules :
- Mercredi : Intelligence artificielle et Création film cartoon.
- Jeudi : Développement web et mobile et Réalité virtuelle.
- Vendredi : Anglais et Développement personnel.
- Samedi : Design & création audiovisuelle et Python.
- Dimanche : Robotique et Création de jeux vidéo.
Chaque module est sélectionnable individuellement.
Étape 4 — Horaire
Pour mercredi, jeudi et vendredi :

Enfant : 17h00 – 18h30.

Adolescent : 18h30 – 20h00.

Pour samedi et dimanche :

Enfant :
- 10h00 – 11h30.
- 14h00 – 15h30.
Adolescent :
- 11h30 – 13h00.
- 15h30 – 17h00.
Le parent choisit un horaire uniquement lorsqu'il existe plusieurs créneaux.
Étape 5 — Formulaire de réservation
Champs :
- Nom et prénom de l'enfant (obligatoire).
- Nom et prénom du parent (obligatoire).
- Numéro de téléphone (obligatoire).
- Remarques (facultatif).
Afficher un récapitulatif avant confirmation :
- Tranche d'âge.
- Module.
- Date.
- Horaire.
- Informations du parent et de l'enfant.
Gestion des places
Capacité maximale : 20 élèves par séance et par créneau.

Lorsque 20 réservations sont enregistrées pour une séance, afficher :

« Complet — aucune place disponible pour ce créneau. »

Empêcher les doubles réservations identiques.

Les vérifications de capacité doivent être effectuées de manière atomique au niveau du stockage des données afin d'éviter les sur-réservations simultanées.

Après confirmation, afficher un message de réussite et un numéro unique de réservation.

Ne pas ajouter de statut aux réservations.

Ne pas ajouter les statuts « En attente », « Confirmée », « Annulée », « Présente », « Absente » ou tout autre statut de réservation.

Une réservation validée est directement enregistrée.

Ne pas créer automatiquement une inscription à partir d'une réservation.
5. ESPACE PUBLIC — EMPLOI DU TEMPS
Créer une page élégante avec deux onglets :
- Enfants.
- Adolescents.
Afficher un emploi du temps hebdomadaire clair et visuel.

| Jour | Modules | Enfants | Adolescents |

|---|---|---|---|

| Mercredi | Intelligence artificielle / Création film cartoon | 17h–18h30 | 18h30–20h |

| Jeudi | Développement web et mobile / Réalité virtuelle | 17h–18h30 | 18h30–20h |

| Vendredi | Anglais / Développement personnel | 17h–18h30 | 18h30–20h |

| Samedi | Design & création audiovisuelle / Python | 10h–11h30 et 14h–15h30 | 11h30–13h et 15h30–17h |

| Dimanche | Robotique / Création de jeux vidéo | 10h–11h30 et 14h–15h30 | 11h30–13h et 15h30–17h |

Prévoir une interface responsive et des cartes différenciées par jour.
6. ESPACE ADMINISTRATEUR — STRUCTURE
Créer un dashboard administratif avec une sidebar contenant :

1. Tableau de bord.

2. Réservations.

3. Appels.

4. Entretiens.

5. Inscriptions.

6. Paiements restants.

7. Comptabilité.

8. Factures et reçus.

9. Emploi du temps.

10. Utilisateurs.

11. Paramètres.

Ajouter un header avec :
- Nom de l'utilisateur connecté.
- Rôle.
- Notifications.
- Menu du profil.
- Déconnexion.
7. TABLEAU DE BORD ADMINISTRATEUR
Afficher des cartes statistiques modernes :
- Nombre total d'élèves inscrits.
- Nombre d'inscriptions dont la période de formation est en cours, calculé automatiquement à partir des dates.
- Réservations du jour.
- Entretiens à venir.
- Recettes encaissées.
- Dépenses payées.
- Solde de trésorerie.
- Total des montants restants à payer.
- Nombre de parents ayant des paiements en attente.
Ajouter des graphiques :
- Évolution des recettes et dépenses par mois.
- Répartition des dépenses par catégorie.
- Nombre d'inscriptions par mois.
- Réservations par module.
- Répartition enfants/adolescents.
Ajouter une section d'alertes :
- Paiements en retard.
- Formules proches de leur date de fin.
- Entretiens du jour.
- Séances complètes.
Tous les indicateurs doivent provenir des données réelles enregistrées.

Les graphiques doivent être interactifs avec filtres par période.

Les tableaux associés aux statistiques doivent être exportables en Excel.
8. GESTION DES RÉSERVATIONS
Créer un tableau professionnel avec :
- Numéro de réservation.
- Nom de l'enfant.
- Nom du parent.
- Téléphone.
- Tranche d'âge.
- Module.
- Date.
- Horaire.
- Remarques.
- Date de création.
Aucune colonne « Statut ». Aucun système de statuts pour les réservations.
Filtres
- Enfant / Adolescent.
- Module.
- Date.
- Horaire.
Fonctionnalités
- Recherche.
- Consultation.
- Modification.
- Suppression avec confirmation et conservation d'une trace administrative.
- Export Excel.
- Affichage du nombre de places occupées.
- Affichage du nombre de places restantes.
Lorsqu'une réservation est supprimée, la place correspondante doit être libérée.

Ne pas ajouter de fonctionnalité de conversion réservation vers inscription.
9. GESTION DES APPELS
Créer une section CRM pour suivre les parents intéressés par BrainUp.
Champs
- Nom du parent.
- Numéro de téléphone.
- Nom de l'enfant.
- Âge de l'enfant.
- Centre d'intérêt.
- Source : Facebook, Instagram, téléphone, recommandation, autre.
- Statut.
- Remarques.
- Date d'ajout.
Statuts
- Pas encore appelé.
- Ne répond pas.
- À rappeler.
- Intéressé.
- Non intéressé.
- Rendez-vous fixé.
Règle obligatoire : lors de l'ajout d'un nouvel appel, le statut « Pas encore appelé » doit être sélectionné automatiquement par défaut.

L'administrateur n'a pas besoin de sélectionner manuellement ce statut.

Il pourra ensuite le modifier.

Ne pas ajouter le statut « Inscrit ».
Automatisation des rendez-vous
Lorsque l'administrateur choisit « Rendez-vous fixé » :

1. Ouvrir un calendrier.

2. Sélectionner la date.

3. Choisir l'heure.

4. Confirmer.

5. Créer automatiquement une fiche dans la section Entretiens.

Transférer les données du parent et de l'enfant vers l'entretien, sauf la source.

Éviter les doublons si le statut est modifié plusieurs fois.

Permettre d'ajouter des colonnes personnalisées et des statuts supplémentaires depuis les paramètres.
Tableau des appels
Prévoir :
- Recherche.
- Filtres par statut.
- Filtres par source.
- Tri par date.
- Modification.
- Suppression.
- Export Excel .xlsx.
10. GESTION DES ENTRETIENS
Créer une page contenant les rendez-vous programmés.
Colonnes
- Nom du parent.
- Téléphone.
- Nom de l'enfant.
- Âge.
- Centre d'intérêt.
- Date du rendez-vous.
- Heure.
- Remarques.
- Statut de l'entretien.
Statuts
- Programmé.
- Réalisé.
- Reporté.
- Annulé.
- Absent.
Afficher un calendrier des entretiens avec vue quotidienne, hebdomadaire et mensuelle.

Permettre :
- L'ajout manuel d'un entretien.
- La modification de la date et de l'heure.
- La consultation des détails.
- Le filtrage.
- L'export Excel.
Après un entretien réalisé, l'administrateur peut effectuer manuellement l'inscription depuis la section Inscriptions.

L'inscription ne doit jamais être créée automatiquement après une réservation ou un appel.
11. GESTION DES INSCRIPTIONS
Créer une page complète de gestion des élèves inscrits.
Formulaire d'inscription
Champs :
- Nom et prénom du parent.
- Nom et prénom de l'enfant.
- Numéro de téléphone.
- Adresse.
- Âge de l'enfant.
- Formule : 3 mois / 6 mois / 12 mois.
- Possibilité d'ajouter d'autres formules.
- Date d'inscription.
- Date de début.
- Date de fin.
- Montant total.
- Montant payé.
- Montant restant.
- Mode de paiement.
Ne pas ajouter de champ « Module » ou « Modules choisis ».

Ne pas ajouter de champ « Statut d'abonnement ».
Calculs automatiques
Montant restant = montant total − total des versements enregistrés.

La date de fin doit être calculée automatiquement selon la formule et la date de début, avec possibilité d'ajustement par un utilisateur autorisé.

Chaque inscription possède un identifiant unique.
Tableau des inscriptions
Afficher :
- Élève.
- Parent.
- Téléphone.
- Âge.
- Formule.
- Date d'inscription.
- Date de début.
- Date de fin.
- Montant total.
- Total payé.
- Montant restant.
- Mode de paiement.
Aucune colonne « Statut de l'abonnement ».

Ne pas créer de statuts « À venir », « Actif », « Terminé », « Suspendu » ou similaires.

Les dates de début et de fin suffisent pour connaître la période de formation.

Prévoir :
- Recherche.
- Filtres par formule.
- Filtres par date.
- Modification.
- Renouvellement.
- Consultation de l'historique.
- Export Excel.
12. REÇU DE PAIEMENT PDF
Lors de l'inscription avec paiement, générer un reçu PDF professionnel.

Je fournirai également un modèle HTML de reçu de paiement BrainUp.

Utiliser ce modèle comme référence obligatoire, en conservant sa structure et son identité visuelle.

Le PDF doit contenir :
- Logo officiel BrainUp.
- Titre « REÇU DE PAIEMENT ».
- Numéro unique du reçu.
- Date d'émission.
- Informations du parent.
- Informations de l'élève.
- Formule.
- Date d'inscription.
- Date de début.
- Date de fin.
- Description : Programme éducatif BrainUp.
- Montant total.
- Mode de paiement.
- Montant du versement concerné.
- Total cumulé déjà payé.
- Reste à payer.
- Espace signature.
- Coordonnées BrainUp.
- Slogan.
Coordonnées
BrainUp Innovation Academy  

Nasria, avenue de Carthage — Iheb Center, 4e étage, Sfax.  

Téléphone : 22 648 855 / 22 627 555.

À chaque nouveau versement, générer un nouveau reçu avec le montant payé lors de cette opération et le solde actualisé.

Ne jamais modifier rétroactivement les reçus déjà émis.

Prévoir un mécanisme d'annulation et de correction traçable, ainsi que des mentions fiscales configurables selon les exigences tunisiennes.
13. PAIEMENTS RESTANTS — SECTION PRIORITAIRE
Créer une section spécialement dédiée aux parents qui doivent encore de l'argent.
Tableau
Colonnes :
- Nom du parent.
- Nom de l'enfant.
- Téléphone.
- Date d'inscription.
- Date d'échéance.
- Montant total.
- Montant cumulé payé.
- Montant restant.
- Dernier versement.
- Nombre de jours de retard.
- Statut financier.
- Actions.
Ordre d'affichage
Par défaut, afficher les dossiers ayant les échéances impayées les plus anciennes en premier.

Prévoir également :
- Tri par date d'inscription.
- Tri par montant restant.
- Tri par dernier versement.
- Recherche par parent ou élève.
Paiements partiels
Exemple :

Montant total : 290 DT.  

Premier paiement : 100 DT.  

Reste : 190 DT.

Si le parent verse ensuite 30 DT :
- Ajouter 30 DT à l'historique.
- Total payé = 130 DT.
- Reste = 160 DT.
- Ajouter automatiquement 30 DT aux recettes encaissées.
- Générer un reçu pour les 30 DT.
- Conserver le parent dans la liste des paiements restants.
Même si un parent donne seulement 10 DT ou 20 DT, son dossier reste visible tant que le solde est supérieur à zéro.

Lorsqu'il paie tout, le dossier disparaît de la liste des montants restants, mais demeure accessible dans l'historique des paiements soldés.
Informations supplémentaires
Afficher :
- Date du dernier contact.
- Date promise pour le prochain versement.
- Notes internes.
- Historique chronologique des versements.
Statuts financiers
- À venir.
- Partiellement payé.
- En retard.
- Soldé.
Un paiement partiel peut également être en retard.

Ces statuts concernent uniquement le suivi des paiements, pas les inscriptions ni les abonnements.

Ajouter des indicateurs :
- Total à recevoir.
- Nombre de parents concernés.
- Montant en retard.
- Montants récupérés ce mois.
Export Excel
Ajouter un bouton « Exporter Excel » pour :
- Tous les paiements restants.
- Les paiements en retard.
- Les paiements soldés.
- L'historique des versements.
- Les résultats filtrés.
14. COMPTABILITÉ ET FINANCES
Créer une section comptabilité complète avec plusieurs onglets.
A. Recettes encaissées
Afficher toutes les entrées d'argent.

Sources possibles :
- Inscription.
- Versement complémentaire.
- Autre recette manuelle.
Colonnes
- Date.
- Source.
- Description.
- Nom de l'élève si applicable.
- Montant.
- Mode de paiement.
- Compte de destination.
- Référence.
- Utilisateur ayant enregistré l'opération.
Lorsqu'une inscription ou un versement est enregistré, créer automatiquement l'encaissement correspondant.

Ne jamais compter deux fois la même opération.

Prévoir l'ajout manuel d'autres recettes.

Ajouter recherche, filtres et export Excel.
B. Dépenses
Créer un formulaire :
- Date.
- Catégorie.
- Description.
- Montant.
- Mode de paiement.
- Fournisseur facultatif.
- Justificatif facultatif.
- Compte débité.
Catégories
- Loyer.
- Internet.
- Électricité.
- Eau.
- Salaires.
- Freelances.
- Matériel informatique.
- Robotique et équipements.
- Marketing et publicité.
- Logiciels.
- Maintenance.
- Administration.
- Autres.
Permettre de créer de nouvelles catégories.

Afficher un tableau des dépenses avec recherche, filtres, modification et export Excel.
C. Solde de trésorerie
Afficher séparément :

Total des recettes encaissées : somme des entrées d'argent réellement reçues au titre des recettes.

Total des dépenses payées : somme des sorties d'argent correspondant aux dépenses.

Solde de trésorerie : solde initial + entrées de trésorerie − sorties de trésorerie, en tenant compte des apports, emprunts et autres mouvements.

Ne pas confondre les recettes encaissées avec le solde de trésorerie.

Afficher aussi les soldes :
- Espèces.
- Banque.
- TPE en attente de règlement, si applicable.
Un transfert entre caisse et banque ne doit pas créer une nouvelle recette.
D. Historique des opérations
Créer un journal financier complet avec :
- Date.
- Type d'opération.
- Source.
- Description.
- Montant.
- Compte.
- Référence.
- Utilisateur.
Prévoir filtres, recherche et export Excel.

Les corrections financières doivent être traçables.

Éviter la suppression définitive des opérations validées.
E. Rapports financiers
Afficher :
- Recettes quotidiennes.
- Recettes mensuelles.
- Dépenses mensuelles.
- Solde de trésorerie.
- Montants restants.
- Évolution des encaissements.
- Dépenses par catégorie.
- Comparaison entre périodes.
Prévoir export PDF et Excel.

Tous les tableaux financiers doivent obligatoirement être exportables au format .xlsx.
15. EMPLOI DU TEMPS — ADMINISTRATION
L'administrateur peut :
- Consulter les modules.
- Modifier les horaires.
- Définir les jours disponibles.
- Bloquer certaines dates.
- Modifier la capacité d'une séance.
- Consulter les réservations par séance.
- Voir les places disponibles.
Toute modification doit se répercuter automatiquement sur le calendrier public de réservation.

Les horaires définis dans ce cahier des charges doivent être préconfigurés.

Les tableaux administratifs de l'emploi du temps doivent être exportables en Excel.
16. UTILISATEURS ET PERMISSIONS
L'administrateur principal possède tous les droits.

Il peut :
- Créer des utilisateurs.
- Modifier leurs informations.
- Désactiver leurs comptes.
- Réinitialiser leur accès.
- Définir leurs permissions.
Permissions configurables pour chaque module
- Voir.
- Ajouter.
- Modifier.
- Supprimer ou annuler, selon le module.
- Exporter Excel.
Exemple : un utilisateur peut avoir accès aux réservations et aux entretiens sans pouvoir consulter la comptabilité.

Implémenter une véritable gestion des permissions.

Ajouter un journal d'audit pour les opérations importantes.
17. PARAMÈTRES
Créer une page permettant de gérer :
- Informations BrainUp.
- Logo.
- Coordonnées.
- Formules d'inscription.
- Prix des formules.
- Modules publics.
- Horaires.
- Capacité des séances.
- Catégories de dépenses.
- Sources des appels.
- Statuts des appels et entretiens.
- Colonnes personnalisées.
- Modes de paiement.
- Paramètres des reçus.
- Paramètres financiers.
Ne pas ajouter de paramètres concernant les statuts de réservation ou les statuts d'abonnement.

Les changements doivent être enregistrés de manière persistante.
18. TECHNOLOGIES OBLIGATOIRES
Utiliser Angular uniquement pour le développement de l'application.

Ne pas utiliser :
- React.
- Next.js.
- Vue.js.
- Nuxt.
- Spring Boot.
- Laravel.
- Django.
- Un autre framework frontend ou backend pour développer l'interface et la logique applicative.
Technologies Angular
- Angular récent avec composants standalone.
- TypeScript.
- Angular Router.
- Angular Reactive Forms.
- Angular Signals pour la gestion d'état lorsque pertinent.
- Angular Services.
- Angular Guards.
- Angular HttpClient si une API externe ou un service de données est nécessaire.
- Tailwind CSS pour le design.
- Lucide Icons pour les icônes.
- Une bibliothèque de graphiques compatible Angular.
- Un calendrier interactif compatible Angular.
- ExcelJS ou SheetJS pour générer les fichiers Excel.
- Une bibliothèque compatible Angular pour générer les reçus PDF.
Persistance et sécurité
Angular étant un framework frontend, prévoir un service de données persistant et sécurisé compatible avec Angular, sans développer un backend Spring Boot ou un autre backend personnalisé.

Une solution comme Supabase peut être utilisée pour :
- La base de données PostgreSQL.
- L'authentification.
- Les permissions et politiques d'accès.
- Le stockage sécurisé des documents.
- La persistance des données.
Ne pas considérer les Guards Angular comme une sécurité suffisante.

Les opérations sensibles, notamment les paiements et les réservations limitées à 20 places, doivent être protégées et exécutées de manière transactionnelle au niveau du service de données.

Ne pas utiliser localStorage comme base de données principale.

L'ensemble de l'interface et de la logique frontend doit être développé exclusivement en Angular.
19. EXIGENCES TECHNIQUES IMPORTANTES
- Toutes les données doivent être persistantes.
- Ne pas utiliser uniquement des données fictives.
- Prévoir une base de données relationnelle bien structurée.
- Gérer les erreurs et les chargements.
- Valider les formulaires.
- Empêcher les doubles paiements et doubles réservations.
- Garantir la cohérence des opérations financières.
- Protéger les données personnelles des enfants et parents.
- Ne jamais exposer les informations financières sur les pages publiques.
- Prévoir des sauvegardes et une procédure de restauration.
- Créer des identifiants uniques pour les réservations, inscriptions, paiements et reçus.
- Séparer clairement les réservations, les entretiens et les inscriptions.
- Assurer la cohérence des montants entre inscriptions, versements, recettes et rapports.
- Prévoir un bouton d'export Excel sur chaque tableau.
- Ne pas ajouter de statut aux réservations.
- Définir automatiquement « Pas encore appelé » pour chaque nouvel appel.
- Ne pas ajouter de statut d'abonnement.
- Ne pas ajouter de module dans les inscriptions.
- Ne pas convertir automatiquement les réservations en inscriptions.
20. RÉSULTAT ATTENDU
Je veux une application web réellement fonctionnelle, pas simplement une maquette statique.

L'IA doit :

1. Créer toutes les pages avec un design premium, futuriste et cohérent avec le logo BrainUp.

2. Utiliser exclusivement Angular pour l'application.

3. Implémenter les formulaires, tableaux, filtres, calendriers et interactions.

4. Concevoir un modèle de données structuré et persistant.

5. Connecter Angular au service de données choisi.

6. Implémenter les calculs financiers automatiques.

7. Implémenter les règles de réservation et de capacité.

8. Implémenter la gestion des utilisateurs et permissions.

9. Générer les reçus PDF à partir du modèle HTML fourni.

10. Ajouter l'export Excel .xlsx sur absolument tous les tableaux.

11. Vérifier les principaux parcours avec des tests.

12. Fournir les instructions pour installer, lancer et déployer l'application Angular.

Priorité absolue : une interface magnifique mais surtout claire, rapide, fiable, intuitive et professionnelle.

Le résultat doit ressembler à un véritable logiciel SaaS de gestion d'académie, avec une identité BrainUp forte, et non à un simple formulaire administratif.
RÈGLES À RESPECTER ABSOLUMENT
- La page d'accueil publique affiche uniquement les boutons Réserver et Emploi du temps.
- L'administration est accessible via /admin.
- Aucun statut dans les réservations.
- « Pas encore appelé » est le statut par défaut des nouveaux appels.
- Aucun statut « Inscrit » dans les appels.
- Aucun statut d'abonnement dans les inscriptions.
- Aucun champ de sélection des modules dans les inscriptions.
- Aucune conversion automatique de réservation en inscription.
- Chaque tableau doit avoir son bouton d'export Excel.
- Utiliser Angular, pas React, Vue ou Spring Boot.
- Respecter exactement le logo officiel fourni.
- Conserver le modèle de reçu HTML fourni.
Commencer par concevoir l'architecture Angular complète, puis développer les modules de manière cohérente, connectée et fonctionnelle.
21. POINTS À CONFIRMER AVANT IMPLÉMENTATION
Ces questions ne changent pas les règles déjà définies. Claude Code doit demander une réponse plutôt que choisir arbitrairement.
1. Capacité des séances : les 20 places sont-elles attribuées séparément à chaque module pour un même créneau, ou partagées entre les deux modules du jour ?
2. Échéance des paiements : la date limite d'un versement restant est-elle fixée manuellement par l'administrateur, ou selon une règle automatique à définir ?
3. Correspondance modules/horaires : lorsque deux modules sont proposés le même jour, chaque module est-il disponible à tous les horaires de sa tranche d'âge ?
4. Formules et tarifs : confirmer les prix de 3, 6 et 12 mois, ainsi que les règles de renouvellement, avant de les enregistrer comme valeurs par défaut.
5. Modèle de reçu : intégrer le fichier HTML officiel lorsqu'il sera fourni ; ne pas prétendre avoir reproduit un modèle non reçu.
Consigne de réalisation : procéder par phases, compiler et tester après chaque phase. Ne pas présenter des données fictives comme des données réelles. Avant la mise en production, vérifier les politiques RLS, les accès publics, les transactions de réservation/paiement, la confidentialité des données personnelles et les procédures de sauvegarde.