'use client';

import { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface PriceChartProps {
  symbol: string;
}

const mockData = [
  { time: '00:00', price: 3400 },
  { time: '04:00', price: 3450 },
  { time: '08:00', price: 3420 },
  { time: '12:00', price: 3500 },
  { time: '16:00', price: 3480 },
  { time: '20:00', price: 3550 },
  { time: '24:00', price: 3500 },
];

export function PriceChart({ symbol }: PriceChartProps) {
  const [timeRange, setTimeRange] = useState('1D');
  const ranges = ['1H', '1D', '1W', '1M', '1Y'];

  return (
    <div className="p-6 rounded-2xl bg-dark-surface border border-white/5">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-2xl font-bold">{symbol}/USD</h3>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-2xl font-semibold">$3,500.00</span>
            <span className="text-green-400 text-sm">+5.2%</span>
          </div>
        </div>
        <div className="flex gap-1">
          {ranges.map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                timeRange === range
                  ? 'bg-primary-600 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      {/* Chart */}
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={mockData}>
            <defs>
              <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="time"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#6b7280', fontSize: 12 }}
            />
            <YAxis
              domain={['dataMin - 50', 'dataMax + 50']}
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#6b7280', fontSize: 12 }}
              tickFormatter={(value) => `$${value}`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1e1e24',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '8px',
              }}
              itemStyle={{ color: '#fff' }}
              formatter={(value: number) => [`$${value}`, 'Price']}
            />
            <Area
              type="monotone"
              dataKey="price"
              stroke="#8b5cf6"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorPrice)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-white/5">
        <div>
          <div className="text-xs text-gray-400">24h High</div>
          <div className="font-medium">$3,650.00</div>
        </div>
        <div>
          <div className="text-xs text-gray-400">24h Low</div>
          <div className="font-medium">$3,320.00</div>
        </div>
        <div>
          <div className="text-xs text-gray-400">24h Volume</div>
          <div className="font-medium">$2.4B</div>
        </div>
      </div>
    </div>
  );
}
