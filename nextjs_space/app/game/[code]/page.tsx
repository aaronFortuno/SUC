'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { GameProvider, useGame } from '@/contexts/game-context';
import GameMap from '@/components/game/game-map';
import PlayerSidebar from '@/components/game/player-sidebar';
import AdminPanel from '@/components/game/admin-panel';
import Notifications from '@/components/game/notifications';
import FinalRankings from '@/components/game/final-rankings';
import { CellState } from '@/lib/game-types';
import { Loader2, Copy, Check } from 'lucide-react';

function GameContent() {
  const params = useParams();
  const router = useRouter();
  const { session, currentPlayer, refreshState } = useGame();
  const [brushState, setBrushState] = useState<CellState | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [copied, setCopied] = useState(false);

  const code = (params?.code as string) ?? '';
  const isAdmin = currentPlayer?.isAdmin ?? false;

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Check for existing session or redirect
  useEffect(() => {
    if (!isMounted) return;
    
    const storedCode = typeof window !== 'undefined' ? localStorage?.getItem?.('sessionCode') : null;
    
    if (!session && storedCode !== code) {
      // Need to join through home page
      router?.push?.('/');
    } else if (!session && storedCode === code) {
      // Try to refresh state
      refreshState();
    }
  }, [isMounted, session, code, router, refreshState]);

  const handleBrushChange = useCallback((state: CellState | null) => {
    setBrushState(state);
  }, []);

  const handleCopyCode = () => {
    navigator?.clipboard?.writeText?.(session?.code ?? '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isMounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
      </div>
    );
  }

  if (!session || !currentPlayer) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-orange-500 mx-auto mb-4" />
          <p className="text-slate-400">Connectant a la sala {code}...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col">
      <Notifications />
      
      {/* Show final rankings if game ended */}
      {session?.isEnded && <FinalRankings />}

      {/* Header */}
      <header className="bg-slate-800/80 backdrop-blur-sm border-b border-slate-700 px-4 py-3">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-white">
              🏙️ SUCA
            </h1>
            <button
              onClick={handleCopyCode}
              className="bg-slate-700 hover:bg-slate-600 px-3 py-1 rounded-lg font-mono text-orange-400 flex items-center gap-2 transition-colors"
            >
              {session?.code ?? ''}
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
            {session?.isStarted && !session?.isEnded && (
              <span className={`px-2 py-1 rounded text-sm ${session?.isPaused ? 'bg-yellow-600 text-yellow-100' : 'bg-emerald-600 text-emerald-100'}`}>
                {session?.isPaused ? 'Pausat' : 'En joc'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-400 text-sm">
              {Object.values(session?.players ?? {})?.filter?.(p => !p?.isAdmin)?.length ?? 0} jugadors
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex overflow-hidden">
        {/* Map Area */}
        <div className="flex-1 p-4 overflow-auto">
          <GameMap brushState={isAdmin ? brushState : null} />
        </div>

        {/* Sidebar */}
        <div className="w-80 min-w-80 border-l border-slate-700 overflow-hidden">
          {isAdmin ? (
            <AdminPanel onBrushChange={handleBrushChange} currentBrush={brushState} />
          ) : (
            <PlayerSidebar />
          )}
        </div>
      </main>
    </div>
  );
}

export default function GamePage() {
  return (
    <GameProvider>
      <GameContent />
    </GameProvider>
  );
}
