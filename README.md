# EventSpace

Plateforme de mise en relation entre annonceurs de lieux et particuliers cherchant à organiser des événements (mariages, anniversaires, séminaires, soirées privées, shootings…).

> 100% statique · HTML / CSS / JS vanilla · persistance via `localStorage`.

## Démarrage

```bash
# Tout fichier statique servi à la racine du repo suffit
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

Ou simplement ouvrir `index.html` dans le navigateur (toutes les fonctionnalités hors fetch fonctionnent).

## Comptes de démonstration

| Rôle         | Email                  | Mot de passe |
| ------------ | ---------------------- | ------------ |
| Particulier  | `user@demo.fr`         | `demo1234`   |
| Annonceur    | `annonceur@demo.fr`    | `demo5678`   |

## Architecture

```
/
├── index.html                   Accueil (hero, features, lieux à la une, pricing, CTA)
├── search.html                  Recherche avancée filtrable
├── venue.html                   Détail d'un lieu + réservation + chat + avis
├── login.html / register.html   Authentification (deux rôles)
├── dashboard-particulier.html   Espace particulier (résa, favoris, msgs, RGPD)
├── dashboard-annonceur.html     Espace annonceur (lieux, demandes, finances, calendrier)
├── css/style.css                Source de styles unique
└── js/
    ├── data.js                  Seed démo (users, venues, reservations, reviews)
    ├── store.js                 Couche persistance localStorage
    ├── auth.js                  Login + register
    ├── app.js                   Page d'accueil
    ├── search.js                Page recherche
    ├── venue.js                 Page détail + booking + chat + reviews
    ├── dashboard-particulier.js Espace particulier complet
    └── dashboard-annonceur.js   Espace annonceur complet
```

## Fonctionnalités principales

- 🔐 Authentification deux rôles (particulier / annonceur), inscription gratuite, validation des CGU.
- 🔍 Recherche multi-critères (ville, type d'espace, capacité, budget, note) en temps réel.
- 🏠 Détail des lieux : galerie, équipements, tarif, avis, formulaire de réservation calculé à l'heure (frais 12%).
- 💬 Messagerie temps réel (simulée) entre particulier et annonceur, par lieu.
- 📅 Calendrier annonceur dynamique (disponible / en attente / confirmé).
- 💶 Tableau de bord financier : revenus, commission, export CSV des factures.
- ❤️ Système de favoris persistant par utilisateur.
- ⭐ Avis clients après réservation confirmée, mise à jour automatique de la note du lieu.
- 📋 Conformité RGPD : export JSON des données, suppression de compte.
- 📱 Responsive mobile-first (navbar burger, filtres tiroir, layout adaptatif).

## Réinitialiser les données

Dans la console du navigateur :

```js
Store.resetAll(); location.reload();
```
