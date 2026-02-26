# SUC — Simulador Urbanístic Col·lectiu

**SUC** és un joc de simulació urbanística multijugador en línia, dissenyat com a eina educativa per a entorns escolars i d'institut.

## Sobre el joc

El joc simula un mercat immobiliari especulatiu on els jugadors compren, construeixen i venen terrenys en una quadrícula urbana. La mecànica central gira al voltant del desequilibri de poder: **una sola persona (l'administrador) té la capacitat de requalificar terrenys**, la qual cosa fa que la seva signatura sigui molt valuosa i obri la porta a dinàmiques de corrupció i manipulació del mercat.

L'objectiu pedagògic és fer visible, de manera vivencial, com els incentius desalineats en l'àmbit polític poden distorsionar un mercat immobiliari i generar desigualtats.

## Mecàniques principals

- **Sessió efímera**: No hi ha base de dades. Cada partida viu en memòria i desapareix quan s'acaba.
- **Fins a 8 jugadors** per sala (1 administrador + 7 jugadors).
- **Quadrícula configurable** (per defecte 15×20) amb cel·les de tipus: buida, edificable, edifici, infraestructura. L'administrador pot ajustar files (5–30) i columnes (5–40) des del panell de configuració; els canvis s'apliquen en reiniciar la partida.
- **Sistema fiscal** configurable: taxes sobre terrenys edificables i edificis, ingressos per propietat.
- **Valoració dinàmica**: el valor d'una cel·la varia en funció dels veïns adjacents.
- **Transferències de diners** dels jugadors cap a l'administrador (simulació de corrupció).
- **Expropiació**: l'administrador pot expropiar propietats amb compensació.
- **Rànquing final** per patrimoni total acumulat.

## Estat del projecte

El projecte està en construcció. El que hi ha ara és una base funcional sobre la qual continuar treballant i aprofundint en les mecàniques de joc i l'experiència educativa.

## Tecnologia

- **Framework**: Next.js 14 (App Router)
- **Llenguatge**: TypeScript
- **Estils**: Tailwind CSS + Shadcn/ui
- **Estat**: React Context + localStorage (client) / memòria global de Node (servidor)
- **Temps real**: polling REST cada segon (sense WebSocket actiu)
- **Idioma de la interfície**: Català

## Com executar el projecte

```bash
cd nextjs_space
yarn install
yarn dev
```

L'aplicació estarà disponible a `http://localhost:3000`.

## Flux bàsic d'una partida

1. Un jugador crea una sala i obté un codi tipus `URBA-XXXX`.
2. La resta de jugadors s'uneixen amb el codi.
3. L'administrador configura el mapa (requalifica cel·les) i inicia la partida.
4. Durant cada ronda, els jugadors compren, construeixen i venen terrenys.
5. Al final de cada ronda s'apliquen taxes i ingressos.
6. Quan l'administrador acaba la partida, es mostra el rànquing final.
