# Aucun code serveur : le document ne quitte jamais le navigateur

Tout l'intérêt de l'outil est qu'un document reste sur l'appareil de la personne qui le lit. L'app est un build statique : pas de route d'API, pas de fonction serverless, pas d'analytics qui puisse voir le contenu, et une Content-Security-Policy avec `connect-src 'self'` pour que même un bug ou une dépendance ne puisse pas envoyer un document ailleurs. Toute fonction qui semble demander un serveur (partage, synchro, chargement d'une URL) se fait sans serveur ou ne se fait pas.

## Options écartées

- Lien de partage stocké côté serveur : écarté, le partage passe par l'export PDF.
- Chargement d'un document depuis une URL : écarté pour l'instant, il ouvrirait `connect-src` à des sites tiers.
