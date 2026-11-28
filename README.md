# mdviewer

Lecteur de markdown qui tourne dans le navigateur. Un Document collé avec ⌘V (Ctrl+V) s'affiche tout de suite. Il ne quitte pas l'appareil : rien n'est envoyé.

L'interface est en français. Le texte est en Geist, le code en Geist Mono, dans une colonne d'environ 70 caractères. La barre montre le nom du Document (son premier titre, ou « Sans titre ») et une durée de lecture.

Les formules (KaTeX) et les diagrammes `mermaid` sont rendus ; leur code ne se charge que si le Document en contient.

Le HTML brut, les balises `<script>` et le JSX d'un Document s'affichent comme du texte. Ils ne s'exécutent pas.

Un lien `javascript:` reste du texte. Un lien externe s'ouvre dans un nouvel onglet, sans transmettre l'adresse de mdviewer. Une Image distante (`http(s)`) est remplacée par un encadré « Image distante bloquée » jusqu'au clic sur « Charger les images » ; les images `data:` s'affichent directement.

## Lancer

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Le build de production est un dossier statique :

```sh
pnpm build
pnpm preview
```

## Vérifier

```sh
pnpm exec playwright install chromium
pnpm test
```

Les tests ouvrent le build de production dans Chromium, collent un Document, et vérifient qu'aucune requête ne sort de l'origine. Un autre test lit `vercel.json` et échoue si un en-tête de sécurité ou une directive CSP manque ou s'affaiblit, si les fichiers de `/assets` perdent leur cache `immutable` d'un an, ou si la page HTML se met à être mise en cache. Le budget de l'accueil est de 300 Ko compressés.

## Déploiement

Le projet Vercel `mdviewer-jeoste-com` (équipe jeoste-workspace) est relié à ce repo : un push sur `main` part en production sur mdviewer.jeoste.com, chaque PR a sa preview, protégée par Vercel Authentication. Le projet n'a aucune variable d'environnement.

Pour vérifier les en-têtes et le cache sur la réponse en ligne :

```sh
LIVE_URL=https://mdviewer.jeoste.com node --test tests/vercel-headers.test.mjs
```
