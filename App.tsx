
import React from 'react';
import { HashRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import DashboardPage from './pages/DashboardPage';
import CreatePage from './pages/CreatePage';
import DetailPage from './pages/DetailPage';
import { useDoOrPay } from './context/StacksContext';

const NavLink: React.FC<{ to: string, children: React.ReactNode }> = ({ to, children }) => {
  const location = useLocation();
  const isActive = location.pathname === to;
  return (
    <Link
      to={to}
      className={`text-[11px] font-bold uppercase tracking-[0.1em] transition-colors py-1 border-b-2 ${isActive ? 'text-white border-blue-500' : 'text-gray-500 border-transparent hover:text-gray-300'
        }`}
    >
      {children}
    </Link>
  );
};

const AppContent: React.FC = () => {
  const {
    connected,
    address,
    isLoading,
    networkName,
    connectWallet,
    disconnectWallet,
    formatAddress
  } = useDoOrPay();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-gray-800 bg-[#08090B] sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center space-x-10">
            <Link to="/" className="text-sm font-black tracking-tighter uppercase">
              DOOR<span className="text-blue-500">PAY</span>
              <span className="ml-2 px-1.5 py-0.5 bg-gray-800 text-[9px] text-gray-400 font-bold rounded-sm">V1.0</span>
            </Link>

            <nav className="hidden md:flex items-center space-x-8">
              <NavLink to="/">Dashboard</NavLink>
              <NavLink to="/create">Create Commitment</NavLink>
            </nav>
          </div>

          <div className="flex items-center space-x-4">
            <div className="hidden lg:flex flex-col items-end mr-4">
              <span className="text-[9px] uppercase text-gray-600 font-bold tracking-widest leading-none">Status</span>
              <span className={`text-[10px] mono leading-none mt-1 uppercase font-bold ${connected ? 'text-green-500' : 'text-yellow-500'
                }`}>
                {connected ? `${networkName} Connected` : 'Disconnected'}
              </span>
            </div>
            <button
              className={`mono border px-4 py-2 transition-all text-[11px] font-bold ${connected
                  ? 'bg-[#111827] border-gray-800 text-gray-300 hover:bg-gray-800 hover:border-gray-600'
                  : 'bg-blue-600 border-blue-500 text-white hover:bg-blue-700'
                }`}
              onClick={() => connected ? disconnectWallet() : connectWallet()}
              disabled={isLoading}
            >
              {isLoading ? 'CONNECTING...' : connected ? formatAddress(address) : 'CONNECT WALLET'}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-grow max-w-6xl mx-auto w-full px-6 py-10">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/create" element={<CreatePage />} />
          <Route path="/commitment/:id" element={<DetailPage />} />
        </Routes>
      </main>

      <footer className="border-t border-gray-900 bg-[#060708] py-6 mt-16">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-4 text-[10px] font-medium text-gray-600 uppercase tracking-widest">
          <div>DoOrPay Protocol • Non-Custodial Commitments</div>
          <div className="flex items-center space-x-6">
            <span className={`mono ${connected ? 'text-green-500' : 'text-gray-600'}`}>
              {networkName === 'testnet' ? 'Testnet' : 'Mainnet'}
            </span>
            <span className="mono text-gray-800">|</span>
            <a href="#" className="hover:text-gray-400">Documentation</a>
            <a href="#" className="hover:text-gray-400">Contract</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <Router>
      <AppContent />
    </Router>
  );
};

export default App;
