# Un document n'est jamais exécuté : les figures viennent d'une liste blanche

Un document est un texte non fiable : n'importe qui peut transmettre un `.md` ou un `.mdx`. Compiler du MDX dans le navigateur exécuterait le JSX et les expressions qu'il contient : ouvrir un fichier piégé suffirait pour une XSS. On rend donc les documents comme du Markdown uniquement. Les blocs riches (figures) s'écrivent avec la syntaxe de directives de Comark (`::graph-meter` + YAML) et ne résolvent que vers une liste fixe de composants ; le JSX et les `{expressions}` d'un document ne sont jamais évalués, ils s'affichent comme du texte.

## Conséquences

Un `.mdx` écrit pour un autre site (`<Stat value={42} />`) ne s'affiche pas comme un composant ici : ses figures doivent être réécrites en directives.
