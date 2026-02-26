'use client';

import React, { useState } from 'react';
import { useGame } from '@/contexts/game-context';
import { CELL_COLORS, GRID_ROWS, GRID_COLS, CellState, EMPTY_CELL_COST, BUILDING_COST } from '@/lib/game-types';
import { Building, TreePine, Home, Landmark } from 'lucide-react';

interface GameMapProps {
  brushState?: CellState | null;
}

export default function GameMap({ brushState }: GameMapProps) {
  const { session, playerId, currentPlayer, buyCell, buildBuilding, sellCell, adminEditCell, expropriateProperty } = useGame();
  const [selectedCell, setSelectedCell] = useState<{ x: number; y: number } | null>(null);
  const [expropriateDialog, setExpropriateDialog] = useState<{ x: number; y: number; owner: string } | null>(null);
  const [compensationAmount, setCompensationAmount] = useState('');

  const cells = session?.cells ?? {};
  const players = session?.players ?? {};
  const isAdmin = currentPlayer?.isAdmin ?? false;
  const isPaused = session?.isPaused ?? true;
  const gridRows = session?.config?.gridRows ?? GRID_ROWS;
  const gridCols = session?.config?.gridCols ?? GRID_COLS;

  const handleCellClick = (x: number, y: number) => {
    const key = `${x}-${y}`;
    const cell = cells?.[key];
    
    if (!cell) return;
    
    if (isAdmin && brushState) {
      // If trying to convert to infrastructure and cell has owner, show expropriation dialog
      if (brushState === 'infrastructure' && cell?.owner) {
        setExpropriateDialog({ x, y, owner: cell.owner });
        return;
      }
      adminEditCell(x, y, brushState);
      return;
    }

    if (cell?.state === 'infrastructure') return;

    setSelectedCell({ x, y });
  };

  const handleAction = (action: 'buy' | 'build' | 'sell') => {
    if (!selectedCell) return;
    const { x, y } = selectedCell;

    if (action === 'buy') {
      buyCell(x, y);
    } else if (action === 'build') {
      buildBuilding(x, y);
    } else if (action === 'sell') {
      sellCell(x, y);
    }
    setSelectedCell(null);
  };

  const handleExpropriate = async () => {
    if (!expropriateDialog) return;
    const compensation = parseInt(compensationAmount) || 0;
    
    await expropriateProperty(expropriateDialog.x, expropriateDialog.y, compensation);
    setExpropriateDialog(null);
    setCompensationAmount('');
  };

  const getCellIcon = (state: CellState) => {
    switch (state) {
      case 'building':
        return <Building className="w-3 h-3 text-white/80" />;
      case 'buildable':
        return <TreePine className="w-3 h-3 text-amber-800/60" />;
      case 'infrastructure':
        return <Landmark className="w-3 h-3 text-white/80" />;
      default:
        return null;
    }
  };

  const getPlayerColor = (ownerId: string | null) => {
    if (!ownerId) return null;
    return players?.[ownerId]?.color ?? null;
  };

  const selectedCellData = selectedCell ? cells?.[`${selectedCell?.x}-${selectedCell?.y}`] : null;
  const canBuy = selectedCellData && !selectedCellData?.owner && (selectedCellData?.state === 'empty' || selectedCellData?.state === 'buildable');
  const canBuild = selectedCellData?.owner === playerId && selectedCellData?.state === 'buildable';
  const canSell = selectedCellData?.owner === playerId;

  return (
    <div className="flex flex-col gap-4">
      {/* Map Grid */}
      <div className="bg-slate-800 p-3 rounded-xl shadow-xl overflow-auto">
        <div
          className="grid gap-[2px]"
          style={{
            gridTemplateColumns: `repeat(${gridCols}, minmax(28px, 1fr))`,
            gridTemplateRows: `repeat(${gridRows}, minmax(28px, 1fr))`,
          }}
        >
          {Array.from({ length: gridRows * gridCols }).map((_, index) => {
            const x = index % gridCols;
            const y = Math.floor(index / gridCols);
            const key = `${x}-${y}`;
            const cell = cells?.[key];
            const state = cell?.state ?? 'empty';
            const owner = cell?.owner ?? null;
            const ownerColor = getPlayerColor(owner);
            const isSelected = selectedCell?.x === x && selectedCell?.y === y;

            return (
              <button
                key={key}
                onClick={() => handleCellClick(x, y)}
                disabled={!isAdmin && isPaused}
                className={`
                  relative aspect-square rounded-sm flex items-center justify-center
                  transition-all duration-150 hover:scale-105 hover:z-10
                  ${isSelected ? 'ring-2 ring-white ring-offset-1 ring-offset-slate-800 z-20' : ''}
                  ${!isAdmin && isPaused ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}
                `}
                style={{
                  backgroundColor: CELL_COLORS?.[state] ?? '#E5E7EB',
                  boxShadow: ownerColor ? `inset 0 0 0 2px ${ownerColor}` : 'none',
                }}
                title={`(${x}, ${y}) - ${state} - Valor: ${cell?.currentValue ?? 0}`}
              >
                {getCellIcon(state)}
                {owner && (
                  <div
                    className="absolute top-0 right-0 w-2 h-2 rounded-full"
                    style={{ backgroundColor: ownerColor ?? '#888' }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Cell Actions Panel */}
      {selectedCell && selectedCellData && !isAdmin && (
        <div className="bg-slate-700 p-4 rounded-xl shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-white font-semibold">
                Casella ({selectedCell?.x}, {selectedCell?.y})
              </p>
              <p className="text-slate-300 text-sm">
                Estat: <span className="capitalize">{selectedCellData?.state}</span> | Valor: {selectedCellData?.currentValue} unitats
              </p>
              {selectedCellData?.owner && (
                <p className="text-slate-300 text-sm">
                  Propietari: {players?.[selectedCellData?.owner]?.name ?? 'Desconegut'}
                </p>
              )}
            </div>
            <button
              onClick={() => setSelectedCell(null)}
              className="text-slate-400 hover:text-white"
            >
              ✕
            </button>
          </div>
          <div className="flex gap-2">
            {canBuy && (
              <button
                onClick={() => handleAction('buy')}
                disabled={isPaused}
                className="flex-1 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-600 text-white py-2 px-4 rounded-lg font-medium transition-colors"
              >
                Comprar ({selectedCellData?.state === 'empty' ? EMPTY_CELL_COST : selectedCellData?.currentValue})
              </button>
            )}
            {canBuild && (
              <button
                onClick={() => handleAction('build')}
                disabled={isPaused}
                className="flex-1 bg-orange-600 hover:bg-orange-500 disabled:bg-slate-600 text-white py-2 px-4 rounded-lg font-medium transition-colors"
              >
                Construir ({BUILDING_COST})
              </button>
            )}
            {canSell && (
              <button
                onClick={() => handleAction('sell')}
                disabled={isPaused}
                className="flex-1 bg-red-600 hover:bg-red-500 disabled:bg-slate-600 text-white py-2 px-4 rounded-lg font-medium transition-colors"
              >
                Vendre ({selectedCellData?.currentValue})
              </button>
            )}
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: CELL_COLORS['empty'] }} />
          <span className="text-slate-300">Buit</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: CELL_COLORS['buildable'] }} />
          <span className="text-slate-300">Urbanitzable</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: CELL_COLORS['building'] }} />
          <span className="text-slate-300">Edifici</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: CELL_COLORS['infrastructure'] }} />
          <span className="text-slate-300">Infraestructura</span>
        </div>
      </div>

      {/* Expropriation Dialog */}
      {expropriateDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white">Expropiar Propietat</h3>
              <button
                onClick={() => {
                  setExpropriateDialog(null);
                  setCompensationAmount('');
                }}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="bg-amber-900/30 border border-amber-600/50 p-3 rounded-lg mb-4">
              <p className="text-amber-300 text-sm">
                ⚠️ Aquesta acció convertirà la propietat en infraestructura i compensarà el propietari.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-slate-300 text-sm mb-2">
                  Propietari: <span className="font-semibold text-white">{players?.[expropriateDialog?.owner]?.name ?? 'Desconegut'}</span>
                </p>
                <p className="text-slate-400 text-xs">
                  Casella: ({expropriateDialog?.x}, {expropriateDialog?.y})
                </p>
              </div>

              <div>
                <label className="block text-slate-300 text-sm font-medium mb-2">
                  Compensació (unitats)
                </label>
                <input
                  type="number"
                  min="0"
                  value={compensationAmount}
                  onChange={(e) => setCompensationAmount(e.target.value)}
                  placeholder="0"
                  className="w-full bg-slate-700 text-white border border-slate-600 rounded-lg py-2 px-3 focus:outline-none focus:border-amber-500"
                />
                <p className="text-xs text-slate-400 mt-1">
                  Valor actual de la propietat: {cells?.[`${expropriateDialog?.x}-${expropriateDialog?.y}`]?.currentValue ?? 0} unitats
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    setExpropriateDialog(null);
                    setCompensationAmount('');
                  }}
                  className="flex-1 bg-slate-700 hover:bg-slate-600 text-white py-2 px-4 rounded-lg font-medium transition-colors"
                >
                  Cancel·lar
                </button>
                <button
                  onClick={handleExpropriate}
                  className="flex-1 bg-amber-600 hover:bg-amber-500 text-white py-2 px-4 rounded-lg font-medium transition-colors"
                >
                  Expropiar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
