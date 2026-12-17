<div align="center">

# BENELYO

**Transferts d'argent France → Bénin — Carte bancaire → Mobile Money**

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?logo=typescript)](https://www.typescriptlang.org)
[![Express](https://img.shields.io/badge/Express-4.x-000?logo=express)](https://expressjs.com)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma)](https://www.prisma.io)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-336791?logo=postgresql)](https://neon.tech)
[![Redis](https://img.shields.io/badge/Redis-BullMQ-DC382D?logo=redis)](https://redis.io)

</div>

---

## Sommaire

- [Aperçu](#aperçu)
- [Fonctionnalités](#fonctionnalités)
- [Architecture](#architecture)
- [Stack technique](#stack-technique)
- [Structure du monorepo](#structure-du-monorepo)
- [Démarrage rapide](#démarrage-rapide)
- [Variables d'environnement](#variables-denvironnement)
- [Modèle de données](#modèle-de-données)
- [Cycle de vie d'un transfert](#cycle-de-vie-dun-transfert)
- [API — vue d'ensemble](#api--vue-densemble)
- [Sécurité](#sécurité)
- [Déploiement](#déploiement)
- [Roadmap](#roadmap)
- [Avertissement légal](#avertissement-légal)

---

## Aperçu

**BENELYO** est une plateforme web permettant aux résidents en France d'envoyer de l'argent à des bénéficiaires au Bénin.

- **Corridor** : France → Bénin uniquement (v1)
- **Encaissement** : carte bancaire Visa / Mastercard (EUR)
- **Décaissement** : Mobile Money — MTN MoMo & Moov Money (XOF)
- **Modèle** : commission fixe en pourcentage, taux de change verrouillé, zéro frais caché
- **Promesse** : réception en quelques minutes lorsque le réseau opérateur le permet

Le backend est la **seule source de vérité** : aucune donnée critique (taux, commission, montants, statut, identité) n'est jamais acceptée depuis le front-end sans recalcul ou vérification côté serveur.

---

## Fonctionnalités

### Espace utilisateur

| Fonctionnalité | Description |
|---|---|
| Inscription / Connexion | Email + mot de passe, JWT en cookie `HttpOnly`, session révocable via Redis |
| Vérification d'email | Lien signé envoyé par email, expiration 24 h |
| Mot de passe oublié | Lien de réinitialisation à usage unique, expiration 1 h |
| Vérification KYC | Formulaire d'identité + upload de 3 documents (pièce recto, verso, selfie) |
| Bénéficiaires | CRUD complet (nom, téléphone, opérateur), soft-delete pour préserver l'historique |
| Simulateur | Calcul live du montant reçu à partir des paramètres serveur |
| Nouveau transfert | Tunnel en 2 étapes → redirection vers la page de paiement hébergée |
| Historique | Liste filtrable et recherchable, avec détail par transaction |
| Reçu | Reçu imprimable / exportable en PDF |
| Tableau de bord | Statistiques agrégées + graphiques temps réel (volume 30 j, opérateurs, statuts) |
| Paramètres | Édition du profil, changement de mot de passe (révoque toutes les sessions) |

### Espace administrateur

| Fonctionnalité | Description |
|---|---|
| Validation KYC | Liste des dossiers en attente, aperçu des documents déchiffrés, approbation / rejet motivé |
| Gestion des rôles | `ADMIN`, `SUPER_ADMIN`, `FINANCIAL_MANAGER`, `SUPPORT`, `USER` |
| Journalisation | Chaque action sensible (validation KYC, changement de statut) est loggée |

### Sécurité & conformité

- **Anti-bot maison** : honeypot + time-trap + défi arithmétique + rate limiting (aucun service externe)
- **Chiffrement au repos** des documents KYC : AES-256-GCM (clé en variable d'environnement, jamais sur disque)
- **Webhooks signés** : vérification HMAC-SHA256 avec protection contre le replay, idempotence via Redis
- **Sessions** : JWT + registre Redis pour révocation instantanée (logout, changement de mot de passe)
- **Verrouillage de compte** : 5 tentatives échouées → 15 minutes de blocage
- **Rate limiting** : global + par route sensible (login, register, reset, simulateur)
- **Politique Zero Trust** : validation Zod de chaque payload et de chaque paramètre d'URL

---

## Architecture

```
                        ┌──────────────────────────────────────┐
                        │            Client (Web)              │
                        │   Next.js 16 (App Router) · Vercel   │
                        └──────────────────┬───────────────────┘
                                           │ HTTPS + cookies HttpOnly
                                           ▼
┌──────────────────────────────────────────────────────────────────────┐
│                       Backend (Node / Express)                        │
│                        Railway · TypeScript · Zod                     │
│                                                                      │
│  Auth · Beneficiaries · Transactions · KYC · Webhooks · Settings    │
│                                                                      │
│  ┌───────────────┐  ┌──────────────┐  ┌──────────────────────────┐  │
│  │  Prisma ORM   │  │  BullMQ      │  │  Services externes       │  │
│  │  (PostgreSQL) │  │  (Redis)     │  │  · Paiement (abstrait)   │  │
│  │               │  │  · payout-q  │  │  · Email transactionnel  │  │
│  └───────┬───────┘  └──────┬───────┘  └────────────┬─────────────┘  │
└──────────┼─────────────────┼────────────────────────┼────────────────┘
           │                 │                        │
           ▼                 ▼                        ▼
    ┌──────────────┐   ┌─────────────┐         ┌──────────────────┐
    │  PostgreSQL  │   │    Redis    │         │  Fournisseurs     │
    │   (Neon)     │   │ (Upstash /  │         │  (passerelle      │
    │              │   │  Railway)   │         │   paiement, SMTP) │
    └──────────────┘   └─────────────┘         └──────────────────┘

    Stockage local chiffré (volume Railway) : /data/kyc/*.enc
```

**Points clés** :

- Le front-end **n'appelle jamais** directement la passerelle de paiement pour initier un débit : c'est le backend qui crée la transaction, obtient l'URL de paiement et la transmet au client.
- Les **webhooks** entrants sont authentifiés par signature HMAC avant tout traitement.
- Les **décaissements** sont exécutés par un worker asynchrone (BullMQ), jamais dans le cycle de la requête HTTP.
- Les **documents KYC** ne quittent jamais le serveur en clair : chiffrés au moment de l'upload, déchiffrés uniquement pour un administrateur autorisé.

---

## Stack technique

| Couche | Technologie |
|---|---|
| Front-end | Next.js 16 (App Router, Turbopack), React, TypeScript, Tailwind CSS v4, Framer Motion, Recharts |
| Back-end | Node.js, Express, TypeScript, Zod |
| Base de données | PostgreSQL (Neon) + Prisma ORM |
| Cache / files | Redis (Upstash ou Railway) + BullMQ |
| Emails | SMTP transactionnel (API HTTP) |
| Chiffrement KYC | AES-256-GCM (module `crypto` natif Node) |
| Déploiement | Vercel (front) · Railway (back + volume) |

---

## Structure du monorepo

```
benelyo/
├── client/                          # Next.js (App Router)
│   ├── src/
│   │   ├── app/                     # Pages (public, auth, dashboard, admin, légal)
│   │   ├── components/              # UI, layout, marketing, dashboard, kyc
│   │   ├── hooks/                   # useSimulation, usePublicSettings
│   │   └── lib/                     # api.ts (axios), utils.ts
│   ├── public/brands/               # Logos (Visa, Mastercard, opérateurs)
│   └── .env.local
│
├── server/                          # Express + Prisma
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── src/
│   │   ├── controllers/             # auth, beneficiary, transaction, kyc, dashboard, webhook
│   │   ├── middlewares/             # auth, antibot, error, kyc
│   │   ├── routes/                  # Un fichier par domaine
│   │   ├── services/                # transaction, settings, kyc
│   │   ├── validators/              # Schémas Zod
│   │   ├── lib/                     # prisma, redis, queues, email, crypto, fedapay→payment
│   │   └── utils/                   # jwt, password, errors
│   ├── scripts/                     # Scripts one-shot (clean, backfill)
│   └── .env
│
└── README.md
```

---

## Démarrage rapide

### Prérequis

- Node.js 20+
- PostgreSQL (Neon recommandé — offre gratuite)
- Redis (Upstash ou instance Railway)
- Compte SMTP transactionnel pour les emails

### Installation

```bash
git clone https://github.com/<votre-compte>/benelyo.git
cd benelyo

# Backend
cd server
npm install
npx prisma generate
npx prisma migrate dev

# Frontend
cd ../client
npm install
```

### Variables d'environnement

Copier les exemples et remplir les valeurs :

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env.local
```

### Lancer en développement

```bash
# Terminal 1 — backend
cd server
npm run dev          # http://localhost:5000

# Terminal 2 — frontend
cd client
npm run dev          # http://localhost:3000
```

### Vérifier le build avant tout déploiement

```bash
# Backend
cd server && npm run build

# Frontend
cd ../client && npm run build
```

---

## Variables d'environnement

### Backend (`server/.env` + Railway)

| Variable | Requis | Rôle |
|---|---|---|
| `PORT` | non | Port HTTP (défaut 5000) |
| `NODE_ENV` | oui | `development` ou `production` |
| `DATABASE_URL` | oui | URL PostgreSQL (poolée) |
| `DIRECT_URL` | oui | URL PostgreSQL (directe, pour migrations) |
| `JWT_SECRET` | oui | Clé de signature des JWT (≥ 32 caractères) |
| `REDIS_URL` | oui | URL Redis (ex: `rediss://...`) |
| `FRONTEND_URL` | oui | URL canonique du front (CORS + liens emails) |
| `PAYMENT_API_URL` | oui | Base URL de la passerelle de paiement |
| `PAYMENT_SECRET_KEY` | oui | Clé secrète de la passerelle |
| `PAYMENT_ENVIRONMENT` | oui | `live` ou `sandbox` |
| `PAYMENT_WEBHOOK_SECRET` | oui | Secret de vérification des webhooks |
| `EMAIL_API_KEY` | oui | Clé API du service d'emailing |
| `EMAIL_FROM` | oui | Adresse expéditrice vérifiée |
| `KYC_ENCRYPTION_KEY` | oui | Clé hex 64 caractères (AES-256) |

### Frontend (`client/.env.local` + Vercel)

| Variable | Rôle |
|---|---|
| `NEXT_PUBLIC_API_URL` | URL publique de l'API backend |
| `NEXT_PUBLIC_SITE_URL` | URL canonique du site (SEO, OG) |

> ⚠️ Aucun secret ne doit préfixer par `NEXT_PUBLIC_`. Les seules variables exposées au navigateur sont celles explicitement marquées.

---

## Modèle de données

Entités principales (voir `server/prisma/schema.prisma` pour le détail) :

- **User** — compte, rôle, statut KYC, champs d'identité, tokens de vérification / reset, verrouillage
- **Beneficiary** — destinataire Mobile Money (nom, téléphone, opérateur, soft-delete)
- **Transaction** — montants (EUR, XOF brut, XOF net, commission, taux), statut, références côté passerelle
- **KycDocument** — métadonnées d'un fichier (type, chemin de stockage chiffré, statut, revue)
- **Settings** — paramètres globaux (taux de change, commission, min/max)

### Paramètres financiers

Les valeurs par défaut sont définies dans `Settings` (ligne unique `id = "global"`). Elles sont **administrables** et jamais codées en dur côté client. Toute modification n'affecte que les futures transactions — chaque transaction conserve le taux et la commission appliqués au moment de sa création.

---

## Cycle de vie d'un transfert

```
INITIATED  →  PENDING_PAYMENT  →  PAYMENT_CONFIRMED  →  PROCESSING
                                                             │
                                                             ▼
                                                     PAYOUT_IN_PROGRESS
                                                             │
                                                             ▼
                                                          SUCCESS
```

États d'échec / exception : `FAILED`, `REFUND_IN_PROGRESS`, `REFUNDED`, `UNDER_REVIEW`.

**Règles importantes** :

- La confirmation du paiement (carte) **n'équivaut pas** à la réception des fonds par le bénéficiaire. Deux événements distincts.
- Un **verrou d'idempotence Redis** empêche tout double traitement d'un webhook.
- Un échec de décaissement marque la transaction `FAILED` et déclenche le processus de remboursement.
- Aucun transfert n'est autorisé tant que le KYC de l'utilisateur n'est pas `APPROVED`.

---

## API — vue d'ensemble

Base URL : `/api`

### Auth

| Méthode | Chemin | Auth | Rôle |
|---|---|---|---|
| `POST` | `/auth/register` | — | Inscription (anti-bot requis) |
| `POST` | `/auth/login` | — | Connexion, dépose le cookie `token` |
| `POST` | `/auth/logout` | ✅ | Révoque la session en cours |
| `GET` | `/auth/me` | ✅ | Profil de l'utilisateur connecté |
| `GET` | `/auth/verify-email/:token` | — | Confirme l'adresse email |
| `POST` | `/auth/forgot-password` | — | Envoie un lien de réinitialisation |
| `POST` | `/auth/reset-password` | — | Réinitialise le mot de passe |
| `PATCH` | `/auth/profile` | ✅ | Met à jour le profil |
| `POST` | `/auth/change-password` | ✅ | Change le mot de passe + révoque les sessions |

### Bénéficiaires

| Méthode | Chemin | Auth | Rôle |
|---|---|---|---|
| `GET` | `/beneficiaries` | ✅ | Liste des bénéficiaires actifs |
| `POST` | `/beneficiaries` | ✅ | Création |
| `PATCH` | `/beneficiaries/:id` | ✅ | Modification |
| `DELETE` | `/beneficiaries/:id` | ✅ | Soft-delete |

### Transactions

| Méthode | Chemin | Auth | Rôle |
|---|---|---|---|
| `POST` | `/transactions/simulate` | — | Simulation (lecture seule, rate-limitée) |
| `POST` | `/transactions` | ✅ + KYC | Crée une transaction et renvoie l'URL de paiement |
| `GET` | `/transactions` | ✅ | Historique |
| `GET` | `/transactions/:id` | ✅ | Détail |

### KYC

| Méthode | Chemin | Auth | Rôle |
|---|---|---|---|
| `GET` | `/kyc/status` | ✅ | Statut KYC + documents |
| `POST` | `/kyc/upload` | ✅ | Upload d'un document (chiffré côté serveur) |
| `POST` | `/kyc/submit` | ✅ | Soumet le dossier complet |
| `GET` | `/kyc/admin/pending` | Admin | Liste des dossiers en attente |
| `GET` | `/kyc/admin/:documentId/file` | Admin | Renvoie le fichier déchiffré |
| `POST` | `/kyc/admin/:userId/approve` | Admin | Approuve |
| `POST` | `/kyc/admin/:userId/reject` | Admin | Rejette (motif requis) |

### Dashboard / Settings / Webhooks

| Méthode | Chemin | Auth | Rôle |
|---|---|---|---|
| `GET` | `/dashboard/stats` | ✅ | Statistiques agrégées |
| `GET` | `/dashboard/chart` | ✅ | Séries temporelles + répartitions |
| `GET` | `/settings/public` | — | Paramètres publics (taux, commission, min/max) |
| `POST` | `/webhooks/*` | signature HMAC | Notifications de la passerelle de paiement |

---

## Sécurité

### Authentification

- Mots de passe hachés avec **bcrypt** (12 rounds).
- JWT signés HS256, stockés dans un cookie `HttpOnly`, `Secure` (en prod), `SameSite=None` pour fonctionner en cross-domaine (front Vercel ↔ back Railway).
- Chaque JWT contient un `jti` (identifiant unique) enregistré dans Redis → révocation instantanée possible.
- Verrouillage automatique du compte après 5 tentatives échouées.

### Validation & Zero Trust

- **Zod** valide chaque body, query et paramètre d'URL avant toute logique métier.
- Les montants sont recalculés **côté serveur** à partir des paramètres `Settings` en base.
- Les comparaisons monétaires utilisent `Prisma.Decimal` (pas de flottants).
- Aucun ID n'est accepté sans vérification d'appartenance (`userId` du token).

### Webhooks

- Signature HMAC-SHA256 vérifiée avant tout traitement.
- Protection contre le replay (fenêtre temporelle).
- Idempotence via verrou Redis (`webhook:event:<id>`, TTL 24 h).
- Toute requête non conforme reçoit 401.

### Anti-bot (inscription)

Aucun service externe — 4 couches combinées :

1. **Honeypot** : champ caché qui doit rester vide
2. **Time-trap** : soumission refusée si < 2 s ou > 30 min après l'ouverture du formulaire
3. **Défi arithmétique** : `a + b` généré côté client, vérifié côté serveur
4. **Rate limiting** : 10 requêtes / 15 min / IP sur les routes sensibles

### Documents KYC

- Format restreint (JPEG, PNG, PDF), taille max 10 Mo.
- Chiffrement **AES-256-GCM** avant écriture disque (`IV || AuthTag || ciphertext`).
- Nom de fichier opaque (UUID), stockage dans un volume Railway dédié.
- Lecture uniquement via un endpoint admin protégé, déchiffrement à la volée.
- Clé de chiffrement **en variable d'environnement**, jamais sur disque.

### Rate limiting

| Route | Limite |
|---|---|
| Global `/api/*` | 300 req / 15 min / IP |
| `/auth/login`, `/auth/register` | 10 req / 15 min / IP |
| `/auth/forgot-password` | 5 req / 1 h / IP |
| `/transactions/simulate` | 60 req / 15 min / IP |

---

## Déploiement

### Backend — Railway

1. Créer un service depuis le dépôt GitHub, root directory `server`.
2. Ajouter un **volume** monté sur `/data/kyc` (stockage chiffré des documents).
3. Configurer les variables d'environnement (voir plus haut).
4. Vérifier que la commande de démarrage lance bien les migrations avant le boot (`prisma migrate deploy`).
5. Exposer un domaine public.

### Frontend — Vercel

1. Importer le dépôt, root directory `client`.
2. Renseigner `NEXT_PUBLIC_API_URL` et `NEXT_PUBLIC_SITE_URL`.
3. Déployer.

### Après déploiement

- Mettre `FRONTEND_URL` à jour côté backend pour refléter l'URL finale.
- Configurer l'URL du webhook de la passerelle de paiement vers `https://<backend>/api/webhooks/...` et coller le secret dans `PAYMENT_WEBHOOK_SECRET`.
- Vérifier les logs de démarrage :

```
[PRISMA] Connected ✅
[REDIS] Ready ✅
[BULLMQ] Payout queue & worker démarrés
[EMAIL] Service configuré ✅
[SERVER] Running on http://localhost:5000
```

### Checklist avant mise en production

- [ ] Migrations appliquées (`prisma migrate deploy`)
- [ ] Volume KYC monté et accessible en écriture
- [ ] `JWT_SECRET`, `KYC_ENCRYPTION_KEY` générés aléatoirement (≥ 32 octets)
- [ ] Webhook configuré et secret vérifié
- [ ] Domaine expéditeur email authentifié (SPF / DKIM / DMARC)
- [ ] Documents légaux (CGU, Politique de confidentialité) relus par un conseil juridique
- [ ] Test end-to-end d'un transfert réel sur un petit montant

---

## Roadmap

- [ ] Application mobile (Flutter) — réutilise l'API existante
- [ ] Extension à d'autres corridors (Côte d'Ivoire, Sénégal, Togo…)
- [ ] Nouveaux réseaux Mobile Money
- [ ] Programme de parrainage / fidélité
- [ ] Notifications push
- [ ] Détection antifraude avancée (scoring, analyse comportementale)
- [ ] Tableau de bord administrateur complet (transactions globales, remboursements)
- [ ] Journal d'audit centralisé

---

## Avertissement légal

BENELYO est un projet en cours de développement. **Avant toute exploitation commerciale**, les éléments suivants doivent être validés auprès des autorités compétentes et de partenaires financiers agréés :

- Le cadre réglementaire applicable au transfert de fonds (France et Bénin)
- Les obligations LCB-FT (KYC, conservation des données, déclarations)
- La conformité RGPD (registres, DPO, transferts hors UE)
- Les mentions légales, CGU et Politique de confidentialité définitives

Le code et la documentation fournis ici ne constituent pas un avis juridique.

---

## Licence

Projet propriétaire — tous droits réservés.