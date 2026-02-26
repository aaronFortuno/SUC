import { NextResponse } from 'next/server';
import { getSession, addPlayer, getPlayerHistory } from '@/lib/game-store';
import { MAX_PLAYERS } from '@/lib/game-types';

export async function POST(request: Request) {
  try {
    const body = await request?.json?.();
    const { code, playerName } = body ?? {};
    
    if (!code?.trim?.() || !playerName?.trim?.()) {
      return NextResponse?.json?.({ error: 'Codi i nom requerits' }, { status: 400 });
    }
    
    const session = getSession(code?.trim?.()?.toUpperCase?.());
    
    if (!session) {
      return NextResponse?.json?.({ error: 'Sala no trobada' }, { status: 404 });
    }
    
    const playerCount = Object.values(session?.players ?? {})?.filter?.(p => !p?.isAdmin)?.length ?? 0;
    if (playerCount >= MAX_PLAYERS) {
      return NextResponse?.json?.({ error: `Sala plena (màxim ${MAX_PLAYERS} jugadors)` }, { status: 400 });
    }
    
    const player = addPlayer(session, playerName?.trim?.(), false);
    
    if (!player) {
      return NextResponse?.json?.({ error: 'Error afegint jugador' }, { status: 500 });
    }
    
    const history = getPlayerHistory(session?.id ?? '', player?.id ?? '');
    
    return NextResponse?.json?.({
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
      },
      playerId: player?.id,
      history,
    });
  } catch (error) {
    console.error('Join game error:', error);
    return NextResponse?.json?.({ error: 'Error intern' }, { status: 500 });
  }
}
