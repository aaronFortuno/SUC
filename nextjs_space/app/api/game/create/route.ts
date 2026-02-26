import { NextResponse } from 'next/server';
import { createGameSession, addPlayer } from '@/lib/game-store';

export async function POST(request: Request) {
  try {
    const body = await request?.json?.();
    const { playerName, initialCapital } = body ?? {};
    
    if (!playerName?.trim?.()) {
      return NextResponse?.json?.({ error: 'Nom requerit' }, { status: 400 });
    }
    
    const session = createGameSession(initialCapital ?? 1000);
    const player = addPlayer(session, playerName?.trim?.(), true); // isAdmin
    
    if (!player) {
      return NextResponse?.json?.({ error: 'Error creant jugador' }, { status: 500 });
    }
    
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
    });
  } catch (error) {
    console.error('Create game error:', error);
    return NextResponse?.json?.({ error: 'Error intern' }, { status: 500 });
  }
}
