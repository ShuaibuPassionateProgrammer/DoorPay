
import React, { useEffect, useState } from 'react';
import StatsPanel from '../components/StatsPanel';
import CommitmentCard from '../components/CommitmentCard';
import { useDoOrPay } from '../context/StacksContext';

const DashboardPage: React.FC = () => {
  const {
    connected,
    userCommitments,
    commitments,
    userStats,
    isLoading,
    error,
    getTotalForfeited,
    fetchAllCommitments,
    fetchUserCommitments,
    fetchUserStats
  } = useDoOrPay();

  const [totalForfeited, setTotalForfeited] = useState(0);
  const [filter, setFilter] = useState<'all' | 'active' | 'history'>('all');
  const [currentBlock, setCurrentBlock] = useState(0);

  // Fetch total forfeited on mount
  useEffect(() => {
    const fetchData = async () => {
      const forfeited = await getTotalForfeited();
      setTotalForfeited(forfeited);
    };
    fetchData();
  }, [getTotalForfeited]);

  // Fetch current block height
  useEffect(() => {
    const fetchBlockHeight = async () => {
      try {
        const response = await fetch('https://api.mainnet.hiro.so/extended/v1/block?limit=1');
        const data = await response.json();
        if (data.results?.[0]?.height) {
          setCurrentBlock(data.results[0].height);
        }
      } catch (err) {
        console.error('Error fetching block height:', err);
      }
    };
    fetchBlockHeight();
    // Refresh every 30 seconds
    const interval = setInterval(fetchBlockHeight, 30000);
    return () => clearInterval(interval);
  }, []);

  // Determine which commitments to show
  const displayCommitments = connected ? userCommitments : commitments;

  // Filter commitments
  const filteredCommitments = displayCommitments.filter(c => {
    if (filter === 'all') return true;
    if (filter === 'active') return c.status === 'active';
    if (filter === 'history') return c.status === 'completed' || c.status === 'forfeited';
    return true;
  });

  const handleRefresh = async () => {
    await fetchAllCommitments();
    if (connected) {
      await fetchUserCommitments();
      await fetchUserStats();
    }
    const forfeited = await getTotalForfeited();
    setTotalForfeited(forfeited);
  };

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-baseline mb-12 gap-4">
        <div>
          <h1 className="text-4xl font-black tracking-tight mb-2 uppercase italic">Dashboard</h1>
          <p className="text-gray-500 text-xs font-medium uppercase tracking-[0.2em]">
            {connected ? 'Your Commitments & Stats' : 'All Protocol Commitments'}
          </p>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="bg-[#111827] border border-gray-800 px-3 py-1 flex items-center space-x-2 hover:border-gray-600 transition-colors disabled:opacity-50"
          >
            <span className={`text-[10px] mono font-bold text-gray-400 uppercase ${isLoading ? 'animate-pulse' : ''}`}>
              {isLoading ? 'Loading...' : 'Refresh'}
            </span>
          </button>
          <div className="bg-[#111827] border border-gray-800 px-3 py-1 flex items-center space-x-2">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
            <span className="text-[10px] mono font-bold text-gray-400 uppercase">
              Block: {currentBlock > 0 ? currentBlock.toLocaleString() : '--'}
            </span>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-8 p-4 bg-red-500/10 border border-red-500/30 text-red-500 text-sm">
          {error}
        </div>
      )}

      {!connected && (
        <div className="mb-8 p-4 bg-blue-500/10 border border-blue-500/30 text-blue-400 text-sm">
          Connect your wallet to view your personal commitments and stats.
        </div>
      )}

      <StatsPanel
        userStats={userStats}
        totalForfeited={totalForfeited}
        isLoading={isLoading}
      />

      <section>
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-gray-900">
          <div className="flex items-center space-x-3">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-400">
              {connected ? 'Your Commitments' : 'All Commitments'}
            </h2>
            <span className="mono text-[10px] text-gray-700 bg-gray-900 px-2 py-0.5">
              N={filteredCommitments.length}
            </span>
          </div>
          <div className="flex bg-[#111827] p-0.5 border border-gray-800">
            <button
              onClick={() => setFilter('all')}
              className={`text-[9px] font-bold px-3 py-1 uppercase tracking-wider transition-colors ${filter === 'all' ? 'bg-gray-800 text-white' : 'text-gray-600 hover:text-gray-400'
                }`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('active')}
              className={`text-[9px] font-bold px-3 py-1 uppercase tracking-wider transition-colors ${filter === 'active' ? 'bg-gray-800 text-white' : 'text-gray-600 hover:text-gray-400'
                }`}
            >
              Active
            </button>
            <button
              onClick={() => setFilter('history')}
              className={`text-[9px] font-bold px-3 py-1 uppercase tracking-wider transition-colors ${filter === 'history' ? 'bg-gray-800 text-white' : 'text-gray-600 hover:text-gray-400'
                }`}
            >
              History
            </button>
          </div>
        </div>

        {isLoading && filteredCommitments.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-gray-600 text-sm animate-pulse">Loading commitments...</div>
          </div>
        ) : filteredCommitments.length === 0 ? (
          <div className="text-center py-20 bg-[#0D1017] border border-gray-800">
            <div className="text-gray-500 text-sm mb-2">No commitments found</div>
            <p className="text-gray-600 text-xs">
              {connected
                ? 'Create your first commitment to get started!'
                : 'No commitments have been created yet.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCommitments.map((c) => (
              <CommitmentCard
                key={c['commitment-id']}
                commitment={c}
                currentBlock={currentBlock}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default DashboardPage;
