# TourOptima AI — Hotel Decision Intelligence OS

Frontend de démonstration pour l’aide à la décision dans les hôtels.

## Fonctionnalités

- Accueil simplifié : priorités, économies vérifiées et potentiel estimé.
- Parcours guidé : problème et conséquences, solutions, plan d’action, résultat et validation.
- Plans propres à chaque solution, avec coûts, responsables et effets attendus.
- Hôtel interactif en 3D, visualisation des zones et prévisualisation des capacités.
- Espaces métiers, scénarios, optimisation de démonstration et analyses financières.
- Anglais, français, espagnol, italien et arabe avec affichage RTL.

Les données sont explicitement identifiées comme données de démonstration. Les validations de démonstration sont enregistrées sur l’appareil ; aucune opération réelle n’est exécutée dans un système hôtelier. Les résultats estimés ne constituent pas des économies vérifiées.

## Démarrage

Installer Node.js et npm, puis :

```bash
npm ci
npm run dev
```

Ouvrir l’adresse indiquée par Next.js.

## Vérifications

```bash
npm run lint
npm test
npm run build
npm run typecheck
npx playwright install chromium
npm run e2e
```

La compilation produit un site statique dans `out/`. Les tests de parcours utilisent cet export ; exécuter `npm run build` avant `npm run e2e`.

## Configuration du backend

Par défaut, l’application utilise les données de démonstration. Pour préparer la connexion à une API, copier `.env.example` dans `.env.local` et définir `NEXT_PUBLIC_API_BASE_URL`.

Le client API et ses schémas sont dans `src/lib/api.ts`. Un backend compatible, avec authentification, autorisation et isolation des propriétés, reste nécessaire pour les opérations réelles. Ne jamais placer de secret dans une variable `NEXT_PUBLIC_*`.

## Technologies

Next.js App Router, React, TypeScript, Tailwind CSS, Radix UI, Lucide, TanStack Query et Table, Zustand, Zod, next-intl, Recharts, React Flow et Three.js. Vérifications avec Vitest et Playwright ; composants documentables avec Storybook.

## Structure

- `src/app/` : routes et styles
- `src/components/` : composants partagés
- `src/features/` : espaces métiers et parcours de décision
- `src/lib/` : modèles, données de démonstration, client API et logique
- `src/i18n/` : traductions
- `tests/` : tests unitaires et de parcours

## Provenance

Source de la version publiée de TourOptima AI : `fc6c2c7c2d1bc8a8f27c0cd2ddb78927a87b9f2e`.

Site : https://touroptima-ai.tangyjewel9.chatgpt.site/
