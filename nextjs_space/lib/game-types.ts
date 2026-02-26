// Game Types for Urban Simulation

export type CellState = 'empty' | 'buildable' | 'building' | 'infrastructure';

export interface Cell {
  x: number;
  y: number;
  state: CellState;
  owner: string | null; // playerId
  baseValue: number;
  currentValue: number;
}

export interface Player {
  id: string;
  name: string;
  color: string;
  balance: number;
  isAdmin: boolean;
  properties: string[]; // cell keys "x-y"
  isConnected: boolean;
  inBankruptcy: boolean;
}

export interface RoundHistory {
  round: number;
  emptyCount: number;
  buildableCount: number;
  buildingCount: number;
  income: number;
  taxes: number;
  balance: number;
}

export interface GameConfig {
  roundDuration: number; // seconds
  initialCapital: number;
  taxBuildable: number; // percentage
  taxBuilding: number; // percentage
  incomeRate: number; // percentage
  gridRows: number;
  gridCols: number;
}

export interface GameSession {
  id: string;
  code: string;
  players: Record<string, Player>;
  cells: Record<string, Cell>; // key: "x-y"
  config: GameConfig;
  currentRound: number;
  timeRemaining: number; // seconds
  isPaused: boolean;
  isStarted: boolean;
  isEnded: boolean;
  totalTaxesCollected: number;
  moneyTransfers: MoneyTransfer[]; // Track all money transfers
  createdAt: Date;
}

export interface Notification {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
  timestamp: number;
}

export type TransferConcept = 
  | 'tramit_administratiu'
  | 'llicencia_urbanisme'
  | 'altres_tramits';

export interface MoneyTransfer {
  id: string;
  fromPlayerId: string;
  fromPlayerName: string;
  toPlayerId: string;
  toPlayerName: string;
  amount: number;
  concept: TransferConcept | 'expropiacio';
  timestamp: number;
  cellKey?: string; // For expropriations
  isHandled: boolean; // Whether admin has reviewed/acted on this transfer
}

// Cell values
export const CELL_VALUES: Record<CellState, number> = {
  empty: 0,
  buildable: 50,
  building: 150,
  infrastructure: 100,
};

export const CELL_COLORS: Record<CellState, string> = {
  empty: '#E5E7EB', // gray-200
  buildable: '#FCD34D', // yellow-300
  building: '#FB923C', // orange-400
  infrastructure: '#60A5FA', // blue-400
};

export const PLAYER_COLORS = [
  '#EF4444', // red
  '#22C55E', // green
  '#8B5CF6', // violet
  '#EC4899', // pink
  '#F97316', // orange
  '#06B6D4', // cyan
  '#EAB308', // yellow
  '#14B8A6', // teal
];

export const EMPTY_CELL_COST = 10;
export const BUILDING_COST = 100;
export const GRID_ROWS = 15;
export const GRID_COLS = 20;
export const MAX_PLAYERS = 8;
export const DEFAULT_ROUND_DURATION = 240; // 4 minutes
export const VALUATION_INTERVAL = 30; // seconds
