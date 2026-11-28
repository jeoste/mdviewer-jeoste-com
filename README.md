# mdviewer

Lecteur de markdown qui tourne dans le navigateur. Un Document collé avec ⌘V (Ctrl+V) s'affiche tout de suite. Il ne quitte pas l'appareil : rien n'est envoyé.

L'interface est en français. Le texte est en Geist, le code en Geist Mono, dans une colonne d'environ 70 caractères. La barre montre le nom du Document (son premier titre, ou « Sans titre ») et une durée de lecture.

Le HTML brut, les balises `<script>` et le JSX d'un Document s'affichent comme du texte. Ils ne s'exécutent pas.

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

Les tests ouvrent le build de production dans Chromium, collent un Document, et vérifient qu'aucune requête ne sort de l'origine. Un autre test lit `vercel.json` et échoue si un en-tête de sécurité ou une directive CSP manque ou s'affaiblit. Le budget de l'accueil est de 300 Ko compressés.
