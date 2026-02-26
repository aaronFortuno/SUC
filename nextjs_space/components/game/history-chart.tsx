'use client';

import React from 'react';
import { RoundHistory } from '@/lib/game-types';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'recharts';

interface HistoryChartProps {
  history: RoundHistory[];
}

export default function HistoryChart({ history }: HistoryChartProps) {
  const data = (history ?? [])?.map?.(h => ({
    ronda: h?.round ?? 0,
    saldo: h?.balance ?? 0,
    ingressos: h?.income ?? 0,
    impostos: h?.taxes ?? 0,
    propietats: (h?.buildableCount ?? 0) + (h?.buildingCount ?? 0),
  })) ?? [];

  if ((data?.length ?? 0) === 0) {
    return <p className="text-slate-500 text-sm">Sense dades</p>;
  }

  return (
    <div className="h-48">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
          <XAxis
            dataKey="ronda"
            tick={{ fontSize: 10 }}
            tickLine={false}
            stroke="#94a3b8"
          />
          <YAxis
            tick={{ fontSize: 10 }}
            tickLine={false}
            stroke="#94a3b8"
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#1e293b',
              border: 'none',
              borderRadius: '8px',
              fontSize: 11,
            }}
          />
          <Legend
            verticalAlign="top"
            wrapperStyle={{ fontSize: 11 }}
          />
          <Line
            type="monotone"
            dataKey="saldo"
            stroke="#60B5FF"
            strokeWidth={2}
            dot={false}
            name="Saldo"
          />
          <Line
            type="monotone"
            dataKey="ingressos"
            stroke="#80D8C3"
            strokeWidth={2}
            dot={false}
            name="Ingressos"
          />
          <Line
            type="monotone"
            dataKey="impostos"
            stroke="#FF9149"
            strokeWidth={2}
            dot={false}
            name="Impostos"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
