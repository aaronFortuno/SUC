import {
  Cell,
  CellState,
  GameSession,
  Player,
  RoundHistory,
  TransferConcept,
  MoneyTransfer,
  CELL_VALUES,
  GRID_ROWS,
  GRID_COLS,
  MAX_PLAYERS,
  EMPTY_CELL_COST,
  BUILDING_COST,
  DEFAULT_ROUND_DURATION,
  PLAYER_COLORS,
} from './game-types';
import { v4 as uuidv4 } from 'uuid';

// Generate unique room code
export function generateRoomCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars?.charAt?.(Math.floor(Math.random() * (chars?.length ?? 1))) ?? 'X';
  }
  return `URBA-${code}`;
}

// Create initial map
export function createInitialMap(): Record<string, Cell> {
  const cells: Record<string, Cell> = {};
  
  for (let y = 0; y < GRID_ROWS; y++) {
    for (let x = 0; x < GRID_COLS; x++) {
      const key = `${x}-${y}`;
      cells[key] = {
        x,
        y,
        state: 'empty',
        owner: null,
        baseValue: CELL_VALUES['empty'] ?? 0,
        currentValue: CELL_VALUES['empty'] ?? 0,
      };
    }
  }
  
  // Add 2-3 random infrastructure cells
  const infraCount = 2 + Math.floor(Math.random() * 2);
  const usedPositions = new Set<string>();
  
  for (let i = 0; i < infraCount; i++) {
    let key: string;
    do {
      const x = Math.floor(Math.random() * GRID_COLS);
      const y = Math.floor(Math.random() * GRID_ROWS);
      key = `${x}-${y}`;
    } while (usedPositions?.has?.(key));
    
    usedPositions?.add?.(key);
    if (cells?.[key]) {
      cells[key].state = 'infrastructure';
      cells[key].baseValue = CELL_VALUES['infrastructure'] ?? 100;
      cells[key].currentValue = CELL_VALUES['infrastructure'] ?? 100;
    }
  }
  
  return cells;
}

// Create new game session
export function createGameSession(initialCapital: number = 1000): GameSession {
  return {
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
}

// Add player to session
export function addPlayer(
  session: GameSession,
  name: string,
  isAdmin: boolean = false
): Player | null {
  const playerCount = Object.keys(session?.players ?? {})?.length ?? 0;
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

// Get adjacent cells
function getAdjacentCells(x: number, y: number): string[] {
  const adjacent: string[] = [];
  const directions = [
    [-1, 0], [1, 0], [0, -1], [0, 1],
    [-1, -1], [-1, 1], [1, -1], [1, 1]
  ];
  
  for (const [dx, dy] of directions) {
    const nx = x + (dx ?? 0);
    const ny = y + (dy ?? 0);
    if (nx >= 0 && nx < GRID_COLS && ny >= 0 && ny < GRID_ROWS) {
      adjacent?.push?.(`${nx}-${ny}`);
    }
  }
  return adjacent;
}

// Calculate cell value based on neighbors
export function calculateCellValue(cell: Cell, cells: Record<string, Cell>): number {
  if (!cell) return 0;
  
  const baseValue = CELL_VALUES?.[cell?.state] ?? 0;
  if (baseValue === 0) return 0;
  
  const adjacent = getAdjacentCells(cell?.x ?? 0, cell?.y ?? 0);
  let buildingCount = 0;
  let emptyCount = 0;
  
  for (const key of adjacent) {
    const adjCell = cells?.[key];
    if (adjCell?.state === 'building') buildingCount++;
    if (adjCell?.state === 'empty') emptyCount++;
  }
  
  const multiplier = 1 + (0.10 * buildingCount) - (0.05 * emptyCount);
  return Math.max(0, Math.round(baseValue * Math.max(0.1, multiplier)));
}

// Update all cell valuations
export function updateAllValuations(session: GameSession): void {
  if (!session?.cells) return;
  
  const cellKeys = Object.keys(session?.cells ?? {});
  for (const key of cellKeys) {
    const cell = session?.cells?.[key];
    if (cell) {
      cell.currentValue = calculateCellValue(cell, session?.cells ?? {});
    }
  }
}

// Buy cell action
export function buyCell(
  session: GameSession,
  playerId: string,
  x: number,
  y: number
): { success: boolean; message: string } {
  const key = `${x}-${y}`;
  const cell = session?.cells?.[key];
  const player = session?.players?.[playerId];
  
  if (!cell || !player) {
    return { success: false, message: 'Casella o jugador no trobat' };
  }
  
  if (cell?.owner) {
    return { success: false, message: 'Aquesta casella ja té propietari' };
  }
  
  if (cell?.state === 'infrastructure') {
    return { success: false, message: 'No es pot comprar infraestructura' };
  }
  
  let cost = 0;
  if (cell?.state === 'empty') {
    cost = EMPTY_CELL_COST;
  } else if (cell?.state === 'buildable') {
    cost = cell?.currentValue ?? 50;
  } else {
    return { success: false, message: 'Tipus de casella no comprable' };
  }
  
  if ((player?.balance ?? 0) < cost) {
    return { success: false, message: `Saldo insuficient. Necessites ${cost} unitats` };
  }
  
  // Execute purchase
  player.balance -= cost;
  cell.owner = playerId;
  player?.properties?.push?.(key);
  
  // Empty cells remain empty when purchased - only admin can requalify to buildable
  
  return { success: true, message: `Casella comprada per ${cost} unitats` };
}

// Build on cell
export function buildOnCell(
  session: GameSession,
  playerId: string,
  x: number,
  y: number
): { success: boolean; message: string } {
  const key = `${x}-${y}`;
  const cell = session?.cells?.[key];
  const player = session?.players?.[playerId];
  
  if (!cell || !player) {
    return { success: false, message: 'Casella o jugador no trobat' };
  }
  
  if (cell?.owner !== playerId) {
    return { success: false, message: 'No ets el propietari d\'aquesta casella' };
  }
  
  if (cell?.state !== 'buildable') {
    return { success: false, message: 'Només es pot construir sobre terrenys urbanitzables' };
  }
  
  if ((player?.balance ?? 0) < BUILDING_COST) {
    return { success: false, message: `Saldo insuficient. Necessites ${BUILDING_COST} unitats` };
  }
  
  // Execute build
  player.balance -= BUILDING_COST;
  cell.state = 'building';
  cell.baseValue = CELL_VALUES['building'] ?? 150;
  cell.currentValue = calculateCellValue(cell, session?.cells ?? {});
  
  return { success: true, message: `Edifici construït per ${BUILDING_COST} unitats` };
}

// Sell cell
export function sellCell(
  session: GameSession,
  playerId: string,
  x: number,
  y: number
): { success: boolean; message: string } {
  const key = `${x}-${y}`;
  const cell = session?.cells?.[key];
  const player = session?.players?.[playerId];
  
  if (!cell || !player) {
    return { success: false, message: 'Casella o jugador no trobat' };
  }
  
  if (cell?.owner !== playerId) {
    return { success: false, message: 'No ets el propietari d\'aquesta casella' };
  }
  
  const price = cell?.currentValue ?? 0;
  
  // Execute sale
  player.balance += price;
  cell.owner = null;
  player.properties = player?.properties?.filter?.((p) => p !== key) ?? [];
  
  return { success: true, message: `Propietat venuda per ${price} unitats` };
}

// Admin edit cell
export function adminEditCell(
  session: GameSession,
  x: number,
  y: number,
  newState: CellState
): void {
  const key = `${x}-${y}`;
  const cell = session?.cells?.[key];
  
  if (!cell) return;
  
  // Only remove ownership if converting to infrastructure
  // Players keep ownership when admin requalifies between empty/buildable/building
  if (cell?.owner && newState === 'infrastructure') {
    const owner = session?.players?.[cell?.owner];
    if (owner) {
      owner.properties = owner?.properties?.filter?.((p) => p !== key) ?? [];
    }
    cell.owner = null;
  }
  
  cell.state = newState;
  cell.baseValue = CELL_VALUES?.[newState] ?? 0;
  cell.currentValue = calculateCellValue(cell, session?.cells ?? {});
}

// Calculate player fiscal preview
export function calculateFiscalPreview(
  session: GameSession,
  playerId: string
): { income: number; taxes: number; net: number } {
  const player = session?.players?.[playerId];
  if (!player) return { income: 0, taxes: 0, net: 0 };
  
  let totalValue = 0;
  let buildableTax = 0;
  let buildingTax = 0;
  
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
export function processEndOfRound(
  session: GameSession
): Record<string, RoundHistory> {
  const histories: Record<string, RoundHistory> = {};
  
  session.currentRound++;
  
  for (const playerId of Object.keys(session?.players ?? {})) {
    const player = session?.players?.[playerId];
    if (!player || player?.isAdmin) continue;
    
    const fiscal = calculateFiscalPreview(session, playerId);
    
    // Update balance
    player.balance += fiscal?.income ?? 0;
    player.balance -= fiscal?.taxes ?? 0;
    session.totalTaxesCollected += fiscal?.taxes ?? 0;
    
    // Check bankruptcy
    if (player?.balance < 0) {
      player.inBankruptcy = true;
    }
    
    // Count properties by type
    let emptyCount = 0;
    let buildableCount = 0;
    let buildingCount = 0;
    
    for (const key of (player?.properties ?? [])) {
      const cell = session?.cells?.[key];
      if (cell?.state === 'empty') emptyCount++;
      else if (cell?.state === 'buildable') buildableCount++;
      else if (cell?.state === 'building') buildingCount++;
    }
    
    histories[playerId] = {
      round: session?.currentRound ?? 1,
      emptyCount,
      buildableCount,
      buildingCount,
      income: fiscal?.income ?? 0,
      taxes: fiscal?.taxes ?? 0,
      balance: player?.balance ?? 0,
    };
  }
  
  // Reset timer
  session.timeRemaining = session?.config?.roundDuration ?? DEFAULT_ROUND_DURATION;
  
  return histories;
}

// Calculate final rankings
export function calculateRankings(session: GameSession): Array<{
  player: Player;
  totalWealth: number;
  propertyValue: number;
}> {
  const rankings: Array<{
    player: Player;
    totalWealth: number;
    propertyValue: number;
  }> = [];
  
  for (const playerId of Object.keys(session?.players ?? {})) {
    const player = session?.players?.[playerId];
    if (!player || player?.isAdmin) continue;
    
    let propertyValue = 0;
    for (const key of (player?.properties ?? [])) {
      const cell = session?.cells?.[key];
      propertyValue += cell?.currentValue ?? 0;
    }
    
    rankings?.push?.({
      player,
      totalWealth: (player?.balance ?? 0) + propertyValue,
      propertyValue,
    });
  }
  
  return rankings?.sort?.((a, b) => (b?.totalWealth ?? 0) - (a?.totalWealth ?? 0)) ?? [];
}

// Transfer money between players
export function transferMoney(
  session: GameSession,
  fromPlayerId: string,
  toPlayerId: string,
  amount: number,
  concept: TransferConcept
): { success: boolean; message: string } {
  const fromPlayer = session?.players?.[fromPlayerId];
  const toPlayer = session?.players?.[toPlayerId];
  
  if (!fromPlayer || !toPlayer) {
    return { success: false, message: 'Jugador no trobat' };
  }
  
  if (amount <= 0) {
    return { success: false, message: 'La quantitat ha de ser positiva' };
  }
  
  if ((fromPlayer?.balance ?? 0) < amount) {
    return { success: false, message: 'Saldo insuficient' };
  }
  
  // Execute transfer
  fromPlayer.balance -= amount;
  toPlayer.balance += amount;
  
  // Record transfer
  const transfer: MoneyTransfer = {
    id: uuidv4(),
    fromPlayerId,
    fromPlayerName: fromPlayer?.name ?? 'Desconegut',
    toPlayerId,
    toPlayerName: toPlayer?.name ?? 'Ajuntament',
    amount,
    concept,
    timestamp: Date.now(),
    isHandled: false,
  };

  session?.moneyTransfers?.push?.(transfer);
  
  const conceptLabels = {
    tramit_administratiu: 'Tràmit administratiu',
    llicencia_urbanisme: 'Llicència d\'urbanisme',
    altres_tramits: 'Altres tràmits',
  };
  
  return { 
    success: true, 
    message: `${amount} unitats enviades per ${conceptLabels[concept]}` 
  };
}

// Expropriate property (admin only)
export function expropriateProperty(
  session: GameSession,
  adminPlayerId: string,
  x: number,
  y: number,
  compensation: number
): { success: boolean; message: string } {
  const key = `${x}-${y}`;
  const cell = session?.cells?.[key];
  const admin = session?.players?.[adminPlayerId];
  
  if (!admin?.isAdmin) {
    return { success: false, message: 'No tens permisos d\'administrador' };
  }
  
  if (!cell) {
    return { success: false, message: 'Casella no trobada' };
  }
  
  if (!cell?.owner) {
    return { success: false, message: 'Aquesta casella no té propietari' };
  }
  
  const owner = session?.players?.[cell?.owner];
  if (!owner) {
    return { success: false, message: 'Propietari no trobat' };
  }
  
  if (compensation < 0) {
    return { success: false, message: 'La compensació ha de ser positiva o zero' };
  }
  
  // Execute expropriation
  owner.balance += compensation;
  owner.properties = owner?.properties?.filter?.((p) => p !== key) ?? [];
  cell.owner = null;
  cell.state = 'infrastructure';
  cell.baseValue = CELL_VALUES['infrastructure'] ?? 100;
  cell.currentValue = calculateCellValue(cell, session?.cells ?? {});
  
  // Record transfer
  const transfer: MoneyTransfer = {
    id: uuidv4(),
    fromPlayerId: adminPlayerId,
    fromPlayerName: admin?.name ?? 'Ajuntament',
    toPlayerId: owner?.id ?? '',
    toPlayerName: owner?.name ?? 'Desconegut',
    amount: compensation,
    concept: 'expropiacio',
    timestamp: Date.now(),
    cellKey: key,
    isHandled: true, // Expropriations are admin-initiated, so already "handled"
  };
  
  session?.moneyTransfers?.push?.(transfer);
  
  return { 
    success: true, 
    message: `Propietat expropiada. Compensació: ${compensation} unitats` 
  };
}
