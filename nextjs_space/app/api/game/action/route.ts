import { NextResponse } from 'next/server';
import { getSession, calculateCellValue, startGameTimer, stopGameTimer, createInitialMap, processEndOfRound, updateAllValuations, playerHistories } from '@/lib/game-store';
import { CELL_VALUES, EMPTY_CELL_COST, BUILDING_COST, CellState, GRID_ROWS, GRID_COLS } from '@/lib/game-types';

export async function POST(request: Request) {
  try {
    const body = await request?.json?.();
    const { code, playerId, action, data } = body ?? {};
    
    if (!code || !playerId || !action) {
      return NextResponse?.json?.({ error: 'Parametres requerits' }, { status: 400 });
    }
    
    const session = getSession(code?.toUpperCase?.());
    if (!session) {
      return NextResponse?.json?.({ error: 'Sala no trobada' }, { status: 404 });
    }
    
    const player = session?.players?.[playerId];
    if (!player) {
      return NextResponse?.json?.({ error: 'Jugador no trobat' }, { status: 404 });
    }
    
    let message = '';
    let success = true;
    
    switch (action) {
      case 'buy-cell': {
        if (session?.isPaused) {
          return NextResponse?.json?.({ error: 'Partida pausada', success: false });
        }
        const { x, y } = data ?? {};
        const key = `${x}-${y}`;
        const cell = session?.cells?.[key];
        
        if (!cell) {
          return NextResponse?.json?.({ error: 'Casella no trobada', success: false });
        }
        if (cell?.owner) {
          return NextResponse?.json?.({ error: 'Casella ja te propietari', success: false });
        }
        if (cell?.state === 'infrastructure') {
          return NextResponse?.json?.({ error: 'No es pot comprar infraestructura', success: false });
        }
        
        const cost = cell?.state === 'empty' ? EMPTY_CELL_COST : (cell?.currentValue ?? 50);
        if ((player?.balance ?? 0) < cost) {
          return NextResponse?.json?.({ error: `Saldo insuficient. Necessites ${cost} unitats`, success: false });
        }
        
        player.balance -= cost;
        cell.owner = playerId;
        player?.properties?.push?.(key);
        // Empty cells remain empty when purchased - only admin can requalify to buildable
        message = `Casella comprada per ${cost} unitats`;
        break;
      }
      
      case 'build-building': {
        if (session?.isPaused) {
          return NextResponse?.json?.({ error: 'Partida pausada', success: false });
        }
        const { x, y } = data ?? {};
        const key = `${x}-${y}`;
        const cell = session?.cells?.[key];
        
        if (!cell || cell?.owner !== playerId || cell?.state !== 'buildable') {
          return NextResponse?.json?.({ error: 'Construccio no valida', success: false });
        }
        if ((player?.balance ?? 0) < BUILDING_COST) {
          return NextResponse?.json?.({ error: `Saldo insuficient. Necessites ${BUILDING_COST} unitats`, success: false });
        }
        
        player.balance -= BUILDING_COST;
        cell.state = 'building';
        cell.baseValue = CELL_VALUES?.['building'] ?? 150;
        cell.currentValue = calculateCellValue(cell, session?.cells ?? {}, session?.config?.gridCols ?? GRID_COLS, session?.config?.gridRows ?? GRID_ROWS);
        message = `Edifici construit per ${BUILDING_COST} unitats`;
        break;
      }
      
      case 'sell-cell': {
        if (session?.isPaused) {
          return NextResponse?.json?.({ error: 'Partida pausada', success: false });
        }
        const { x, y } = data ?? {};
        const key = `${x}-${y}`;
        const cell = session?.cells?.[key];
        
        if (!cell || cell?.owner !== playerId) {
          return NextResponse?.json?.({ error: 'Venda no valida', success: false });
        }
        
        const price = cell?.currentValue ?? 0;
        player.balance += price;
        cell.owner = null;
        player.properties = player?.properties?.filter?.((p: string) => p !== key) ?? [];
        message = `Propietat venuda per ${price} unitats`;
        break;
      }
      
      case 'admin-edit-cell': {
        if (!player?.isAdmin) {
          return NextResponse?.json?.({ error: 'No tens permisos', success: false });
        }
        const { x, y, newState } = data ?? {};
        const key = `${x}-${y}`;
        const cell = session?.cells?.[key];
        
        if (!cell) {
          return NextResponse?.json?.({ error: 'Casella no trobada', success: false });
        }
        
        // Only remove ownership if converting to infrastructure
        // Players keep ownership when admin requalifies between empty/buildable/building
        if (cell?.owner && newState === 'infrastructure') {
          const owner = session?.players?.[cell?.owner];
          if (owner) {
            owner.properties = owner?.properties?.filter?.((p: string) => p !== key) ?? [];
          }
          cell.owner = null;
        }
        
        cell.state = newState as CellState;
        cell.baseValue = CELL_VALUES?.[newState as CellState] ?? 0;
        cell.currentValue = calculateCellValue(cell, session?.cells ?? {}, session?.config?.gridCols ?? GRID_COLS, session?.config?.gridRows ?? GRID_ROWS);
        message = 'Casella editada';
        break;
      }
      
      case 'transfer-money': {
        if (session?.isPaused) {
          return NextResponse?.json?.({ error: 'Partida pausada', success: false });
        }
        const { toPlayerId, amount, concept } = data ?? {};
        
        const fromPlayer = session?.players?.[playerId];
        const toPlayer = session?.players?.[toPlayerId];
        
        if (!fromPlayer || !toPlayer) {
          return NextResponse?.json?.({ error: 'Jugador no trobat', success: false });
        }
        
        if (amount <= 0) {
          return NextResponse?.json?.({ error: 'La quantitat ha de ser positiva', success: false });
        }
        
        if ((fromPlayer?.balance ?? 0) < amount) {
          return NextResponse?.json?.({ error: 'Saldo insuficient', success: false });
        }
        
        fromPlayer.balance -= amount;
        toPlayer.balance += amount;
        
        const { v4: uuidv4 } = await import('uuid');
        const transfer = {
          id: uuidv4(),
          fromPlayerId: playerId,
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
        } as Record<string, string>;
        
        message = `${amount} unitats enviades per ${conceptLabels[concept] ?? concept}`;
        break;
      }
      
      case 'expropriate-property': {
        if (!player?.isAdmin) {
          return NextResponse?.json?.({ error: 'No tens permisos', success: false });
        }
        const { x, y, compensation } = data ?? {};
        const key = `${x}-${y}`;
        const cell = session?.cells?.[key];
        
        if (!cell) {
          return NextResponse?.json?.({ error: 'Casella no trobada', success: false });
        }
        
        if (!cell?.owner) {
          return NextResponse?.json?.({ error: 'Aquesta casella no té propietari', success: false });
        }
        
        const owner = session?.players?.[cell?.owner];
        if (!owner) {
          return NextResponse?.json?.({ error: 'Propietari no trobat', success: false });
        }
        
        if (compensation < 0) {
          return NextResponse?.json?.({ error: 'La compensació ha de ser positiva o zero', success: false });
        }
        
        owner.balance += compensation;
        owner.properties = owner?.properties?.filter?.((p: string) => p !== key) ?? [];
        cell.owner = null;
        cell.state = 'infrastructure';
        cell.baseValue = CELL_VALUES?.['infrastructure'] ?? 100;
        cell.currentValue = calculateCellValue(cell, session?.cells ?? {});
        
        const { v4: uuidv4 } = await import('uuid');
        const transfer = {
          id: uuidv4(),
          fromPlayerId: playerId,
          fromPlayerName: player?.name ?? 'Ajuntament',
          toPlayerId: owner?.id ?? '',
          toPlayerName: owner?.name ?? 'Desconegut',
          amount: compensation,
          concept: 'expropiacio' as const,
          timestamp: Date.now(),
          cellKey: key,
          isHandled: true, // Expropriations are admin-initiated, so already "handled"
        };
        
        session?.moneyTransfers?.push?.(transfer);
        
        message = `Propietat expropiada. Compensació: ${compensation} unitats`;
        break;
      }
      
      case 'mark-transfer-handled': {
        if (!player?.isAdmin) {
          return NextResponse?.json?.({ error: 'No tens permisos', success: false });
        }
        const { transferId } = data ?? {};
        const transfer = session?.moneyTransfers?.find?.((t) => t?.id === transferId);
        if (!transfer) {
          return NextResponse?.json?.({ error: 'Transferència no trobada', success: false });
        }
        transfer.isHandled = true;
        message = 'Transferència marcada com a gestionada';
        break;
      }

      case 'update-config': {
        if (!player?.isAdmin) {
          return NextResponse?.json?.({ error: 'No tens permisos', success: false });
        }
        const { config } = data ?? {};
        Object.assign(session?.config ?? {}, config ?? {});
        message = 'Configuracio actualitzada';
        break;
      }
      
      case 'game-control': {
        if (!player?.isAdmin) {
          return NextResponse?.json?.({ error: 'No tens permisos', success: false });
        }
        const { controlAction } = data ?? {};
        
        if (controlAction === 'start' || controlAction === 'resume') {
          session.isPaused = false;
          session.isStarted = true;
          startGameTimer(session?.id ?? '');
          message = 'Partida iniciada';
        } else if (controlAction === 'pause') {
          session.isPaused = true;
          stopGameTimer(session?.id ?? '');
          message = 'Partida pausada';
        } else if (controlAction === 'reset') {
          stopGameTimer(session?.id ?? '');
          session.cells = createInitialMap(session?.config?.gridRows ?? GRID_ROWS, session?.config?.gridCols ?? GRID_COLS);
          session.currentRound = 0;
          session.timeRemaining = session?.config?.roundDuration ?? 240;
          session.isPaused = true;
          session.isStarted = false;
          session.isEnded = false;
          session.totalTaxesCollected = 0;
          for (const pid of Object.keys(session?.players ?? {})) {
            const p = session?.players?.[pid];
            if (p && !p?.isAdmin) {
              p.balance = session?.config?.initialCapital ?? 1000;
              p.properties = [];
              p.inBankruptcy = false;
            }
          }
          if (playerHistories?.[session?.id ?? '']) {
            playerHistories[session?.id ?? ''] = {};
          }
          message = 'Partida reiniciada';
        } else if (controlAction === 'end') {
          session.isEnded = true;
          session.isPaused = true;
          stopGameTimer(session?.id ?? '');
          message = 'Partida finalitzada';
        }
        break;
      }
      
      default:
        return NextResponse?.json?.({ error: 'Accio desconeguda', success: false });
    }
    
    // Update valuations after any action
    updateAllValuations(session);
    
    return NextResponse?.json?.({
      success,
      message,
      session: {
        id: session?.id,
        code: session?.code,
        players: session?.players,
        cells: session?.cells,
        config: session?.config,
        currentRound: session?.currentRound,
        timeRemaining: session?.timeRemaining,
        isPaused: session?.isPaused,
        isStarted: session?.isStarted,
        isEnded: session?.isEnded,
        totalTaxesCollected: session?.totalTaxesCollected,
        moneyTransfers: session?.moneyTransfers ?? [],
      },
    });
  } catch (error) {
    console.error('Action error:', error);
    return NextResponse?.json?.({ error: 'Error intern', success: false }, { status: 500 });
  }
}
