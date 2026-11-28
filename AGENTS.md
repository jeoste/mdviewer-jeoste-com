# mdviewer

Lecteur markdown hébergé sur mdviewer.jeoste.com. Il tourne entièrement dans le navigateur : un document ne quitte jamais l'appareil de la personne qui le lit. Lire `GLOSSARY.md` et `docs/adr/` avant de toucher au code.

## Agent skills

### Issue tracker

Les issues et les specs vivent dans GitHub Issues (jeoste/mdviewer-jeoste-com), via le CLI `gh`. Voir `docs/agents/issue-tracker.md`.

### Triage labels

Les cinq rôles canoniques, chaque label porte le nom de son rôle. Voir `docs/agents/triage-labels.md`.

### Domain docs

Single-context : `GLOSSARY.md` et `docs/adr/` à la racine. Voir `docs/agents/domain.md`.

## Vérifier

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm test
```

`pnpm test` vérifie les en-têtes Vercel, construit l'accueil, contrôle le budget de 300 Ko compressés, puis lance Playwright sur le build de production.
