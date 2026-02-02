
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDoOrPay } from '../context/StacksContext';

// Fix: Moved InputLabel outside of the main component to improve performance
const InputLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 mb-2">{children}</label>
);

const CreatePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    connected,
    balance,
    createCommitment,
    calculateFee,
    MIN_DEADLINE_BLOCKS,
    MAX_DEADLINE_BLOCKS,
    PLATFORM_FEE,
    FEE_DENOMINATOR,
    isLoading,
    error
  } = useDoOrPay();

  const [goal, setGoal] = useState('');
  const [stake, setStake] = useState<number | string>('');
  const [deadline, setDeadline] = useState<number | string>('');
  const [fee, setFee] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (stake) {
      setFee(calculateFee(Number(stake)));
    } else {
      setFee(0);
    }
  }, [stake, calculateFee]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!connected) {
      setSubmitError('Please connect your wallet first');
      return;
    }

    const stakeAmount = Number(stake);
    const deadlineBlocks = Number(deadline);

    if (stakeAmount <= 0) {
      setSubmitError('Stake amount must be greater than 0');
      return;
    }

    if (deadlineBlocks < MIN_DEADLINE_BLOCKS || deadlineBlocks > MAX_DEADLINE_BLOCKS) {
      setSubmitError(`Deadline must be between ${MIN_DEADLINE_BLOCKS} and ${MAX_DEADLINE_BLOCKS} blocks`);
      return;
    }

    if (goal.trim().length === 0) {
      setSubmitError('Please enter a goal');
      return;
    }

    if (balance !== null && stakeAmount > balance) {
      setSubmitError('Insufficient balance');
      return;
    }

    try {
      setSubmitting(true);
      setSubmitError(null);
      await createCommitment(goal, stakeAmount, deadlineBlocks);
      // Navigate to dashboard after successful commitment creation
      navigate('/');
    } catch (err) {
      console.error('Error creating commitment:', err);
      setSubmitError(err instanceof Error ? err.message : 'Failed to create commitment');
    } finally {
      setSubmitting(false);
    }
  };

  const feePercentage = (PLATFORM_FEE / FEE_DENOMINATOR) * 100;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-12">
        <h1 className="text-4xl font-black tracking-tight mb-2 uppercase italic">Create Commitment</h1>
        <p className="text-gray-500 text-xs font-medium uppercase tracking-[0.2em]">Deploy a new commitment to the Stacks blockchain.</p>
      </div>

      {!connected && (
        <div className="mb-8 p-4 bg-yellow-500/10 border border-yellow-500/30 text-yellow-500 text-sm">
          Please connect your wallet to create a commitment.
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="bg-[#0D1017] border border-gray-800 p-10 space-y-8">
          {/* Goal Input */}
          <div className="relative">
            <InputLabel>Goal (UTF-8, max 500 chars)</InputLabel>
            <textarea
              required
              maxLength={500}
              placeholder="E.g. COMPLETE SMART CONTRACT V1"
              className="w-full bg-[#08090B] border border-gray-800 p-4 text-sm font-medium focus:border-blue-500 outline-none transition-all min-h-[120px] resize-none placeholder:text-gray-700"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              disabled={!connected || submitting}
            />
            <div className="absolute bottom-3 right-3 text-[9px] mono text-gray-700 uppercase">
              {goal.length}/500
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8">
            {/* Stake Input */}
            <div className="relative">
              <InputLabel>Stake Amount</InputLabel>
              <div className="flex">
                <input
                  required
                  type="number"
                  min="0.000001"
                  step="0.000001"
                  placeholder="0.00"
                  className="w-full bg-[#08090B] border border-gray-800 p-4 text-lg font-bold focus:border-blue-500 outline-none transition-all mono placeholder:text-gray-700"
                  value={stake}
                  onChange={(e) => setStake(e.target.value)}
                  disabled={!connected || submitting}
                />
                <div className="absolute right-4 top-[50%] -translate-y-[10%] text-[10px] font-bold text-gray-600">STX</div>
              </div>
              {balance !== null && (
                <div className="text-[9px] text-gray-600 mt-2">
                  Balance: <span className="mono">{balance.toFixed(6)} STX</span>
                </div>
              )}
            </div>

            {/* Deadline Input */}
            <div className="relative">
              <InputLabel>Deadline (Blocks from now)</InputLabel>
              <input
                required
                type="number"
                min={MIN_DEADLINE_BLOCKS}
                max={MAX_DEADLINE_BLOCKS}
                placeholder={`${MIN_DEADLINE_BLOCKS}+`}
                className="w-full bg-[#08090B] border border-gray-800 p-4 text-lg font-bold focus:border-blue-500 outline-none transition-all mono placeholder:text-gray-700"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                disabled={!connected || submitting}
              />
              <div className="absolute right-4 top-[50%] -translate-y-[10%] text-[10px] font-bold text-gray-600">BLOCKS</div>
              <div className="text-[9px] text-gray-600 mt-2">
                ~{MIN_DEADLINE_BLOCKS} blocks = 1 day, ~{MAX_DEADLINE_BLOCKS} blocks = 1 year
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 pt-4">
            <div className="bg-[#08090B] border border-gray-800 p-4 flex justify-between items-center">
              <div>
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1">Platform Fee ({feePercentage}%)</span>
                <span className="mono text-xs font-bold text-gray-300">calculate-fee</span>
              </div>
              <div className="text-right">
                <span className="mono text-xl font-bold text-blue-500">+{fee.toFixed(6)}</span>
                <span className="text-[10px] font-bold text-gray-600 uppercase ml-2">STX</span>
              </div>
            </div>
            <p className="text-[9px] text-gray-600 font-bold uppercase tracking-widest leading-relaxed">
              Fees are settled upon successful completion. Forfeiture results in stake being burned to treasury.
            </p>
          </div>

          {(submitError || error) && (
            <div className="p-4 bg-red-500/10 border border-red-500/30 text-red-500 text-sm">
              {submitError || error}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={!connected || submitting || isLoading}
          className="w-full bg-white text-black font-black py-5 hover:bg-gray-200 transition-all uppercase tracking-[0.3em] text-sm flex items-center justify-center space-x-3 group disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span>{submitting ? 'Creating Commitment...' : 'Create Commitment'}</span>
          {!submitting && <span className="group-hover:translate-x-1 transition-transform">→</span>}
        </button>
      </form>
    </div>
  );
};

export default CreatePage;
