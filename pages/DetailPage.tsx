
import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useDoOrPay } from '../context/StacksContext';
import { Commitment } from '../types';

const DetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    connected,
    address,
    getCommitment,
    getCommitmentStatus,
    completeCommitment,
    forfeitCommitment,
    extendDeadline,
    increaseStake,
    isLoading
  } = useDoOrPay();

  const [commitment, setCommitment] = useState<Commitment | null>(null);
  const [blocksRemaining, setBlocksRemaining] = useState(0);
  const [canComplete, setCanComplete] = useState(false);
  const [canForfeit, setCanForfeit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Extension modal state
  const [showExtendModal, setShowExtendModal] = useState(false);
  const [additionalBlocks, setAdditionalBlocks] = useState<number | string>('');

  // Increase stake modal state
  const [showIncreaseModal, setShowIncreaseModal] = useState(false);
  const [additionalStake, setAdditionalStake] = useState<number | string>('');

  useEffect(() => {
    const fetchCommitmentData = async () => {
      if (!id) return;

      try {
        setLoading(true);
        const commitmentId = parseInt(id);
        const [commitmentData, statusData] = await Promise.all([
          getCommitment(commitmentId),
          getCommitmentStatus(commitmentId)
        ]);

        if (commitmentData) {
          setCommitment(commitmentData);
        }

        if (statusData) {
          setBlocksRemaining(statusData['blocks-remaining']);
          setCanComplete(statusData['can-complete']);
          setCanForfeit(statusData['can-forfeit']);
        }
      } catch (err) {
        console.error('Error fetching commitment:', err);
        setError('Failed to load commitment');
      } finally {
        setLoading(false);
      }
    };

    fetchCommitmentData();
  }, [id, getCommitment, getCommitmentStatus]);

  const isOwner = connected && commitment && address === commitment.user;
  const isActive = commitment?.status === 'active';

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-blue-500';
      case 'completed': return 'text-green-500';
      case 'forfeited': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  const handleComplete = async () => {
    if (!commitment) return;
    try {
      setActionLoading('complete');
      setError(null);
      await completeCommitment(commitment['commitment-id']);
      // Refresh commitment data
      const updated = await getCommitment(commitment['commitment-id']);
      if (updated) setCommitment(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to complete commitment');
    } finally {
      setActionLoading(null);
    }
  };

  const handleForfeit = async () => {
    if (!commitment) return;
    if (!confirm('Are you sure you want to forfeit? This action is irreversible and your stake will be lost.')) {
      return;
    }
    try {
      setActionLoading('forfeit');
      setError(null);
      await forfeitCommitment(commitment['commitment-id']);
      const updated = await getCommitment(commitment['commitment-id']);
      if (updated) setCommitment(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to forfeit commitment');
    } finally {
      setActionLoading(null);
    }
  };

  const handleExtend = async () => {
    if (!commitment || !additionalBlocks) return;
    try {
      setActionLoading('extend');
      setError(null);
      await extendDeadline(commitment['commitment-id'], Number(additionalBlocks));
      const updated = await getCommitment(commitment['commitment-id']);
      if (updated) setCommitment(updated);
      setShowExtendModal(false);
      setAdditionalBlocks('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to extend deadline');
    } finally {
      setActionLoading(null);
    }
  };

  const handleIncreaseStake = async () => {
    if (!commitment || !additionalStake) return;
    try {
      setActionLoading('increase');
      setError(null);
      await increaseStake(commitment['commitment-id'], Number(additionalStake));
      const updated = await getCommitment(commitment['commitment-id']);
      if (updated) setCommitment(updated);
      setShowIncreaseModal(false);
      setAdditionalStake('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to increase stake');
    } finally {
      setActionLoading(null);
    }
  };

  const ActionButton = ({
    label,
    onClick,
    variant = 'secondary',
    disabled = false,
    loading = false
  }: {
    label: string;
    onClick: () => void;
    variant?: 'primary' | 'secondary' | 'danger';
    disabled?: boolean;
    loading?: boolean;
  }) => {
    const styles = {
      primary: 'bg-white text-black border-white hover:bg-gray-200',
      secondary: 'bg-transparent text-gray-300 border-gray-700 hover:border-white hover:text-white',
      danger: 'bg-transparent text-red-500 border-red-900/50 hover:bg-red-500 hover:text-white hover:border-red-500'
    };

    return (
      <button
        onClick={onClick}
        disabled={disabled || loading}
        className={`w-full py-4 px-4 border text-[11px] font-black uppercase tracking-[0.2em] transition-all disabled:opacity-20 disabled:cursor-not-allowed ${styles[variant]}`}
      >
        {loading ? 'Processing...' : label}
      </button>
    );
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto text-center py-20">
        <div className="text-gray-600 animate-pulse">Loading commitment...</div>
      </div>
    );
  }

  if (!commitment) {
    return (
      <div className="max-w-6xl mx-auto text-center py-20">
        <div className="text-gray-500 mb-4">Commitment not found</div>
        <Link to="/" className="text-blue-500 hover:underline">← Back to Dashboard</Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <Link to="/" className="text-[10px] uppercase font-bold text-gray-600 hover:text-white mb-4 flex items-center space-x-2 transition-colors">
            <span>←</span> <span>Dashboard</span>
          </Link>
          <div className="flex items-center space-x-4">
            <h1 className="text-4xl font-black tracking-tight uppercase italic">Commitment #{commitment['commitment-id']}</h1>
            <div className={`px-3 py-1 border text-[10px] font-black uppercase tracking-widest ${getStatusColor(commitment.status)} border-current bg-current/5`}>
              {commitment.status}
            </div>
          </div>
        </div>
        <div className="bg-[#111827] border border-gray-800 p-4">
          <span className="block text-[9px] uppercase font-bold text-gray-500 mb-1 tracking-widest">Owner</span>
          <span className="mono text-xs font-bold text-gray-300">
            {commitment.user.slice(0, 8)}...{commitment.user.slice(-6)}
          </span>
        </div>
      </div>

      {error && (
        <div className="mb-8 p-4 bg-red-500/10 border border-red-500/30 text-red-500 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Main Data Section */}
        <div className="lg:col-span-8 space-y-10">
          <div className="bg-[#0D1017] border border-gray-800 p-10">
            <h2 className="text-[10px] font-bold uppercase tracking-[0.3em] text-gray-600 mb-6">Goal</h2>
            <p className="text-2xl font-bold leading-relaxed text-gray-100 italic">"{commitment.goal}"</p>
          </div>

          <div className="bg-[#0D1017] border border-gray-800 overflow-hidden">
            <div className="px-8 py-4 bg-[#111827] border-b border-gray-800 flex justify-between items-center">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Commitment Details</span>
            </div>
            <div className="p-0">
              {[
                { label: 'Stake Amount', value: `${commitment['stake-amount'].toFixed(6)} STX`, highlight: true },
                { label: 'Created Block', value: commitment.created.toLocaleString() },
                { label: 'Deadline Block', value: commitment.deadline.toLocaleString() },
                { label: 'Completed At', value: commitment['completed-at']?.toLocaleString() || 'PENDING' },
                { label: 'Forfeited At', value: commitment['forfeited-at']?.toLocaleString() || 'N/A' },
                { label: 'Blocks Remaining', value: isActive ? `${blocksRemaining.toLocaleString()} BLOCKS` : '--', color: 'text-blue-500' }
              ].map((row, i) => (
                <div key={i} className="flex border-b border-gray-800/50 last:border-0 hover:bg-white/5 transition-colors">
                  <div className="w-1/3 px-8 py-5 text-[10px] uppercase font-bold text-gray-500 border-r border-gray-800/50 tracking-widest">{row.label}</div>
                  <div className={`w-2/3 px-8 py-5 mono text-sm ${row.color || 'text-gray-300'} font-semibold text-right`}>{row.value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Control Interface */}
        <div className="lg:col-span-4 space-y-8">
          <div className="bg-[#0D1017] border border-gray-800 p-8">
            <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-600 mb-8 border-b border-gray-800 pb-4">Actions</h3>

            {!connected ? (
              <div className="text-center py-4">
                <p className="text-gray-500 text-sm">Connect wallet to perform actions</p>
              </div>
            ) : !isOwner ? (
              <div className="text-center py-4">
                <p className="text-gray-500 text-sm">Only the commitment owner can perform actions</p>
              </div>
            ) : (
              <div className="space-y-4">
                <ActionButton
                  label="Complete Commitment"
                  onClick={handleComplete}
                  variant="primary"
                  disabled={!isActive || !canComplete}
                  loading={actionLoading === 'complete'}
                />
                <div className="grid grid-cols-1 gap-4 pt-4">
                  <ActionButton
                    label="Increase Stake"
                    onClick={() => setShowIncreaseModal(true)}
                    disabled={!isActive}
                  />
                  <ActionButton
                    label="Extend Deadline"
                    onClick={() => setShowExtendModal(true)}
                    disabled={!isActive}
                  />
                  <div className="pt-6 mt-2 border-t border-gray-800">
                    <ActionButton
                      label="Forfeit Commitment"
                      onClick={handleForfeit}
                      variant="danger"
                      disabled={!isActive || !canForfeit}
                      loading={actionLoading === 'forfeit'}
                    />
                  </div>
                </div>
              </div>
            )}

            {!isActive && (
              <div className="mt-8 p-4 bg-gray-900/50 border border-gray-800 text-center">
                <p className="text-[9px] font-bold text-gray-600 uppercase leading-relaxed tracking-widest">
                  This commitment is {commitment.status}. No further actions available.
                </p>
              </div>
            )}
          </div>

          <div className="bg-blue-500/5 border border-blue-500/20 p-6">
            <h4 className="text-[10px] font-black uppercase text-blue-500 mb-3 tracking-[0.2em]">Important Notice</h4>
            <p className="text-[11px] text-gray-400 leading-relaxed font-medium">
              Stakes are locked in the smart contract. Forfeiture is irreversible and results in stake being burned to treasury. Review all details before taking action.
            </p>
          </div>
        </div>
      </div>

      {/* Extend Deadline Modal */}
      {showExtendModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="bg-[#0D1017] border border-gray-800 p-8 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold mb-6">Extend Deadline</h3>
            <div className="mb-6">
              <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 mb-2">
                Additional Blocks
              </label>
              <input
                type="number"
                min="1"
                placeholder="Enter number of blocks"
                className="w-full bg-[#08090B] border border-gray-800 p-4 text-lg font-bold focus:border-blue-500 outline-none transition-all mono"
                value={additionalBlocks}
                onChange={(e) => setAdditionalBlocks(e.target.value)}
              />
            </div>
            <div className="flex space-x-4">
              <button
                onClick={() => setShowExtendModal(false)}
                className="flex-1 py-3 border border-gray-700 text-gray-300 font-bold uppercase text-sm hover:bg-gray-800"
              >
                Cancel
              </button>
              <button
                onClick={handleExtend}
                disabled={!additionalBlocks || actionLoading === 'extend'}
                className="flex-1 py-3 bg-white text-black font-bold uppercase text-sm hover:bg-gray-200 disabled:opacity-50"
              >
                {actionLoading === 'extend' ? 'Extending...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Increase Stake Modal */}
      {showIncreaseModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="bg-[#0D1017] border border-gray-800 p-8 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold mb-6">Increase Stake</h3>
            <div className="mb-6">
              <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 mb-2">
                Additional Amount (STX)
              </label>
              <input
                type="number"
                min="0.000001"
                step="0.000001"
                placeholder="0.00"
                className="w-full bg-[#08090B] border border-gray-800 p-4 text-lg font-bold focus:border-blue-500 outline-none transition-all mono"
                value={additionalStake}
                onChange={(e) => setAdditionalStake(e.target.value)}
              />
            </div>
            <div className="flex space-x-4">
              <button
                onClick={() => setShowIncreaseModal(false)}
                className="flex-1 py-3 border border-gray-700 text-gray-300 font-bold uppercase text-sm hover:bg-gray-800"
              >
                Cancel
              </button>
              <button
                onClick={handleIncreaseStake}
                disabled={!additionalStake || actionLoading === 'increase'}
                className="flex-1 py-3 bg-white text-black font-bold uppercase text-sm hover:bg-gray-200 disabled:opacity-50"
              >
                {actionLoading === 'increase' ? 'Increasing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DetailPage;
