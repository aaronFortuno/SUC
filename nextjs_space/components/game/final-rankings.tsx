'use client';

import React from 'react';
import { useGame } from '@/contexts/game-context';
import { Trophy, Medal, Award, Home, Wallet } from 'lucide-react';
import { motion } from 'framer-motion';

export default function FinalRankings() {
  const { session } = useGame();

  const players = session?.players ?? {};
  const cells = session?.cells ?? {};

  // Calculate rankings
  const rankings = Object.values(players ?? {})
    ?.filter?.(p => !p?.isAdmin)
    ?.map?.(player => {
      let propertyValue = 0;
      for (const key of (player?.properties ?? [])) {
        propertyValue += cells?.[key]?.currentValue ?? 0;
      }
      return {
        player,
        totalWealth: (player?.balance ?? 0) + propertyValue,
        propertyValue,
        propertyCount: player?.properties?.length ?? 0,
      };
    })
    ?.sort?.((a, b) => (b?.totalWealth ?? 0) - (a?.totalWealth ?? 0)) ?? [];

  const podiumIcons = [Trophy, Medal, Award];
  const podiumColors = ['text-yellow-400', 'text-slate-300', 'text-amber-600'];
  const podiumBg = ['bg-yellow-900/50', 'bg-slate-700/50', 'bg-amber-900/50'];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="fixed inset-0 bg-slate-900/95 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div className="bg-slate-800 rounded-2xl p-8 max-w-2xl w-full shadow-2xl">
        <div className="text-center mb-8">
          <Trophy className="w-16 h-16 text-yellow-400 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-white mb-2">Partida Finalitzada!</h1>
          <p className="text-slate-400">Ronda {session?.currentRound ?? 0} - Rànquing final</p>
        </div>

        {/* Rankings */}
        <div className="space-y-3">
          {rankings?.map?.((entry, index) => {
            const PodiumIcon = podiumIcons?.[index] ?? Award;
            const podiumColor = podiumColors?.[index] ?? 'text-slate-400';
            const bgColor = podiumBg?.[index] ?? 'bg-slate-700';

            return (
              <motion.div
                key={entry?.player?.id}
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.15 }}
                className={`${bgColor} rounded-xl p-4 flex items-center gap-4`}
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${podiumColor}`}>
                  {index < 3 ? (
                    <PodiumIcon className="w-8 h-8" />
                  ) : (
                    <span className="text-2xl font-bold">{index + 1}</span>
                  )}
                </div>

                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                  style={{ backgroundColor: entry?.player?.color ?? '#888' }}
                >
                  {entry?.player?.name?.[0]?.toUpperCase?.() ?? '?'}
                </div>

                <div className="flex-1">
                  <p className="text-white font-semibold text-lg">{entry?.player?.name ?? 'Jugador'}</p>
                  <div className="flex gap-4 text-sm text-slate-400">
                    <span className="flex items-center gap-1">
                      <Wallet className="w-4 h-4" />
                      {(entry?.player?.balance ?? 0)?.toLocaleString?.()}
                    </span>
                    <span className="flex items-center gap-1">
                      <Home className="w-4 h-4" />
                      {entry?.propertyCount ?? 0} propietats ({(entry?.propertyValue ?? 0)?.toLocaleString?.()})
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-2xl font-bold text-white">
                    {(entry?.totalWealth ?? 0)?.toLocaleString?.()}
                  </p>
                  <p className="text-slate-400 text-sm">Capital total</p>
                </div>
              </motion.div>
            );
          }) ?? null}
        </div>

        {/* Stats */}
        <div className="mt-8 pt-6 border-t border-slate-700 grid grid-cols-2 gap-4">
          <div className="bg-slate-700 p-4 rounded-lg text-center">
            <p className="text-slate-400 text-sm">Total impostos recaptats</p>
            <p className="text-2xl font-bold text-emerald-400">
              {(session?.totalTaxesCollected ?? 0)?.toLocaleString?.()} u
            </p>
          </div>
          <div className="bg-slate-700 p-4 rounded-lg text-center">
            <p className="text-slate-400 text-sm">Rondes jugades</p>
            <p className="text-2xl font-bold text-white">{session?.currentRound ?? 0}</p>
          </div>
        </div>

        <p className="text-center text-slate-500 text-sm mt-6">
          Gràcies per jugar a SUCA!
        </p>
      </div>
    </motion.div>
  );
}
