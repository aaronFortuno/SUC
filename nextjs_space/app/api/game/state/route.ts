import { NextResponse, NextRequest } from 'next/server';
import { getSession, getPlayerHistory } from '@/lib/game-store';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request?.url ?? '');
    const code = searchParams?.get?.('code');
    const playerId = searchParams?.get?.('playerId');
    
    if (!code) {
      return NextResponse?.json?.({ error: 'Codi requerit' }, { status: 400 });
    }
    
    const session = getSession(code?.toUpperCase?.());
    
    if (!session) {
      return NextResponse?.json?.({ error: 'Sala no trobada' }, { status: 404 });
    }
    
    const history = playerId ? getPlayerHistory(session?.id ?? '', playerId) : [];
    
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
        moneyTransfers: session?.moneyTransfers ?? [],
      },
      history,
    });
  } catch (error) {
    console.error('Get state error:', error);
    return NextResponse?.json?.({ error: 'Error intern' }, { status: 500 });
  }
}
