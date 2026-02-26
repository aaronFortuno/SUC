'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { GameProvider, useGame } from '@/contexts/game-context';
import { Building2, Users, Plus, ArrowRight, Wifi, WifiOff, Settings, Info, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Notifications from '@/components/game/notifications';

// Historial de versions
const VERSION_HISTORY = [
  {
    version: '1.1.0',
    date: '2026-02-26',
    changes: [
      'Suport per fins a 8 jugadors per sala (era 4)',
      '8 colors de jugador diferenciats',
      'Configuració de la mida del tauler des del panell admin (files 5–30, columnes 5–40)',
      'Correcció: les transferències ara apareixen correctament al panell d\'admin',
      'Botó "Marcar com a gestionat" a cada transferència rebuda',
      'Badge amb el nombre de transferències pendents a la pestanya Transferències',
    ],
  },
  {
    version: '1.0.0',
    date: '2026-01-21',
    changes: [
      'Llançament inicial del MVP',
      'Sistema de sales multijugador amb codis únics (URBA-XXXX)',
      'Mapa interactiu 15x20 amb 4 estats de casella',
      'Sistema de valoració dinàmica cada 30 segons',
      'Mecànica de rondes amb temporitzador configurable (4 min per defecte)',
      'Tancament fiscal automàtic (ingressos 7%, impostos 3-5%)',
      'Rol Admin: control de temps, edició mapa, configuració fiscal',
      'Rol Jugador: comprar/vendre terrenys, construir edificis',
      'Historial resumit per període amb gràfic d\'evolució',
      'Pantalla final amb rànquing de jugadors',
    ],
  },
];

function LandingContent() {
  const router = useRouter();
  const { session, isConnected, createRoom, joinRoom } = useGame();
  const [mode, setMode] = useState<'select' | 'create' | 'join'>('select');
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [initialCapital, setInitialCapital] = useState(1000);
  const [isMounted, setIsMounted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showVersionPopup, setShowVersionPopup] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (session?.code) {
      router?.push?.(`/game/${session?.code}`);
    }
  }, [session, router]);

  const handleCreate = async () => {
    if (!playerName?.trim?.() || isLoading) return;
    setIsLoading(true);
    await createRoom(playerName?.trim?.(), initialCapital);
    setIsLoading(false);
  };

  const handleJoin = async () => {
    if (!playerName?.trim?.() || !roomCode?.trim?.() || isLoading) return;
    setIsLoading(true);
    await joinRoom(roomCode?.trim?.(), playerName?.trim?.());
    setIsLoading(false);
  };

  if (!isMounted) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-slate-400">Carregant...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-900 flex items-center justify-center p-4">
      <Notifications />
      
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-lg w-full"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-orange-500 to-amber-600 rounded-2xl shadow-xl mb-4">
            <Building2 className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-2">SUCA</h1>
          <p className="text-slate-400">Simulador Urbanista Col·lectiu Avançat</p>
          <p className="text-slate-500 text-sm mt-1 italic">&quot;Treure&apos;n suca&quot; - Explorant dinàmiques urbanes i polítiques</p>
          
          {/* Connection Status */}
          <div className={`inline-flex items-center gap-2 mt-4 px-3 py-1 rounded-full text-sm
            ${isConnected ? 'bg-emerald-900/50 text-emerald-300' : 'bg-red-900/50 text-red-300'}
          `}>
            {isConnected ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
            {isConnected ? 'Connectat' : 'Desconnectat'}
          </div>
        </div>

        {/* Card */}
        <div className="bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-2xl p-6">
          {mode === 'select' && (
            <div className="space-y-4">
              <button
                onClick={() => setMode('create')}
                className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white py-4 px-6 rounded-xl font-semibold flex items-center justify-between transition-all hover:scale-[1.02] shadow-lg"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                    <Plus className="w-6 h-6" />
                  </div>
                  <div className="text-left">
                    <p className="font-semibold">Crear Partida</p>
                    <p className="text-sm text-orange-100/80">Crea una nova sala com a admin</p>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5" />
              </button>

              <button
                onClick={() => setMode('join')}
                className="w-full bg-slate-700 hover:bg-slate-600 text-white py-4 px-6 rounded-xl font-semibold flex items-center justify-between transition-all hover:scale-[1.02]"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-slate-600 rounded-lg flex items-center justify-center">
                    <Users className="w-6 h-6" />
                  </div>
                  <div className="text-left">
                    <p className="font-semibold">Entrar a Partida</p>
                    <p className="text-sm text-slate-400">Uneix-te amb un codi de sala</p>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          )}

          {mode === 'create' && (
            <div className="space-y-4">
              <button
                onClick={() => setMode('select')}
                className="text-slate-400 hover:text-white text-sm flex items-center gap-1"
              >
                ← Tornar
              </button>

              <h2 className="text-xl font-semibold text-white">Crear Nova Partida</h2>

              <div>
                <label className="text-slate-300 text-sm block mb-2">El teu nom</label>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e?.target?.value ?? '')}
                  placeholder="Nom d administrador"
                  className="w-full bg-slate-700 text-white px-4 py-3 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
                  maxLength={20}
                />
              </div>

              <div>
                <label className="text-slate-300 text-sm block mb-2 flex items-center gap-2">
                  <Settings className="w-4 h-4" />
                  Capital inicial per jugador
                </label>
                <input
                  type="number"
                  value={initialCapital}
                  onChange={(e) => setInitialCapital(parseInt(e?.target?.value) || 1000)}
                  min={100}
                  max={10000}
                  step={100}
                  className="w-full bg-slate-700 text-white px-4 py-3 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
                />
              </div>

              <button
                onClick={handleCreate}
                disabled={!playerName?.trim?.() || isLoading}
                className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 disabled:from-slate-600 disabled:to-slate-600 text-white py-3 px-6 rounded-xl font-semibold transition-all"
              >
                {isLoading ? 'Creant...' : 'Crear Sala'}
              </button>
            </div>
          )}

          {mode === 'join' && (
            <div className="space-y-4">
              <button
                onClick={() => setMode('select')}
                className="text-slate-400 hover:text-white text-sm flex items-center gap-1"
              >
                ← Tornar
              </button>

              <h2 className="text-xl font-semibold text-white">Entrar a Partida</h2>

              <div>
                <label className="text-slate-300 text-sm block mb-2">El teu nom</label>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e?.target?.value ?? '')}
                  placeholder="El teu nom"
                  className="w-full bg-slate-700 text-white px-4 py-3 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
                  maxLength={20}
                />
              </div>

              <div>
                <label className="text-slate-300 text-sm block mb-2">Codi de sala</label>
                <input
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode((e?.target?.value ?? '')?.toUpperCase?.())}
                  placeholder="URBA-XXXX"
                  className="w-full bg-slate-700 text-white px-4 py-3 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none uppercase font-mono text-center text-lg tracking-wider"
                  maxLength={9}
                />
              </div>

              <button
                onClick={handleJoin}
                disabled={!playerName?.trim?.() || !roomCode?.trim?.() || isLoading}
                className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-600 text-white py-3 px-6 rounded-xl font-semibold transition-all"
              >
                {isLoading ? 'Entrant...' : 'Unir-se a la Partida'}
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="text-center mt-6 space-y-3">
          <p className="text-slate-500 text-sm">
            Màxim 8 jugadors per partida
          </p>
          <button
            onClick={() => setShowVersionPopup(true)}
            className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-300 text-sm transition-colors"
          >
            <Info className="w-4 h-4" />
            <span>v{VERSION_HISTORY[0].version}</span>
          </button>
        </div>
      </motion.div>

      {/* Version History Popup */}
      <AnimatePresence>
        {showVersionPopup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50"
            onClick={() => setShowVersionPopup(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-slate-800 rounded-2xl shadow-2xl max-w-lg w-full max-h-[80vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Popup Header */}
              <div className="flex items-center justify-between p-4 border-b border-slate-700">
                <h2 className="text-xl font-semibold text-white">Historial de Versions</h2>
                <button
                  onClick={() => setShowVersionPopup(false)}
                  className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              {/* Popup Content */}
              <div className="p-4 overflow-y-auto max-h-[60vh]">
                {VERSION_HISTORY.map((release, index) => (
                  <div key={release.version} className={`${index > 0 ? 'mt-6 pt-6 border-t border-slate-700' : ''}`}>
                    <div className="flex items-center gap-3 mb-3">
                      <span className="px-3 py-1 bg-orange-500/20 text-orange-400 rounded-full text-sm font-semibold">
                        v{release.version}
                      </span>
                      <span className="text-slate-500 text-sm">
                        {new Date(release.date).toLocaleDateString('ca-ES', { 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric' 
                        })}
                      </span>
                    </div>
                    <ul className="space-y-2">
                      {release.changes.map((change, i) => (
                        <li key={i} className="flex items-start gap-2 text-slate-300 text-sm">
                          <span className="text-orange-400 mt-1">•</span>
                          <span>{change}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {/* Popup Footer */}
              <div className="p-4 border-t border-slate-700 bg-slate-800/50">
                <p className="text-slate-500 text-xs text-center">
                  SUCA - Simulador Urbanista Col·lectiu Avançat © 2026
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function HomePage() {
  return (
    <GameProvider>
      <LandingContent />
    </GameProvider>
  );
}
