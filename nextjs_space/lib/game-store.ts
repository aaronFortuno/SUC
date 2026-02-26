// In-memory game sessions store
import { GameSession, RoundHistory, Player, Cell, CellState, TransferConcept, MoneyTransfer, CELL_VALUES, GRID_ROWS, GRID_COLS, MAX_PLAYERS, DEFAULT_ROUND_DURATION, PLAYER_COLORS } from './game-types';
import { v4 as uuidv4 } from 'uuid';

// Global store for game sessions
const globalStore = global as typeof globalThis & {
  gameSessions?: Record<string, GameSession>;
  playerHistories?: Record<string, Record<string, RoundHistory[]>>;
  sessionTimers?: Record<string, NodeJS.Timeout>;
};

if (!globalStore?.gameSessions) {
  globalStore.gameSessions = {};
}

if (!globalStore?.playerHistories) {
  globalStore.playerHistories = {};
}

if (!globalStore?.sessionTimers) {
  globalStore.sessionTimers = {};
}

export const gameSessions = globalStore?.gameSessions ?? {};
export const playerHistories = globalStore?.playerHistories ?? {};
export const sessionTimers = globalStore?.sessionTimers ?? {};

// Generate unique room code
export function generateRoomCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars?.charAt?.(Math.floor(Math.random() * (chars?.length ?? 1))) ?? 'X';
  }
  return `URBA-${code}`;
}

// Get adjacent cells
function getAdjacentCells(x: number, y: number, gridCols: number = GRID_COLS, gridRows: number = GRID_ROWS): string[] {
  const adjacent: string[] = [];
  const directions = [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
  for (const [dx, dy] of directions) {
    const nx = x + (dx ?? 0), ny = y + (dy ?? 0);
    if (nx >= 0 && nx < gridCols && ny >= 0 && ny < gridRows) {
      adjacent?.push?.(`${nx}-${ny}`);
    }
  }
  return adjacent;
}

// Calculate cell value
export function calculateCellValue(cell: Cell, cells: Record<string, Cell>, gridCols: number = GRID_COLS, gridRows: number = GRID_ROWS): number {
  const baseValue = CELL_VALUES?.[cell?.state] ?? 0;
  if (baseValue === 0) return 0;
  const adjacent = getAdjacentCells(cell?.x ?? 0, cell?.y ?? 0, gridCols, gridRows);
  let buildingCount = 0, emptyCount = 0;
  for (const key of adjacent) {
    if (cells?.[key]?.state === 'building') buildingCount++;
    if (cells?.[key]?.state === 'empty') emptyCount++;
  }
  const multiplier = 1 + (0.10 * buildingCount) - (0.05 * emptyCount);
  return Math.max(0, Math.round(baseValue * Math.max(0.1, multiplier)));
}

// Update all valuations
export function updateAllValuations(session: GameSession): void {
  if (!session?.cells) return;
  const gridCols = session?.config?.gridCols ?? GRID_COLS;
  const gridRows = session?.config?.gridRows ?? GRID_ROWS;
  for (const key of Object.keys(session?.cells ?? {})) {
    const cell = session?.cells?.[key];
    if (cell) {
      cell.currentValue = calculateCellValue(cell, session?.cells ?? {}, gridCols, gridRows);
    }
  }
}

// Create initial map
export function createInitialMap(gridRows: number = GRID_ROWS, gridCols: number = GRID_COLS): Record<string, Cell> {
  const cells: Record<string, Cell> = {};
  for (let y = 0; y < gridRows; y++) {
    for (let x = 0; x < gridCols; x++) {
      const key = `${x}-${y}`;
      cells[key] = {
        x, y,
        state: 'empty',
        owner: null,
        baseValue: CELL_VALUES?.['empty'] ?? 0,
        currentValue: CELL_VALUES?.['empty'] ?? 0,
      };
    }
  }
  // Add random infrastructure
  const infraCount = 2 + Math.floor(Math.random() * 2);
  const used = new Set<string>();
  for (let i = 0; i < infraCount; i++) {
    let key: string;
    do {
      const x = Math.floor(Math.random() * gridCols);
      const y = Math.floor(Math.random() * gridRows);
      key = `${x}-${y}`;
    } while (used?.has?.(key));
    used?.add?.(key);
    if (cells?.[key]) {
      cells[key].state = 'infrastructure';
      cells[key].baseValue = CELL_VALUES?.['infrastructure'] ?? 100;
      cells[key].currentValue = CELL_VALUES?.['infrastructure'] ?? 100;
    }
  }
  return cells;
}

// Create new session
export function createGameSession(initialCapital: number = 1000): GameSession {
  const session: GameSession = {
    id: uuidv4(),
    code: generateRoomCode(),
    players: {},
    cells: createInitialMap(),
    config: {
      roundDuration: DEFAULT_ROUND_DURATION,
      initialCapital,
      taxBuildable: 3,
      taxBuilding: 5,
      incomeRate: 7,
      gridRows: GRID_ROWS,
      gridCols: GRID_COLS,
    },
    currentRound: 0,
    timeRemaining: DEFAULT_ROUND_DURATION,
    isPaused: true,
    isStarted: false,
    isEnded: false,
    totalTaxesCollected: 0,
    moneyTransfers: [],
    createdAt: new Date(),
  };
  gameSessions[session?.id ?? ''] = session;
  return session;
}

// Get session by code
export function getSession(code: string): GameSession | undefined {
  return Object.values(gameSessions ?? {})?.find?.(s => s?.code === code);
}

export function getSessionById(id: string): GameSession | undefined {
  return gameSessions?.[id];
}

// Add player
export function addPlayer(session: GameSession, name: string, isAdmin: boolean = false): Player | null {
  const playerCount = Object.values(session?.players ?? {})?.filter?.(p => !p?.isAdmin)?.length ?? 0;
  if (playerCount >= MAX_PLAYERS && !isAdmin) return null;
  
  const playerId = uuidv4();
  const colorIndex = playerCount % (PLAYER_COLORS?.length ?? 4);
  
  const player: Player = {
    id: playerId,
    name,
    color: PLAYER_COLORS?.[colorIndex] ?? '#EF4444',
    balance: session?.config?.initialCapital ?? 1000,
    isAdmin,
    properties: [],
    isConnected: true,
    inBankruptcy: false,
  };
  
  if (session?.players) {
    session.players[playerId] = player;
  }
  return player;
}

// Calculate fiscal preview
export function calculateFiscalPreview(session: GameSession, playerId: string): { income: number; taxes: number; net: number } {
  const player = session?.players?.[playerId];
  if (!player) return { income: 0, taxes: 0, net: 0 };
  
  let totalValue = 0, buildableTax = 0, buildingTax = 0;
  for (const key of (player?.properties ?? [])) {
    const cell = session?.cells?.[key];
    if (!cell) continue;
    totalValue += cell?.currentValue ?? 0;
    if (cell?.state === 'buildable') {
      buildableTax += (cell?.currentValue ?? 0) * ((session?.config?.taxBuildable ?? 3) / 100);
    } else if (cell?.state === 'building') {
      buildingTax += (cell?.currentValue ?? 0) * ((session?.config?.taxBuilding ?? 5) / 100);
    }
  }
  const income = Math.round(totalValue * ((session?.config?.incomeRate ?? 7) / 100));
  const taxes = Math.round(buildableTax + buildingTax);
  return { income, taxes, net: income - taxes };
}

// Process end of round
export function processEndOfRound(session: GameSession): Record<string, RoundHistory> {
  const histories: Record<string, RoundHistory> = {};
  session.currentRound++;
  
  for (const playerId of Object.keys(session?.players ?? {})) {
    const player = session?.players?.[playerId];
    if (!player || player?.isAdmin) continue;
    
    const fiscal = calculateFiscalPreview(session, playerId);
    player.balance += fiscal?.income ?? 0;
    player.balance -= fiscal?.taxes ?? 0;
    session.totalTaxesCollected += fiscal?.taxes ?? 0;
    
    if (player?.balance < 0) player.inBankruptcy = true;
    
    let buildableCount = 0, buildingCount = 0;
    for (const key of (player?.properties ?? [])) {
      const cell = session?.cells?.[key];
      if (cell?.state === 'buildable') buildableCount++;
      else if (cell?.state === 'building') buildingCount++;
    }
    
    histories[playerId] = {
      round: session?.currentRound ?? 1,
      emptyCount: 0,
      buildableCount,
      buildingCount,
      income: fiscal?.income ?? 0,
      taxes: fiscal?.taxes ?? 0,
      balance: player?.balance ?? 0,
    };
  }
  
  // Store histories
  if (!playerHistories?.[session?.id ?? '']) {
    playerHistories[session?.id ?? ''] = {};
  }
  for (const [pid, h] of Object.entries(histories ?? {})) {
    if (!playerHistories?.[session?.id ?? '']?.[pid]) {
      playerHistories[session?.id ?? ''][pid] = [];
    }
    playerHistories[session?.id ?? ''][pid]?.push?.(h);
  }
  
  session.timeRemaining = session?.config?.roundDuration ?? DEFAULT_ROUND_DURATION;
  return histories;
}

// Get player history
export function getPlayerHistory(sessionId: string, playerId: string): RoundHistory[] {
  return playerHistories?.[sessionId]?.[playerId] ?? [];
}

// Game timer management
export function startGameTimer(sessionId: string): void {
  stopGameTimer(sessionId);
  
  sessionTimers[sessionId] = setInterval(() => {
    const session = gameSessions?.[sessionId];
    if (!session || session?.isPaused || session?.isEnded) return;
    
    session.timeRemaining--;
    
    // Update valuations every 30 seconds
    if ((session?.timeRemaining ?? 0) % 30 === 0) {
      updateAllValuations(session);
    }
    
    if ((session?.timeRemaining ?? 0) <= 0) {
      processEndOfRound(session);
    }
  }, 1000);
}

export function stopGameTimer(sessionId: string): void {
  if (sessionTimers?.[sessionId]) {
    clearInterval(sessionTimers[sessionId]);
    delete sessionTimers[sessionId];
  }
}

// Re-export money transfer functions from game-logic
export { transferMoney, expropriateProperty } from './game-logic';
