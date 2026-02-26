'use client';

import React, { useState } from 'react';
import { useGame } from '@/contexts/game-context';
import { DollarSign, X } from 'lucide-react';

export default function MoneyTransferDialog() {
  const { session, playerId, transferMoney } = useGame();
  const [isOpen, setIsOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [concept, setConcept] = useState<string>('tramit_administratiu');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const adminPlayer = Object.values(session?.players ?? {}).find(p => p?.isAdmin);
  const currentPlayer = session?.players?.[playerId ?? ''];

  if (!adminPlayer || !currentPlayer || currentPlayer?.isAdmin) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseInt(amount);
    
    if (isNaN(numAmount) || numAmount <= 0) {
      return;
    }
    
    if (numAmount > (currentPlayer?.balance ?? 0)) {
      return;
    }

    setIsSubmitting(true);
    try {
      await transferMoney(adminPlayer.id, numAmount, concept);
      setAmount('');
      setConcept('tramit_administratiu');
      setIsOpen(false);
    } catch (error) {
      console.error('Transfer failed:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const conceptLabels = {
    tramit_administratiu: 'Tràmit administratiu',
    llicencia_urbanisme: 'Llicència d\'urbanisme',
    altres_tramits: 'Altres tràmits',
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="w-full bg-amber-600 hover:bg-amber-500 text-white py-2.5 px-4 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
      >
        <DollarSign className="w-4 h-4" />
        Enviar diners a l'Ajuntament
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white">Enviar Diners</h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-slate-300 text-sm font-medium mb-2">
                  Concepte
                </label>
                <select
                  value={concept}
                  onChange={(e) => setConcept(e.target.value)}
                  className="w-full bg-slate-700 text-white border border-slate-600 rounded-lg py-2 px-3 focus:outline-none focus:border-amber-500"
                >
                  {Object.entries(conceptLabels).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
                {concept === 'altres_tramits' && (
                  <p className="text-xs text-slate-400 mt-1 italic">
                    💰 Mariscades, cotxes esportius, viatges...
                  </p>
                )}
              </div>

              <div>
                <label className="block text-slate-300 text-sm font-medium mb-2">
                  Quantitat (unitats)
                </label>
                <input
                  type="number"
                  min="1"
                  max={currentPlayer?.balance ?? 0}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Introdueix la quantitat"
                  className="w-full bg-slate-700 text-white border border-slate-600 rounded-lg py-2 px-3 focus:outline-none focus:border-amber-500"
                  required
                />
                <p className="text-xs text-slate-400 mt-1">
                  Saldo disponible: {currentPlayer?.balance ?? 0} unitats
                </p>
              </div>

              <div className="bg-slate-700/50 p-3 rounded-lg">
                <p className="text-sm text-slate-300">
                  Destinatari: <span className="font-semibold text-white">{adminPlayer?.name}</span>
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="flex-1 bg-slate-700 hover:bg-slate-600 text-white py-2 px-4 rounded-lg font-medium transition-colors"
                  disabled={isSubmitting}
                >
                  Cancel·lar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !amount || parseInt(amount) <= 0}
                  className="flex-1 bg-amber-600 hover:bg-amber-500 disabled:bg-slate-600 disabled:cursor-not-allowed text-white py-2 px-4 rounded-lg font-medium transition-colors"
                >
                  {isSubmitting ? 'Enviant...' : 'Enviar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
