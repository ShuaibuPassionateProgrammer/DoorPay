
import React from 'react';
import { UserStats } from '../types';

interface StatsPanelProps {
  userStats: UserStats | null;
  totalForfeited: number;
  isLoading?: boolean;
}

const StatsPanel: React.FC<StatsPanelProps> = ({ userStats, totalForfeited, isLoading = false }) => {
  const TickerItem = ({ label, value, unit = '', color = 'text-white' }: { label: string; value: string | number; unit?: string; color?: string }) => (
    <div className="flex items-center px-6 first:pl-0 border-r border-gray-800 last:border-r-0">
      <div className="flex flex-col">
        <span className="text-[9px] uppercase tracking-[0.15em] text-gray-500 font-bold mb-1">{label}</span>
        <div className="flex items-baseline space-x-1.5">
          {isLoading ? (
            <span className="text-sm font-semibold mono text-gray-600 animate-pulse">--</span>
          ) : (
            <>
              <span className={`text-sm font-semibold mono ${color}`}>{value}</span>
              {unit && <span className="text-[10px] text-gray-600 font-bold uppercase">{unit}</span>}
            </>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="mb-10 bg-[#0D1017] border border-gray-800 p-6 flex flex-wrap gap-y-6">
      <div className="flex flex-wrap w-full">
        <TickerItem
          label="Active"
          value={userStats?.['active-count'] ?? 0}
          color="text-blue-400"
        />
        <TickerItem
          label="Completed"
          value={userStats?.['completed-count'] ?? 0}
          color="text-green-500"
        />
        <TickerItem
          label="Forfeited"
          value={userStats?.['forfeited-count'] ?? 0}
          color="text-red-500"
        />
        <TickerItem
          label="Total Staked"
          value={userStats?.['total-staked']?.toFixed(2) ?? '0.00'}
          unit="STX"
        />
        <TickerItem
          label="Total Lost"
          value={userStats?.['total-lost']?.toFixed(2) ?? '0.00'}
          unit="STX"
        />
        <div className="flex-grow"></div>
        <TickerItem
          label="Protocol Burned"
          value={totalForfeited.toFixed(2)}
          unit="STX"
          color="text-orange-500"
        />
      </div>
    </div>
  );
};

export default StatsPanel;
