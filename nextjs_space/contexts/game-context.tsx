'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode, useRef } from 'react';
import { GameSession, Player, RoundHistory, Notification } from '@/lib/game-types';

interface GameContextType {
  session: GameSession | null;
  playerId: string | null;
  currentPlayer: Player | null;
  history: RoundHistory[];
  notifications: Notification[];
  isConnected: boolean;
  createRoom: (playerName: string, initialCapital: number) => Promise<void>;
  joinRoom: (code: string, playerName: string) => Promise<void>;
  buyCell: (x: number, y: number) => Promise<void>;
  buildBuilding: (x: number, y: number) => Promise<void>;
  sellCell: (x: number, y: number) => Promise<void>;
  adminEditCell: (x: number, y: number, newState: string) => Promise<void>;
  transferMoney: (toPlayerId: string, amount: number, concept: string) => Promise<void>;
  expropriateProperty: (x: number, y: number, compensation: number) => Promise<void>;
  markTransferHandled: (transferId: string) => Promise<void>;
  updateConfig: (config: Partial<GameSession['config']>) => Promise<void>;
  gameControl: (action: 'start' | 'pause' | 'resume' | 'reset' | 'end') => Promise<void>;
  addNotification: (type: Notification['type'], message: string) => void;
  clearNotification: (id: string) => void;
  refreshState: () => Promise<void>;
}

const GameContext = createContext<GameContextType | null>(null);

export function useGame(): GameContextType {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<GameSession | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [history, setHistory] = useState<RoundHistory[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isConnected, setIsConnected] = useState(true);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const lastRoundRef = useRef<number>(0);

  const currentPlayer = session?.players?.[playerId ?? ''] ?? null;

  const addNotification = useCallback((type: Notification['type'], message: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setNotifications(prev => [...(prev ?? []), { id, type, message, timestamp: Date.now() }]);
    setTimeout(() => {
      setNotifications(prev => prev?.filter?.(n => n?.id !== id) ?? []);
    }, 4000);
  }, []);

  const clearNotification = useCallback((id: string) => {
    setNotifications(prev => prev?.filter?.(n => n?.id !== id) ?? []);
  }, []);

  const refreshState = useCallback(async () => {
    const code = session?.code ?? (typeof window !== 'undefined' ? localStorage?.getItem?.('sessionCode') : null);
    const pid = playerId ?? (typeof window !== 'undefined' ? localStorage?.getItem?.('playerId') : null);
    
    if (!code) return;
    
    // Update playerId from localStorage if not set in context
    if (!playerId && pid) {
      setPlayerId(pid);
    }
    
    try {
      const res = await fetch(`/api/game/state?code=${code}&playerId=${pid ?? ''}`);
      if (res?.ok) {
        const data = await res?.json?.();
        setSession(data?.session ?? null);
        setHistory(data?.history ?? []);
        setIsConnected(true);
        
        // Check for round change to notify
        if (data?.session?.currentRound > lastRoundRef?.current && lastRoundRef?.current > 0) {
          addNotification('info', `Ronda ${data?.session?.currentRound} - Tancament fiscal processat`);
        }
        lastRoundRef.current = data?.session?.currentRound ?? 0;
      }
    } catch (error) {
      setIsConnected(false);
    }
  }, [session?.code, playerId, addNotification]);

  // Start polling when session exists
  useEffect(() => {
    if (session?.code) {
      pollingRef.current = setInterval(refreshState, 1000);
    }
    return () => {
      if (pollingRef?.current) {
        clearInterval(pollingRef?.current);
      }
    };
  }, [session?.code, refreshState]);

  const createRoom = useCallback(async (playerName: string, initialCapital: number) => {
    try {
      const res = await fetch('/api/game/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerName, initialCapital }),
      });
      
      if (res?.ok) {
        const data = await res?.json?.();
        setSession(data?.session ?? null);
        setPlayerId(data?.playerId ?? null);
        if (typeof window !== 'undefined') {
          localStorage?.setItem?.('playerId', data?.playerId ?? '');
          localStorage?.setItem?.('sessionCode', data?.session?.code ?? '');
        }
      } else {
        const err = await res?.json?.();
        addNotification('error', err?.error ?? 'Error creant sala');
      }
    } catch (error) {
      addNotification('error', 'Error de connexio');
    }
  }, [addNotification]);

  const joinRoom = useCallback(async (code: string, playerName: string) => {
    try {
      const res = await fetch('/api/game/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, playerName }),
      });
      
      if (res?.ok) {
        const data = await res?.json?.();
        setSession(data?.session ?? null);
        setPlayerId(data?.playerId ?? null);
        setHistory(data?.history ?? []);
        if (typeof window !== 'undefined') {
          localStorage?.setItem?.('playerId', data?.playerId ?? '');
          localStorage?.setItem?.('sessionCode', data?.session?.code ?? '');
        }
      } else {
        const err = await res?.json?.();
        addNotification('error', err?.error ?? 'Error entrant a sala');
      }
    } catch (error) {
      addNotification('error', 'Error de connexio');
    }
  }, [addNotification]);

  const performAction = useCallback(async (action: string, data: Record<string, unknown> = {}) => {
    if (!session?.code || !playerId) return;
    
    try {
      const res = await fetch('/api/game/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: session?.code, playerId, action, data }),
      });
      
      const result = await res?.json?.();
      
      if (result?.success) {
        setSession(result?.session ?? null);
        if (result?.message) {
          addNotification('success', result?.message);
        }
      } else {
        addNotification('error', result?.error ?? 'Error en accio');
      }
    } catch (error) {
      addNotification('error', 'Error de connexio');
    }
  }, [session?.code, playerId, addNotification]);

  const buyCell = useCallback(async (x: number, y: number) => {
    await performAction('buy-cell', { x, y });
  }, [performAction]);

  const buildBuilding = useCallback(async (x: number, y: number) => {
    await performAction('build-building', { x, y });
  }, [performAction]);

  const sellCell = useCallback(async (x: number, y: number) => {
    await performAction('sell-cell', { x, y });
  }, [performAction]);

  const adminEditCell = useCallback(async (x: number, y: number, newState: string) => {
    await performAction('admin-edit-cell', { x, y, newState });
  }, [performAction]);

  const transferMoney = useCallback(async (toPlayerId: string, amount: number, concept: string) => {
    await performAction('transfer-money', { toPlayerId, amount, concept });
  }, [performAction]);

  const expropriateProperty = useCallback(async (x: number, y: number, compensation: number) => {
    await performAction('expropriate-property', { x, y, compensation });
  }, [performAction]);

  const markTransferHandled = useCallback(async (transferId: string) => {
    await performAction('mark-transfer-handled', { transferId });
  }, [performAction]);

  const updateConfig = useCallback(async (config: Partial<GameSession['config']>) => {
    await performAction('update-config', { config });
  }, [performAction]);

  const gameControl = useCallback(async (action: 'start' | 'pause' | 'resume' | 'reset' | 'end') => {
    await performAction('game-control', { controlAction: action });
  }, [performAction]);

  return (
    <GameContext.Provider
      value={{
        session,
        playerId,
        currentPlayer,
        history,
        notifications,
        isConnected,
        createRoom,
        joinRoom,
        buyCell,
        buildBuilding,
        sellCell,
        adminEditCell,
        transferMoney,
        expropriateProperty,
        markTransferHandled,
        updateConfig,
        gameControl,
        addNotification,
        clearNotification,
        refreshState,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}
