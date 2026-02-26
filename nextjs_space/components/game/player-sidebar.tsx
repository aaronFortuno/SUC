'use client';

import React, { useState, useMemo } from 'react';
import { useGame } from '@/contexts/game-context';
import { Wallet, Home, TrendingUp, Clock, ChevronDown, ChevronUp, History } from 'lucide-react';
import HistoryChart from './history-chart';
import MoneyTransferDialog from './money-transfer-dialog';

export default function PlayerSidebar() {
  const { session, playerId, currentPlayer, history } = useGame();
  const [showProperties, setShowProperties] = useState(true);
  const [showHistory, setShowHistory] = useState(false);

  const cells = session?.cells ?? {};
  const config = session?.config ?? { taxBuildable: 3, taxBuilding: 5, incomeRate: 7 };

  // Calculate fiscal preview
  const fiscalPreview = useMemo(() => {
    if (!currentPlayer) return { income: 0, taxes: 0, net: 0 };

    let totalValue = 0;
    let buildableTax = 0;
    let buildingTax = 0;

    for (const key of (currentPlayer?.properties ?? [])) {
      const cell = cells?.[key];
      if (!cell) continue;
      totalValue += cell?.currentValue ?? 0;

      if (cell?.state === 'buildable') {
        buildableTax += (cell?.currentValue ?? 0) * ((config?.taxBuildable ?? 3) / 100);
      } else if (cell?.state === 'building') {
        buildingTax += (cell?.currentValue ?? 0) * ((config?.taxBuilding ?? 5) / 100);
      }
    }

    const income = Math.round(totalValue * ((config?.incomeRate ?? 7) / 100));
    const taxes = Math.round(buildableTax + buildingTax);

    return { income, taxes, net: income - taxes };
  }, [currentPlayer, cells, config]);

  // Properties list
  const propertiesList = useMemo(() => {
    if (!currentPlayer) return [];
    return (currentPlayer?.properties ?? [])?.map?.(key => {
      const cell = cells?.[key];
      return {
        key,
        state: cell?.state ?? 'unknown',
        value: cell?.currentValue ?? 0,
      };
    }) ?? [];
  }, [currentPlayer, cells]);

  // Format time
  const formatTime = (seconds: number) => {
    const mins = Math.floor((seconds ?? 0) / 60);
    const secs = (seconds ?? 0) % 60;
    return `${mins}:${secs?.toString?.()?.padStart?.(2, '0') ?? '00'}`;
  };

  if (!currentPlayer || currentPlayer?.isAdmin) return null;

  return (
    <div className="bg-slate-800 rounded-xl p-4 shadow-xl h-full flex flex-col gap-4 overflow-y-auto">
      {/* Player Info */}
      <div className="flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
          style={{ backgroundColor: currentPlayer?.color ?? '#EF4444' }}
        >
          {currentPlayer?.name?.[0]?.toUpperCase?.() ?? '?'}
        </div>
        <div>
          <h2 className="text-white font-semibold text-lg">{currentPlayer?.name ?? 'Jugador'}</h2>
          <p className="text-slate-400 text-sm">Ronda {session?.currentRound ?? 0}</p>
        </div>
      </div>

      {/* Balance */}
      <div className={`p-4 rounded-lg ${currentPlayer?.inBankruptcy ? 'bg-red-900/50' : 'bg-emerald-900/50'}`}>
        <div className="flex items-center gap-2 text-emerald-300 mb-1">
          <Wallet className="w-4 h-4" />
          <span className="text-sm font-medium">Saldo</span>
        </div>
        <p className={`text-3xl font-bold ${currentPlayer?.inBankruptcy ? 'text-red-400' : 'text-white'}`}>
          {currentPlayer?.balance?.toLocaleString?.() ?? '0'} 
          <span className="text-lg font-normal text-slate-400">unitats</span>
        </p>
        {currentPlayer?.inBankruptcy && (
          <p className="text-red-400 text-sm mt-1">⚠️ En fallida - Ven propietats!</p>
        )}
      </div>

      {/* Timer */}
      <div className="bg-slate-700 p-3 rounded-lg">
        <div className="flex items-center gap-2 text-slate-300 mb-1">
          <Clock className="w-4 h-4" />
          <span className="text-sm">Pròxim tancament fiscal</span>
        </div>
        <p className="text-2xl font-mono font-bold text-white">
          {formatTime(session?.timeRemaining ?? 0)}
        </p>
        {session?.isPaused && (
          <span className="text-yellow-400 text-sm">Partida pausada</span>
        )}
      </div>

      {/* Fiscal Preview */}
      <div className="bg-slate-700 p-3 rounded-lg">
        <div className="flex items-center gap-2 text-slate-300 mb-2">
          <TrendingUp className="w-4 h-4" />
          <span className="text-sm font-medium">Previsió fiscal</span>
        </div>
        <div className="space-y-1 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-400">Ingressos ({config?.incomeRate ?? 7}%)</span>
            <span className="text-emerald-400">+{fiscalPreview?.income ?? 0}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Impostos</span>
            <span className="text-red-400">-{fiscalPreview?.taxes ?? 0}</span>
          </div>
          <div className="border-t border-slate-600 pt-1 flex justify-between font-semibold">
            <span className="text-slate-300">Net</span>
            <span className={fiscalPreview?.net >= 0 ? 'text-emerald-400' : 'text-red-400'}>
              {fiscalPreview?.net >= 0 ? '+' : ''}{fiscalPreview?.net ?? 0}
            </span>
          </div>
        </div>
      </div>

      {/* Money Transfer */}
      <MoneyTransferDialog />

      {/* Properties */}
      <div className="bg-slate-700 rounded-lg overflow-hidden">
        <button
          onClick={() => setShowProperties(prev => !prev)}
          className="w-full p-3 flex items-center justify-between text-slate-300 hover:bg-slate-600 transition-colors"
        >
          <div className="flex items-center gap-2">
            <Home className="w-4 h-4" />
            <span className="text-sm font-medium">Propietats ({propertiesList?.length ?? 0})</span>
          </div>
          {showProperties ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {showProperties && (
          <div className="px-3 pb-3 max-h-40 overflow-y-auto">
            {(propertiesList?.length ?? 0) === 0 ? (
              <p className="text-slate-500 text-sm">No tens propietats</p>
            ) : (
              <ul className="space-y-1">
                {propertiesList?.map?.(prop => (
                  <li key={prop?.key} className="flex justify-between text-sm">
                    <span className="text-slate-400 capitalize">
                      {prop?.state === 'buildable' ? '🌳 Terreny' : '🏢 Edifici'}
                    </span>
                    <span className="text-white">{prop?.value ?? 0} u</span>
                  </li>
                )) ?? null}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* History */}
      <div className="bg-slate-700 rounded-lg overflow-hidden">
        <button
          onClick={() => setShowHistory(prev => !prev)}
          className="w-full p-3 flex items-center justify-between text-slate-300 hover:bg-slate-600 transition-colors"
        >
          <div className="flex items-center gap-2">
            <History className="w-4 h-4" />
            <span className="text-sm font-medium">Historial</span>
          </div>
          {showHistory ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {showHistory && (
          <div className="p-3">
            {(history?.length ?? 0) === 0 ? (
              <p className="text-slate-500 text-sm">Sense historial encara</p>
            ) : (
              <HistoryChart history={history ?? []} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
