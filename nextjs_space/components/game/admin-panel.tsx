'use client';

import React, { useState } from 'react';
import { useGame } from '@/contexts/game-context';
import { CellState, CELL_COLORS, GRID_ROWS, GRID_COLS, MAX_PLAYERS } from '@/lib/game-types';
import { Play, Pause, RotateCcw, Trophy, Settings, PaintBucket, Landmark, Clock, DollarSign, ArrowDownToLine } from 'lucide-react';

interface AdminPanelProps {
  onBrushChange: (state: CellState | null) => void;
  currentBrush: CellState | null;
}

export default function AdminPanel({ onBrushChange, currentBrush }: AdminPanelProps) {
  const { session, currentPlayer, gameControl, updateConfig, markTransferHandled } = useGame();
  const [activeTab, setActiveTab] = useState<'controls' | 'brush' | 'config' | 'stats' | 'transfers' | 'expropriate'>('controls');

  const config = session?.config ?? { roundDuration: 240, initialCapital: 1000, taxBuildable: 3, taxBuilding: 5, incomeRate: 7 };
  const players = session?.players ?? {};
  const playerCount = Object.values(players ?? {})?.filter?.(p => !p?.isAdmin)?.length ?? 0;
  const pendingTransfers = (session?.moneyTransfers ?? [])
    .filter(t => t?.toPlayerId === currentPlayer?.id && !t?.isHandled).length;

  if (!currentPlayer?.isAdmin) return null;

  const formatTime = (seconds: number) => {
    const mins = Math.floor((seconds ?? 0) / 60);
    const secs = (seconds ?? 0) % 60;
    return `${mins}:${secs?.toString?.()?.padStart?.(2, '0') ?? '00'}`;
  };

  const brushOptions: { state: CellState; label: string }[] = [
    { state: 'empty', label: 'Buit' },
    { state: 'buildable', label: 'Urbanitzable' },
    { state: 'building', label: 'Edifici' },
    { state: 'infrastructure', label: 'Infraestructura' },
  ];

  const tabs = [
    { id: 'controls', label: 'Controls', icon: Clock },
    { id: 'brush', label: 'Pinzell', icon: PaintBucket },
    { id: 'config', label: 'Fiscal', icon: Settings },
    { id: 'stats', label: 'Comptabilitat', icon: Landmark },
    { id: 'transfers', label: 'Transferències', icon: DollarSign },
    { id: 'expropriate', label: 'Expropiar', icon: ArrowDownToLine },
  ];

  return (
    <div className="bg-slate-800 rounded-xl shadow-xl h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center">
            <Settings className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-white font-semibold text-lg">Panel Admin</h2>
            <p className="text-slate-400 text-sm">Codi: {session?.code ?? '---'}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-700">
        {tabs?.map?.(tab => {
          const Icon = tab?.icon;
          const isTransfersTab = tab?.id === 'transfers';
          return (
            <button
              key={tab?.id}
              onClick={() => setActiveTab(tab?.id as typeof activeTab)}
              className={`flex-1 py-3 px-2 flex flex-col items-center gap-1 text-xs transition-colors relative
                ${activeTab === tab?.id ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-750'}
              `}
            >
              <div className="relative">
                {Icon && <Icon className="w-4 h-4" />}
                {isTransfersTab && pendingTransfers > 0 && (
                  <span className="absolute -top-1.5 -right-2 bg-red-500 text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center leading-none">
                    {pendingTransfers > 9 ? '9+' : pendingTransfers}
                  </span>
                )}
              </div>
              {tab?.label}
            </button>
          );
        }) ?? null}
      </div>

      {/* Content */}
      <div className="flex-1 p-4 overflow-y-auto">
        {/* Controls Tab */}
        {activeTab === 'controls' && (
          <div className="space-y-4">
            {/* Timer Display */}
            <div className="bg-slate-700 p-4 rounded-lg text-center">
              <p className="text-slate-400 text-sm mb-1">Temps restant</p>
              <p className="text-4xl font-mono font-bold text-white">
                {formatTime(session?.timeRemaining ?? 0)}
              </p>
              <p className="text-slate-400 text-sm mt-1">Ronda {session?.currentRound ?? 0}</p>
              {session?.isPaused && (
                <span className="inline-block mt-2 px-2 py-1 bg-yellow-600 text-yellow-100 text-xs rounded">
                  PAUSAT
                </span>
              )}
            </div>

            {/* Players Count */}
            <div className="bg-slate-700 p-3 rounded-lg">
              <p className="text-slate-400 text-sm">Jugadors connectats</p>
              <p className="text-2xl font-bold text-white">{playerCount} / {MAX_PLAYERS}</p>
            </div>

            {/* Control Buttons */}
            <div className="grid grid-cols-2 gap-2">
              {!session?.isStarted ? (
                <button
                  onClick={() => gameControl('start')}
                  disabled={playerCount === 0}
                  className="col-span-2 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-600 text-white py-3 px-4 rounded-lg font-medium transition-colors"
                >
                  <Play className="w-5 h-5" />
                  Iniciar Partida
                </button>
              ) : (
                <>
                  {session?.isPaused ? (
                    <button
                      onClick={() => gameControl('resume')}
                      className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white py-3 px-4 rounded-lg font-medium transition-colors"
                    >
                      <Play className="w-4 h-4" />
                      Reprendre
                    </button>
                  ) : (
                    <button
                      onClick={() => gameControl('pause')}
                      className="flex items-center justify-center gap-2 bg-yellow-600 hover:bg-yellow-500 text-white py-3 px-4 rounded-lg font-medium transition-colors"
                    >
                      <Pause className="w-4 h-4" />
                      Pausar
                    </button>
                  )}
                  <button
                    onClick={() => gameControl('reset')}
                    className="flex items-center justify-center gap-2 bg-slate-600 hover:bg-slate-500 text-white py-3 px-4 rounded-lg font-medium transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Reset
                  </button>
                </>
              )}
            </div>

            {/* End Game Button */}
            {session?.isStarted && (
              <button
                onClick={() => gameControl('end')}
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white py-3 px-4 rounded-lg font-medium transition-colors"
              >
                <Trophy className="w-4 h-4" />
                Finalitzar Partida
              </button>
            )}
          </div>
        )}

        {/* Brush Tab */}
        {activeTab === 'brush' && (
          <div className="space-y-4">
            <p className="text-slate-300 text-sm">Selecciona un estat i clica al mapa per editar caselles:</p>
            <div className="grid grid-cols-2 gap-2">
              {brushOptions?.map?.(opt => (
                <button
                  key={opt?.state}
                  onClick={() => onBrushChange(currentBrush === opt?.state ? null : opt?.state)}
                  className={`p-3 rounded-lg flex items-center gap-2 transition-all
                    ${currentBrush === opt?.state 
                      ? 'ring-2 ring-white bg-slate-600' 
                      : 'bg-slate-700 hover:bg-slate-600'}
                  `}
                >
                  <div
                    className="w-6 h-6 rounded"
                    style={{ backgroundColor: CELL_COLORS?.[opt?.state] ?? '#888' }}
                  />
                  <span className="text-white text-sm">{opt?.label}</span>
                </button>
              )) ?? null}
            </div>
            {currentBrush && (
              <div className="bg-indigo-900/50 p-3 rounded-lg">
                <p className="text-indigo-300 text-sm">
                  🖌️ Pinzell actiu: <strong className="capitalize">{currentBrush}</strong>
                </p>
                <p className="text-indigo-400 text-xs mt-1">
                  Clica qualsevol casella del mapa per canviar-la
                </p>
              </div>
            )}
          </div>
        )}

        {/* Config Tab */}
        {activeTab === 'config' && (
          <div className="space-y-4">
            <div className="bg-slate-700 p-3 rounded-lg">
              <label className="text-slate-300 text-sm block mb-2">Duració ronda (segons)</label>
              <input
                type="number"
                value={config?.roundDuration ?? 240}
                onChange={(e) => updateConfig({ roundDuration: parseInt(e?.target?.value) || 240 })}
                min={60}
                max={600}
                className="w-full bg-slate-600 text-white px-3 py-2 rounded-lg"
              />
            </div>

            <div className="bg-slate-700 p-3 rounded-lg">
              <label className="text-slate-300 text-sm block mb-2">Impost terrenys urbanitzables (%)</label>
              <input
                type="number"
                value={config?.taxBuildable ?? 3}
                onChange={(e) => updateConfig({ taxBuildable: parseFloat(e?.target?.value) || 3 })}
                min={0}
                max={50}
                step={0.5}
                className="w-full bg-slate-600 text-white px-3 py-2 rounded-lg"
              />
            </div>

            <div className="bg-slate-700 p-3 rounded-lg">
              <label className="text-slate-300 text-sm block mb-2">Impost edificis (%)</label>
              <input
                type="number"
                value={config?.taxBuilding ?? 5}
                onChange={(e) => updateConfig({ taxBuilding: parseFloat(e?.target?.value) || 5 })}
                min={0}
                max={50}
                step={0.5}
                className="w-full bg-slate-600 text-white px-3 py-2 rounded-lg"
              />
            </div>

            <div className="bg-slate-700 p-3 rounded-lg">
              <label className="text-slate-300 text-sm block mb-2">Taxa d'ingressos (%)</label>
              <input
                type="number"
                value={config?.incomeRate ?? 7}
                onChange={(e) => updateConfig({ incomeRate: parseFloat(e?.target?.value) || 7 })}
                min={0}
                max={50}
                step={0.5}
                className="w-full bg-slate-600 text-white px-3 py-2 rounded-lg"
              />
            </div>

            <div className="border-t border-slate-600 pt-4 space-y-3">
              <p className="text-slate-400 text-xs font-medium uppercase tracking-wide">Mida del tauler</p>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-slate-700 p-3 rounded-lg">
                  <label className="text-slate-300 text-xs block mb-2">Files</label>
                  <input
                    type="number"
                    value={config?.gridRows ?? GRID_ROWS}
                    onChange={(e) => updateConfig({ gridRows: Math.max(5, Math.min(30, parseInt(e?.target?.value) || GRID_ROWS)) })}
                    min={5}
                    max={30}
                    className="w-full bg-slate-600 text-white px-3 py-2 rounded-lg text-sm"
                  />
                </div>
                <div className="bg-slate-700 p-3 rounded-lg">
                  <label className="text-slate-300 text-xs block mb-2">Columnes</label>
                  <input
                    type="number"
                    value={config?.gridCols ?? GRID_COLS}
                    onChange={(e) => updateConfig({ gridCols: Math.max(5, Math.min(40, parseInt(e?.target?.value) || GRID_COLS)) })}
                    min={5}
                    max={40}
                    className="w-full bg-slate-600 text-white px-3 py-2 rounded-lg text-sm"
                  />
                </div>
              </div>
              <p className="text-amber-400/80 text-xs">
                ⚠️ S'aplica en reiniciar la partida (Reset)
              </p>
            </div>
          </div>
        )}

        {/* Stats Tab */}
        {activeTab === 'stats' && (
          <div className="space-y-4">
            <div className="bg-emerald-900/50 p-4 rounded-lg">
              <p className="text-emerald-300 text-sm mb-1">Total impostos recaptats</p>
              <p className="text-3xl font-bold text-white">
                {(session?.totalTaxesCollected ?? 0)?.toLocaleString?.()} <span className="text-lg font-normal text-emerald-300">unitats</span>
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-slate-300 text-sm font-medium">Jugadors:</p>
              {Object.values(players ?? {})?.filter?.(p => !p?.isAdmin)?.map?.(player => (
                <div key={player?.id} className="bg-slate-700 p-3 rounded-lg flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: player?.color ?? '#888' }}
                    />
                    <span className="text-white">{player?.name ?? 'Jugador'}</span>
                    {!player?.isConnected && (
                      <span className="text-red-400 text-xs">(desconnectat)</span>
                    )}
                  </div>
                  <span className={`font-semibold ${player?.inBankruptcy ? 'text-red-400' : 'text-emerald-400'}`}>
                    {(player?.balance ?? 0)?.toLocaleString?.()}
                  </span>
                </div>
              )) ?? null}
            </div>
          </div>
        )}

        {activeTab === 'transfers' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-slate-300 text-sm font-medium">Transferències rebudes:</p>
              {pendingTransfers > 0 && (
                <span className="bg-red-500/20 text-red-400 text-xs px-2 py-0.5 rounded-full font-medium">
                  {pendingTransfers} pendent{pendingTransfers !== 1 ? 's' : ''}
                </span>
              )}
            </div>
            <div className="max-h-96 overflow-y-auto space-y-2">
              {(session?.moneyTransfers ?? [])
                ?.filter?.(t => t?.toPlayerId === currentPlayer?.id)
                ?.sort?.((a, b) => {
                  // Pending first, then by timestamp descending
                  if (!a?.isHandled && b?.isHandled) return -1;
                  if (a?.isHandled && !b?.isHandled) return 1;
                  return (b?.timestamp ?? 0) - (a?.timestamp ?? 0);
                })
                ?.map?.(transfer => {
                  const conceptLabels = {
                    tramit_administratiu: 'Tràmit administratiu',
                    llicencia_urbanisme: "Llicència d'urbanisme",
                    altres_tramits: 'Altres tràmits',
                    expropiacio: 'Expropiació',
                  } as Record<string, string>;

                  return (
                    <div
                      key={transfer?.id}
                      className={`p-3 rounded-lg border transition-colors ${
                        transfer?.isHandled
                          ? 'bg-slate-800 border-slate-700 opacity-60'
                          : 'bg-slate-700 border-amber-500/40'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className={`font-semibold ${transfer?.isHandled ? 'text-slate-400' : 'text-white'}`}>
                          {transfer?.fromPlayerName}
                        </span>
                        <span className={`font-bold ${transfer?.isHandled ? 'text-slate-500' : 'text-emerald-400'}`}>
                          +{transfer?.amount} unitats
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm mb-2">
                        <span className="text-slate-400">
                          {conceptLabels[transfer?.concept] ?? transfer?.concept}
                        </span>
                        <span className="text-slate-500">
                          {new Date(transfer?.timestamp ?? 0).toLocaleTimeString('ca-ES', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      {transfer?.isHandled ? (
                        <div className="flex items-center gap-1 text-xs text-slate-500">
                          <span>✓</span>
                          <span>Gestionat</span>
                        </div>
                      ) : (
                        <button
                          onClick={() => markTransferHandled(transfer?.id)}
                          className="w-full mt-1 py-1.5 px-3 bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium rounded transition-colors"
                        >
                          Marcar com a gestionat
                        </button>
                      )}
                    </div>
                  );
                }) ?? null}
              {(session?.moneyTransfers ?? [])?.filter?.(t => t?.toPlayerId === currentPlayer?.id)?.length === 0 && (
                <p className="text-slate-500 text-sm text-center py-4">
                  Encara no has rebut cap transferència
                </p>
              )}
            </div>
          </div>
        )}

        {activeTab === 'expropriate' && (
          <div className="space-y-4">
            <div className="bg-amber-900/30 border border-amber-600/50 p-3 rounded-lg">
              <p className="text-amber-300 text-sm">
                ℹ️ Selecciona una casella amb propietari al mapa i introdueix la compensació per expropiar-la.
              </p>
            </div>

            <div className="bg-slate-700 p-4 rounded-lg">
              <p className="text-slate-300 text-sm mb-3">
                Utilitza l'eina "Infraestructura" del Pinzell per expropiar propietats amb compensació econòmica.
              </p>
              <p className="text-slate-500 text-xs">
                Nota: L'expropiació converteix la casella en infraestructura i compensa al propietari.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
