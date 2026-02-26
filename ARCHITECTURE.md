# Arquitectura del projecte — SUC

## Estructura de carpetes

```
SUC/
└── nextjs_space/               # Aplicació Next.js
    ├── app/                    # Pàgines i rutes API (App Router)
    │   ├── page.tsx            # Pàgina d'inici (crear / unir-se a sala)
    │   ├── layout.tsx          # Layout arrel (metadades, tema global)
    │   ├── globals.css         # Estils globals
    │   └── api/game/           # API REST del joc
    │       ├── create/         # POST — crear una nova sessió de joc
    │       ├── join/           # POST — unir-se a una sessió existent
    │       ├── action/         # POST — executar accions de joc
    │       └── state/          # GET  — obtenir l'estat actual de la sessió
    │
    ├── components/             # Components React
    │   ├── game/               # Components específics del joc
    │   │   ├── game-map.tsx            # Quadrícula interactiva 15×20
    │   │   ├── admin-panel.tsx         # Panell de control de l'administrador
    │   │   ├── player-sidebar.tsx      # Barra lateral del jugador (balanç, propietats, fiscal)
    │   │   ├── final-rankings.tsx      # Pantalla de rànquing final
    │   │   ├── history-chart.tsx       # Gràfic d'evolució de balanç per ronda
    │   │   ├── money-transfer-dialog.tsx  # Diàleg de transferència (mecànica de corrupció)
    │   │   └── notifications.tsx       # Sistema de notificacions toast
    │   └── ui/                 # Biblioteca de components Shadcn/ui (Radix UI)
    │
    ├── contexts/
    │   └── game-context.tsx    # Context React: estat global i mètodes d'acció
    │
    ├── hooks/
    │   └── use-toast.ts        # Hook personalitzat per a notificacions
    │
    ├── lib/                    # Lògica de negoci del servidor
    │   ├── game-types.ts       # Definicions de tipus TypeScript
    │   ├── game-store.ts       # Emmagatzematge en memòria i gestió de sessions
    │   └── game-logic.ts       # Regles del joc, càlculs de valoració i fiscal
    │
    └── public/                 # Arxius estàtics
        ├── favicon.svg
        └── og-image.png
```

## Flux de dades

```
Client (navegador)
  └─ GameContext (contexts/game-context.tsx)
       ├─ Polling cada 1s → GET /api/game/state
       └─ Accions del jugador → POST /api/game/action

Servidor (Next.js API Routes)
  └─ game-store.ts  ←→  game-logic.ts
       └─ Emmagatzematge en memòria global de Node.js (sense base de dades)
```

L'estat de la partida viu en memòria al servidor. El client l'obté per polling REST cada segon. No hi ha WebSocket actiu.

## Capes principals

### Pàgines (`app/`)

| Arxiu | Funció |
|---|---|
| `page.tsx` | Pantalla d'inici: crear sala o unir-s'hi, configurar nom i capital inicial |
| `game/[code]/page.tsx` | Sala de joc: mapa + panell lateral (admin o jugador) + rànquing final |
| `layout.tsx` | Layout global, metadades SEO/OG, tema fosc |

### API (`app/api/game/`)

| Ruta | Mètode | Funció |
|---|---|---|
| `/create` | POST | Crea una sessió nova amb codi `URBA-XXXX`, inicialitza la quadrícula |
| `/join` | POST | Afegeix un jugador a una sessió existent (màx. 8 jugadors) |
| `/action` | POST | Executa accions: comprar, construir, vendre, requalificar, expropiar, transferir, controlar partida |
| `/state` | GET | Retorna l'estat complet de la sessió i l'historial del jugador |

### Lògica de joc (`lib/`)

| Arxiu | Responsabilitat |
|---|---|
| `game-types.ts` | Tipus: `Cell`, `Player`, `GameSession`, `GameConfig`, `CellState`, constants de joc |
| `game-store.ts` | CRUD de sessions en memòria, gestió de temporitzadors de ronda, historial per jugador |
| `game-logic.ts` | Algorismes: valoració de cel·les per veïns, sistema fiscal, accions de compra/venda/construcció/expropiació, rànquing final |

### Estat global del client (`contexts/`)

`GameContext` centralitza tot l'estat del client:
- Sessió actual i jugador actiu
- Polling automàtic de l'estat
- Mètodes per a totes les accions de joc
- Persistència de `sessionCode` i `playerId` a localStorage
- Sistema de notificacions

### Components de joc (`components/game/`)

| Component | Funció |
|---|---|
| `game-map.tsx` | Quadrícula de dimensions configurables; clic sobre una cel·la obre el modal d'acció (comprar/construir/vendre) |
| `admin-panel.tsx` | 6 pestanyes: Controls de partida, Pinzell de requalificació, Configuració fiscal+tauler, Estadístiques, Transferències, Expropiació |
| `player-sidebar.tsx` | Balanç del jugador, llistat de propietats, previsió fiscal (ingressos / taxes / net), historial |
| `money-transfer-dialog.tsx` | Transferència de diners cap a l'administrador (simulació de corrupció: tràmits, llicències) |
| `final-rankings.tsx` | Podi final amb rànquing per patrimoni total, taxes recaptades i resum de rondes |
| `history-chart.tsx` | Gràfic Chart.js de l'evolució del balanç ronda a ronda |
| `notifications.tsx` | Toast d'èxit / error / info / avís amb auto-tancament als 4 segons |

## Tipus principals (`lib/game-types.ts`)

```typescript
type CellState = 'empty' | 'buildable' | 'building' | 'infrastructure'

interface Cell {
  x: number; y: number
  state: CellState
  owner: string | null
  baseValue: number; currentValue: number
}

interface Player {
  id: string; name: string; color: string
  balance: number; isAdmin: boolean
  properties: string[]; inBankruptcy: boolean
}

interface GameSession {
  code: string           // Format: URBA-XXXX
  players: Player[]
  cells: Cell[][]        // Quadrícula de dimensions configurables
  config: GameConfig
  currentRound: number
  isPaused: boolean; isStarted: boolean; isEnded: boolean
  moneyTransfers: MoneyTransfer[]
}

interface GameConfig {
  roundDuration: number  // Defecte: 240 s
  initialCapital: number
  taxBuildable: number   // Defecte: 3%
  taxBuilding: number    // Defecte: 5%
  incomeRate: number     // Defecte: 7%
  gridRows: number       // Defecte: 15 (rang: 5–30)
  gridCols: number       // Defecte: 20 (rang: 5–40)
}

interface MoneyTransfer {
  id: string
  fromPlayerId: string; fromPlayerName: string
  toPlayerId: string;   toPlayerName: string
  amount: number
  concept: 'tramit_administratiu' | 'llicencia_urbanisme' | 'altres_tramits' | 'expropiacio'
  timestamp: number
  isHandled: boolean     // Si l'admin ha revisat/gestionat la transferència
  cellKey?: string       // Per a expropiacions
}
```

## Mecàniques clau

**Valoració dinàmica de cel·les**
```
valor = baseValue × (1 + 0.10 × edificis_veïns - 0.05 × buides_veïnes)
```

**Sistema fiscal (per ronda)**
```
ingressos   = 7% del valor total de propietats
taxes       = 3% per cel·la edificable + 5% per edifici
net ronda   = ingressos - taxes
```

**Límits**
- Màxim 8 jugadors per sala (1 admin + 7 jugadors)
- Quadrícula per defecte: 15 files × 20 columnes; configurable des del panell admin
- Cost compra cel·la buida: 10 unitats
- Cost construcció: 100 unitats
- Durada de ronda per defecte: 240 segons

## Tecnologies

| Capa | Tecnologia |
|---|---|
| Framework | Next.js 14 (App Router) |
| Llenguatge | TypeScript 5 |
| Estils | Tailwind CSS 3 + Shadcn/ui + Radix UI |
| Animacions | Framer Motion |
| Gràfics | Chart.js |
| Estat client | React Context API + localStorage |
| Estat servidor | Memòria global de Node.js (sense BD) |
| Gestió de paquets | Yarn |
