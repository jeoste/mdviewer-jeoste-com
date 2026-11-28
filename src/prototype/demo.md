# Migration de l'API Commandes

Ce document décrit le passage de l'API Commandes v1 vers la v2 : ce qui change pour les intégrateurs, le calendrier, et comment tester avant la bascule du **15 janvier**.

> [!NOTE]
> La v1 reste disponible en lecture seule jusqu'au 31 mars. Aucune donnée n'est supprimée.

## Pourquoi migrer

La v1 renvoie les commandes en une seule réponse, sans pagination. Au-delà de 5 000 lignes, les appels expirent. La v2 pagine par curseur et divise le temps de réponse moyen par quatre.

::graph-stat
---
title: GAINS MESURÉS
items:
  - value: "4,2×"
    label: plus rapide
    hint: p50, 1 200 ms → 285 ms
  - value: "0"
    label: expiration
    hint: sur 30 jours de test
  - value: "−38 %"
    label: bande passante
    hint: réponses compressées
---
::

## Ce qui change

| Élément | v1 | v2 |
| --- | --- | --- |
| Pagination | aucune | curseur `next` |
| Dates | `DD/MM/YYYY` | ISO 8601 |
| Montants | flottant | entier en centimes |
| Erreurs | texte libre | `problem+json` |

::graph-diff
---
title: CHAMPS DE LA RÉPONSE
rows:
  - label: next_cursor
    value: ajouté
    sign: "+"
  - label: total_amount_cents
    value: ajouté
    sign: "+"
  - label: total_amount
    value: retiré
    sign: "-"
---
::

### Exemple d'appel

```ts
const res = await fetch("https://api.exemple.fr/v2/orders?limit=100", {
  headers: { Authorization: `Bearer ${token}` },
})
const { data, next_cursor } = await res.json()

for (const order of data) {
  console.log(order.id, order.total_amount_cents / 100)
}
```

> [!WARNING]
> Les montants passent en **centimes entiers**. Diviser par 100 avant affichage, jamais l'inverse.

## Calendrier

::graph-timeline
---
title: BASCULE
events:
  - date: 2 déc.
    label: v2 ouverte en recette
    state: done
  - date: 6 janv.
    label: gel des évolutions v1
    state: now
  - date: 15 janv.
    label: bascule production
    state: next
  - date: 31 mars
    label: arrêt de la v1
    state: next
---
::

## Avancement

::graph-meter
---
title: INTÉGRATEURS MIGRÉS
value: 0.64
ticks: 28
caption: 16 sur 25
---
::

- [x] Documentation v2 publiée
- [x] Environnement de recette ouvert
- [ ] Migration des 9 intégrateurs restants
- [ ] Bascule DNS

## Flux de traitement

```mermaid
graph LR
  Client -->|GET /v2/orders| Passerelle
  Passerelle --> Commandes
  Commandes --> Cache[(Cache)]
  Commandes --> Base[(PostgreSQL)]
```

## Calcul de la pagination

Pour $n$ commandes et une page de taille $p$, le nombre d'appels est :

$$
\text{appels} = \left\lceil \frac{n}{p} \right\rceil
$$

## Points ouverts

1. Faut-il garder le format de date v1 pour les exports CSV ?
2. Qui prévient les intégrateurs hors contrat de support ?

Une figure au nom inconnu doit s'afficher sans casser la page :

::graph-inconnu
---
title: TEST
---
::

<script>alert("ce script ne doit jamais s'exécuter")</script>

<Stat value={42} />

[Lien piégé](javascript:alert(1)) · [Lien externe](https://exemple.fr) · ![Image distante](https://picsum.photos/640/200)
