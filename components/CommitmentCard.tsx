
import React from 'react';
import { Link } from 'react-router-dom';
import { Commitment } from '../types';

interface CommitmentCardProps {
  commitment: Commitment;
  currentBlock?: number;
}

const CommitmentCard: React.FC<CommitmentCardProps> = ({ commitment, currentBlock = 0 }) => {
  const blocksRemaining = Math.max(0, commitment.deadline - currentBlock);
  const isActive = commitment.status === 'active';

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'active': return { label: 'Active', color: 'text-blue-400', bg: 'bg-blue-400/10', border: 'border-blue-400/30' };
      case 'completed': return { label: 'Completed', color: 'text-green-400', bg: 'bg-green-400/10', border: 'border-green-400/30' };
      case 'forfeited': return { label: 'Forfeited', color: 'text-red-400', bg: 'bg-red-400/10', border: 'border-red-400/30' };
      default: return { label: status, color: 'text-gray-400', bg: 'bg-gray-400/10', border: 'border-gray-400/30' };
    }
  };

  const config = getStatusConfig(commitment.status);
  const progress = commitment.deadline > commitment.created
    ? Math.min(100, (blocksRemaining / (commitment.deadline - commitment.created)) * 100)
    : 0;

  return (
    <Link
      to={`/commitment/${commitment['commitment-id']}`}
      className="group bg-[#0D1017] border border-gray-800 hover:border-gray-600 transition-all flex flex-col h-full overflow-hidden"
    >
      <div className="p-6 flex-grow flex flex-col">
        <div className="flex justify-between items-center mb-5">
          <span className={`text-[9px] uppercase font-bold px-2 py-0.5 border ${config.color} ${config.border} ${config.bg}`}>
            {config.label}
          </span>
          <span className="mono text-[10px] text-gray-600 font-medium">#{commitment['commitment-id']}</span>
        </div>

        <h3 className="text-[15px] font-semibold leading-relaxed mb-6 flex-grow line-clamp-3 group-hover:text-white transition-colors">
          {commitment.goal}
        </h3>

        <div className="space-y-4 pt-4 border-t border-gray-800/50">
          <div className="flex justify-between items-baseline">
            <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Stake</span>
            <span className="mono text-sm font-bold text-gray-200">{commitment['stake-amount'].toFixed(2)} STX</span>
          </div>

          <div className="flex justify-between items-baseline">
            <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Deadline</span>
            <span className="mono text-[11px] text-gray-400">{commitment.deadline.toLocaleString()} BLK</span>
          </div>

          {isActive && currentBlock > 0 && (
            <div className="pt-2">
              <div className="flex justify-between items-baseline mb-1">
                <span className="text-[10px] text-blue-500/80 font-bold uppercase tracking-wider">Remaining</span>
                <span className="mono text-xs font-bold text-blue-400">{blocksRemaining.toLocaleString()} Blocks</span>
              </div>
              <div className="w-full h-[3px] bg-gray-800">
                <div
                  className="h-full bg-blue-500 transition-all duration-500"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="px-6 py-3 bg-[#111827] border-t border-gray-800 text-[10px] font-bold uppercase text-gray-500 flex justify-between items-center group-hover:text-white group-hover:bg-gray-800/50 transition-all">
        <span>View Details</span>
        <span className="opacity-0 group-hover:opacity-100 transition-opacity">→</span>
      </div>
    </Link>
  );
};

export default CommitmentCard;
