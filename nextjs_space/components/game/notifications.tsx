'use client';

import React from 'react';
import { useGame } from '@/contexts/game-context';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Notifications() {
  const { notifications, clearNotification } = useGame();

  const getIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-emerald-400" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-400" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-yellow-400" />;
      default:
        return <Info className="w-5 h-5 text-blue-400" />;
    }
  };

  const getBgColor = (type: string) => {
    switch (type) {
      case 'success':
        return 'bg-emerald-900/90';
      case 'error':
        return 'bg-red-900/90';
      case 'warning':
        return 'bg-yellow-900/90';
      default:
        return 'bg-blue-900/90';
    }
  };

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
      <AnimatePresence>
        {(notifications ?? [])?.map?.(notification => (
          <motion.div
            key={notification?.id}
            initial={{ opacity: 0, x: 100, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 100, scale: 0.9 }}
            className={`${getBgColor(notification?.type ?? 'info')} backdrop-blur-sm px-4 py-3 rounded-lg shadow-lg flex items-start gap-3`}
          >
            {getIcon(notification?.type ?? 'info')}
            <p className="text-white text-sm flex-1">{notification?.message ?? ''}</p>
            <button
              onClick={() => clearNotification(notification?.id ?? '')}
              className="text-white/60 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )) ?? null}
      </AnimatePresence>
    </div>
  );
}
