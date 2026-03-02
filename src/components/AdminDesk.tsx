import React, { useState, useMemo } from 'react';
import { AppState, Team, Company, TradeLog } from '../hooks/useWebSocket';
import { 
  TrendingUp, TrendingDown, Users, Briefcase, RefreshCw, 
  Plus, Trash2, History, LayoutDashboard, Settings, 
  ArrowRightLeft, AlertTriangle, Search, Filter
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface AdminDeskProps {
  state: AppState;
  sendAction: (action: any) => void;
}

type AdminTab = 'trading' | 'assets' | 'market' | 'logs' | 'settings';

export default function AdminDesk({ state, sendAction }: AdminDeskProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('trading');
  const [selectedTeamId, setSelectedTeamId] = useState<string>(state.teams[0].id);
  const [tradeQuantities, setTradeQuantities] = useState<Record<string, string>>({});
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editingCashId, setEditingCashId] = useState<string | null>(null);
  const [tempTeamName, setTempTeamName] = useState('');
  const [tempCash, setTempCash] = useState('');
  const [isAddingTeam, setIsAddingTeam] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');

  const selectedTeam = state.teams.find(t => t.id === selectedTeamId) || state.teams[0];

  const handleTrade = (companyId: string, side: 'buy' | 'sell', isAdmin: boolean = false) => {
    const qty = parseInt(tradeQuantities[companyId] || '0');
    if (qty > 0) {
      sendAction({ type: 'TRADE', teamId: selectedTeamId, companyId, amount: qty, side, isAdmin });
      setTradeQuantities(prev => ({ ...prev, [companyId]: '' }));
    }
  };

  const handleResetShares = (companyId: string) => {
    if (confirm(`Are you sure you want to reset ${selectedTeam.name}'s shares for this company?`)) {
      sendAction({ type: 'RESET_TEAM_SHARES', teamId: selectedTeamId, companyId });
    }
  };

  const handleUpdateTeamName = () => {
    if (editingTeamId && tempTeamName.trim()) {
      sendAction({ type: 'UPDATE_TEAM_NAME', teamId: editingTeamId, name: tempTeamName.trim() });
      setEditingTeamId(null);
    }
  };

  const handleUpdateCash = () => {
    if (editingCashId && !isNaN(parseFloat(tempCash))) {
      sendAction({ type: 'UPDATE_CASH', teamId: editingCashId, cash: parseFloat(tempCash) });
      setEditingCashId(null);
    }
  };

  const handleAddTeam = () => {
    if (newTeamName.trim()) {
      sendAction({ type: 'ADD_TEAM', name: newTeamName.trim() });
      setNewTeamName('');
      setIsAddingTeam(false);
    }
  };

  const handleDeleteTeam = (teamId: string) => {
    if (state.teams.length <= 1) {
      alert("Cannot delete the last team.");
      return;
    }
    if (confirm(`Are you sure you want to delete ${state.teams.find(t => t.id === teamId)?.name} completely?`)) {
      sendAction({ type: 'DELETE_TEAM', teamId });
      if (selectedTeamId === teamId) {
        setSelectedTeamId(state.teams.find(t => t.id !== teamId)!.id);
      }
    }
  };

  const handleQtyChange = (companyId: string, value: string) => {
    setTradeQuantities(prev => ({ ...prev, [companyId]: value }));
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-white p-6 font-sans">
      {/* Sidebar Navigation */}
      <div className="fixed left-0 top-14 bottom-0 w-20 bg-[#12161F] border-r border-white/5 flex flex-col items-center py-8 gap-8 z-40">
        <NavButton active={activeTab === 'trading'} onClick={() => setActiveTab('trading')} icon={<LayoutDashboard />} label="Trade" />
        <NavButton active={activeTab === 'assets'} onClick={() => setActiveTab('assets')} icon={<Briefcase />} label="Assets" />
        <NavButton active={activeTab === 'market'} onClick={() => setActiveTab('market')} icon={<Settings />} label="Market" />
        <NavButton active={activeTab === 'logs'} onClick={() => setActiveTab('logs')} icon={<History />} label="Logs" />
        <NavButton active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} icon={<Settings />} label="Settings" />
      </div>

      <div className="ml-20 max-w-[1400px] mx-auto">
        {activeTab === 'trading' && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Team Header */}
            <div className="space-y-4">
              <div className="flex justify-between items-end">
                <div className="space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-blue-400 italic">TEAM NAME</span>
                  <div className="bg-[#12161F] border border-white/10 rounded-xl px-6 py-4 min-w-[400px] flex justify-between items-center group">
                    {editingTeamId === selectedTeam.id ? (
                      <div className="flex gap-2 flex-1">
                        <input 
                          value={tempTeamName}
                          onChange={e => setTempTeamName(e.target.value)}
                          className="bg-[#0B0E14] border border-white/10 rounded-lg px-3 py-1 flex-1 focus:outline-none focus:border-blue-500"
                          autoFocus
                          onKeyDown={e => e.key === 'Enter' && handleUpdateTeamName()}
                        />
                        <button onClick={handleUpdateTeamName} className="bg-blue-500 px-3 py-1 rounded-lg text-xs font-bold">Save</button>
                        <button onClick={() => setEditingTeamId(null)} className="text-xs text-white/40">Cancel</button>
                      </div>
                    ) : (
                      <h1 
                        className="text-3xl font-black italic tracking-tighter text-blue-400 uppercase cursor-pointer hover:text-blue-300 transition-colors"
                        onClick={() => {
                          setEditingTeamId(selectedTeam.id);
                          setTempTeamName(selectedTeam.name);
                        }}
                      >
                        {selectedTeam.name}
                      </h1>
                    )}
                    <button onClick={() => sendAction({ type: 'RESET' })} className="p-2 hover:bg-white/5 rounded-lg transition-colors opacity-40 group-hover:opacity-100">
                      <RefreshCw className="w-5 h-5" />
                    </button>
                    <button 
                      onClick={() => handleDeleteTeam(selectedTeam.id)} 
                      className="p-2 hover:bg-red-500/20 text-red-500/40 hover:text-red-500 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                      title="Delete Team Completely"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                
                <div className="flex gap-2 flex-wrap justify-end">
                  {state.teams.map(t => (
                    <button 
                      key={t.id}
                      onClick={() => setSelectedTeamId(t.id)}
                      className={cn(
                        "px-4 py-2 rounded-lg text-[10px] font-mono font-bold uppercase border transition-all",
                        selectedTeamId === t.id ? "bg-blue-500 border-blue-500 text-white" : "bg-[#12161F] border-white/10 text-white/40 hover:text-white"
                      )}
                    >
                      {t.name.split(' ')[0]}
                    </button>
                  ))}
                  <button 
                    onClick={() => setIsAddingTeam(true)}
                    className="px-4 py-2 rounded-lg text-[10px] font-mono font-bold uppercase border bg-emerald-500/10 border-emerald-500/20 text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>

                {isAddingTeam && (
                  <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6">
                    <div className="bg-[#12161F] border border-white/10 rounded-2xl p-8 w-full max-w-md space-y-6">
                      <h3 className="text-2xl font-black italic uppercase tracking-tighter">New Team</h3>
                      <div className="space-y-4">
                        <input 
                          placeholder="Team Name" 
                          value={newTeamName}
                          onChange={e => setNewTeamName(e.target.value)}
                          className="w-full bg-[#0B0E14] border border-white/5 rounded-xl px-4 py-3 focus:outline-none"
                          autoFocus
                          onKeyDown={e => e.key === 'Enter' && handleAddTeam()}
                        />
                      </div>
                      <div className="flex gap-4">
                        <button onClick={() => setIsAddingTeam(false)} className="flex-1 py-3 rounded-xl font-bold uppercase text-white/40 hover:text-white">Cancel</button>
                        <button onClick={handleAddTeam} className="flex-1 py-3 bg-emerald-500 rounded-xl font-black italic uppercase tracking-widest">Create</button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-mono uppercase tracking-widest text-white/40 italic">BALANCE</span>
                <div className="bg-[#12161F] border border-white/10 rounded-xl px-6 py-6">
                  {editingCashId === selectedTeam.id ? (
                    <div className="flex items-center gap-4">
                      <input 
                        type="number"
                        value={tempCash}
                        onChange={e => setTempCash(e.target.value)}
                        className="bg-[#0B0E14] border border-white/10 rounded-xl px-4 py-3 text-3xl font-black text-emerald-500 w-64 focus:outline-none focus:border-emerald-500"
                        autoFocus
                        onKeyDown={e => e.key === 'Enter' && handleUpdateCash()}
                      />
                      <button onClick={handleUpdateCash} className="bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold uppercase tracking-widest">Save</button>
                      <button onClick={() => setEditingCashId(null)} className="text-white/40 font-bold uppercase tracking-widest">Cancel</button>
                    </div>
                  ) : (
                    <div 
                      className="flex items-baseline gap-2 cursor-pointer group/cash"
                      onClick={() => {
                        setEditingCashId(selectedTeam.id);
                        setTempCash(selectedTeam.cash.toString());
                      }}
                    >
                      <span className="text-5xl font-black text-emerald-500 tracking-tighter group-hover/cash:text-emerald-400 transition-colors">
                        {Math.floor(selectedTeam.cash).toLocaleString()}
                      </span>
                      <span className="text-emerald-500/50 font-mono text-sm">INR</span>
                      <Settings className="w-4 h-4 text-white/10 group-hover/cash:text-white/40 ml-2" />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Stock Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {state.companies.map(company => (
                <StockCard 
                  key={company.id} 
                  company={company} 
                  sharesOwned={selectedTeam.portfolio[company.id] || 0}
                  qty={tradeQuantities[company.id] || ''}
                  onQtyChange={(val) => handleQtyChange(company.id, val)}
                  onTrade={(side, isAdmin) => handleTrade(company.id, side, isAdmin)}
                  onReset={() => handleResetShares(company.id)}
                />
              ))}
            </div>
          </div>
        )}

        {activeTab === 'assets' && (
          <AssetManagementDesk state={state} sendAction={sendAction} />
        )}

        {activeTab === 'market' && (
          <MarketControls state={state} sendAction={sendAction} />
        )}

        {activeTab === 'logs' && (
          <TradeLogSection logs={state.logs} />
        )}

        {activeTab === 'settings' && (
          <SettingsDesk state={state} sendAction={sendAction} />
        )}
      </div>
    </div>
  );
}

interface NavButtonProps {
  key?: string | number;
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}

function NavButton({ active, onClick, icon, label }: NavButtonProps) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 transition-all",
        active ? "text-blue-400" : "text-white/20 hover:text-white/60"
      )}
    >
      <div className={cn("p-3 rounded-xl transition-all", active ? "bg-blue-500/10 shadow-[0_0_20px_rgba(59,130,246,0.2)]" : "")}>
        {React.cloneElement(icon as React.ReactElement, { className: "w-6 h-6" })}
      </div>
      <span className="text-[9px] font-mono font-bold uppercase tracking-widest">{label}</span>
    </button>
  );
}

interface StockCardProps {
  key?: string | number;
  company: Company;
  sharesOwned: number;
  qty: string;
  onQtyChange: (v: string) => void;
  onTrade: (side: 'buy' | 'sell', isAdmin: boolean) => void;
  onReset: () => void;
}

function StockCard({ company, sharesOwned, qty, onQtyChange, onTrade, onReset }: StockCardProps) {
  return (
    <div className="bg-[#12161F] border border-white/5 rounded-2xl p-6 space-y-6 group hover:border-white/10 transition-all">
      <div className="flex justify-between items-start">
        <div className="space-y-1">
          <h3 className="text-sm font-black italic tracking-widest text-white/60 uppercase">{company.name}</h3>
          <div className="text-xs font-mono text-emerald-500/80">₹ {company.price.toFixed(1)}</div>
        </div>
        <div className="bg-blue-500/10 border border-blue-500/20 px-3 py-1 rounded-full">
          <span className="text-[10px] font-mono font-bold text-blue-400 uppercase tracking-tighter">OWNED: {sharesOwned}</span>
        </div>
      </div>

      <div className="bg-[#0B0E14] border border-white/5 rounded-xl px-4 py-3">
        <input 
          type="number" 
          placeholder="Qty..." 
          value={qty}
          onChange={(e) => onQtyChange(e.target.value)}
          className="bg-transparent w-full text-xl font-mono focus:outline-none placeholder:text-white/10"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <button 
          onClick={() => onTrade('buy', false)}
          className="bg-[#00A36C] hover:bg-[#008F5D] text-white font-black italic uppercase tracking-widest py-4 rounded-xl shadow-[0_4px_0_0_#006B44] active:translate-y-1 active:shadow-none transition-all"
        >
          BUY
        </button>
        <button 
          onClick={() => onTrade('sell', false)}
          className="bg-[#E3242B] hover:bg-[#C41E24] text-white font-black italic uppercase tracking-widest py-4 rounded-xl shadow-[0_4px_0_0_#9B171B] active:translate-y-1 active:shadow-none transition-all"
        >
          SELL
        </button>
      </div>

      <div className="flex justify-between items-center pt-2 border-t border-white/5">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono font-bold text-white/20 uppercase tracking-widest">OVERRIDE: {sharesOwned}</span>
          <button 
            onClick={onReset}
            className="p-1 text-red-500/40 hover:text-red-500 transition-colors"
            title="Reset Shares"
          >
            <RefreshCw className="w-3 h-3" />
          </button>
        </div>
        <div className="flex gap-2">
          <button onClick={() => onTrade('buy', true)} className="text-[9px] font-mono text-emerald-500/40 hover:text-emerald-500 uppercase">Admin Buy</button>
          <button onClick={() => onTrade('sell', true)} className="text-[9px] font-mono text-red-500/40 hover:text-red-500 uppercase">Admin Sell</button>
        </div>
      </div>
    </div>
  );
}

function AssetManagementDesk({ state, sendAction }: { state: AppState, sendAction: (a: any) => void }) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingCompId, setEditingCompId] = useState<string | null>(null);
  const [newComp, setNewComp] = useState({ name: '', sector: '', price: '' });

  const handleAdd = () => {
    if (newComp.name && newComp.price) {
      sendAction({ type: 'ADD_COMPANY', ...newComp, price: parseFloat(newComp.price) });
      setNewComp({ name: '', sector: '', price: '' });
      setIsAdding(false);
    }
  };

  const handleUpdate = () => {
    if (editingCompId && newComp.name && newComp.price) {
      sendAction({ 
        type: 'UPDATE_COMPANY', 
        companyId: editingCompId, 
        name: newComp.name, 
        sector: newComp.sector, 
        price: parseFloat(newComp.price) 
      });
      setNewComp({ name: '', sector: '', price: '' });
      setEditingCompId(null);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-emerald-500/10 rounded-xl">
            <Briefcase className="w-8 h-8 text-emerald-500" />
          </div>
          <h2 className="text-3xl font-black italic tracking-tighter uppercase text-emerald-500">ASSET MANAGEMENT DESK</h2>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="bg-[#00A36C] hover:bg-[#008F5D] text-white font-black italic uppercase tracking-widest px-6 py-3 rounded-xl flex items-center gap-2 transition-all"
        >
          <Plus className="w-5 h-5" />
          ADD COMPANY
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {state.companies.map(company => (
          <div key={company.id} className="bg-[#12161F] border border-white/5 rounded-2xl p-6 space-y-4 relative group">
            <div className="absolute top-4 right-4 flex gap-2">
              <button 
                onClick={() => {
                  setEditingCompId(company.id);
                  setNewComp({ name: company.name, sector: company.sector, price: company.price.toString() });
                }}
                className="p-2 text-white/10 hover:text-blue-400 transition-colors"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button 
                onClick={() => sendAction({ type: 'DELETE_COMPANY', companyId: company.id })}
                className="p-2 text-white/10 hover:text-red-500 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="space-y-1">
                <span className="text-[9px] font-mono uppercase tracking-widest text-white/20 italic">STOCK NAME</span>
                <div className="bg-[#0B0E14] border border-white/5 rounded-xl px-4 py-3 font-black text-white/80 uppercase tracking-widest">
                  {company.name}
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[9px] font-mono uppercase tracking-widest text-white/20 italic">SECTOR</span>
                <div className="bg-[#0B0E14] border border-white/5 rounded-xl px-4 py-3 font-mono text-white/40 uppercase">
                  {company.sector}
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[9px] font-mono uppercase tracking-widest text-white/20 italic">PRICE (₹)</span>
                <div className="bg-[#0B0E14] border border-white/5 rounded-xl px-4 py-3 text-2xl font-black text-emerald-500">
                  {company.price.toFixed(1)}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {(isAdding || editingCompId) && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <div className="bg-[#12161F] border border-white/10 rounded-2xl p-8 w-full max-w-md space-y-6">
            <h3 className="text-2xl font-black italic uppercase tracking-tighter">
              {editingCompId ? 'Edit Asset' : 'New Asset'}
            </h3>
            <div className="space-y-4">
              <input 
                placeholder="Stock Name" 
                value={newComp.name}
                onChange={e => setNewComp(p => ({ ...p, name: e.target.value }))}
                className="w-full bg-[#0B0E14] border border-white/5 rounded-xl px-4 py-3 focus:outline-none"
              />
              <input 
                placeholder="Sector" 
                value={newComp.sector}
                onChange={e => setNewComp(p => ({ ...p, sector: e.target.value }))}
                className="w-full bg-[#0B0E14] border border-white/5 rounded-xl px-4 py-3 focus:outline-none"
              />
              <input 
                placeholder="Initial Price" 
                type="number"
                value={newComp.price}
                onChange={e => setNewComp(p => ({ ...p, price: e.target.value }))}
                className="w-full bg-[#0B0E14] border border-white/5 rounded-xl px-4 py-3 focus:outline-none"
              />
            </div>
            <div className="flex gap-4">
              <button 
                onClick={() => {
                  setIsAdding(false);
                  setEditingCompId(null);
                  setNewComp({ name: '', sector: '', price: '' });
                }} 
                className="flex-1 py-3 rounded-xl font-bold uppercase text-white/40 hover:text-white"
              >
                Cancel
              </button>
              <button 
                onClick={editingCompId ? handleUpdate : handleAdd} 
                className="flex-1 py-3 bg-emerald-500 rounded-xl font-black italic uppercase tracking-widest"
              >
                {editingCompId ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MarketControls({ state, sendAction }: { state: AppState, sendAction: (a: any) => void }) {
  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-[#12161F] border border-white/5 rounded-2xl p-8 space-y-8">
        <h3 className="text-center text-[10px] font-mono font-bold uppercase tracking-[0.3em] text-blue-400">MARKET MOOD</h3>
        
        <div className="grid grid-cols-3 gap-4">
          <MoodButton 
            active={state.marketSentiment < -0.3} 
            onClick={() => sendAction({ type: 'UPDATE_SENTIMENT', sentiment: -0.6 })}
            label="BEAR" 
          />
          <MoodButton 
            active={state.marketSentiment >= -0.3 && state.marketSentiment <= 0.3} 
            onClick={() => sendAction({ type: 'UPDATE_SENTIMENT', sentiment: 0 })}
            label="NEUTRAL" 
            primary
          />
          <MoodButton 
            active={state.marketSentiment > 0.3} 
            onClick={() => sendAction({ type: 'UPDATE_SENTIMENT', sentiment: 0.6 })}
            label="BULL" 
          />
        </div>

        <button 
          onClick={() => sendAction({ type: 'MARKET_SHOCK', magnitude: 0.1 })}
          className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black italic uppercase tracking-widest py-6 rounded-2xl shadow-[0_6px_0_0_#1E40AF] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-4"
        >
          <ArrowRightLeft className="w-6 h-6" />
          DELIVER CASE
        </button>
      </div>

      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-black italic tracking-tighter uppercase text-blue-400">BULLETIN CONTROLLER</h2>
          <div className="flex gap-2">
            <button className="bg-[#12161F] border border-white/5 px-4 py-2 rounded-lg text-[10px] font-mono font-bold uppercase text-white/40">Prev</button>
            <div className="bg-[#12161F] border border-white/5 px-4 py-2 rounded-lg text-[10px] font-mono font-bold uppercase">1/5</div>
            <button className="bg-[#12161F] border border-white/5 px-4 py-2 rounded-lg text-[10px] font-mono font-bold uppercase">Next</button>
          </div>
        </div>
        
        <div className="bg-[#12161F] border border-white/5 rounded-2xl p-8 h-40 flex items-center justify-center border-dashed">
          <span className="text-white/10 font-mono text-sm uppercase tracking-widest">No active bulletins</span>
        </div>
      </div>

      <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-8 space-y-6">
        <div className="flex items-center gap-3 text-red-500">
          <AlertTriangle className="w-6 h-6" />
          <h3 className="text-xl font-black italic uppercase tracking-tighter">Market Shocks</h3>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <button 
            onClick={() => sendAction({ type: 'MARKET_SHOCK', magnitude: 0.2 })}
            className="py-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-500 font-bold uppercase tracking-widest hover:bg-emerald-500 hover:text-white transition-all"
          >
            Positive Shock (+20%)
          </button>
          <button 
            onClick={() => sendAction({ type: 'MARKET_SHOCK', magnitude: -0.2 })}
            className="py-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-500 font-bold uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all"
          >
            Negative Shock (-20%)
          </button>
        </div>
      </div>
    </div>
  );
}

interface MoodButtonProps {
  key?: string | number;
  active: boolean;
  onClick: () => void;
  label: string;
  primary?: boolean;
}

function MoodButton({ active, onClick, label, primary }: MoodButtonProps) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "py-4 rounded-xl font-black italic uppercase tracking-widest transition-all border",
        active 
          ? (primary ? "bg-blue-600 border-blue-500 text-white shadow-[0_0_30px_rgba(37,99,235,0.3)]" : "bg-white/10 border-white/20 text-white")
          : "bg-[#12161F] border-white/5 text-white/20 hover:text-white/40"
      )}
    >
      {label}
    </button>
  );
}

function TradeLogSection({ logs }: { logs: TradeLog[] }) {
  const [filter, setFilter] = useState('');
  
  const filteredLogs = useMemo(() => {
    return logs.filter(log => 
      log.teamName.toLowerCase().includes(filter.toLowerCase()) ||
      log.companyName.toLowerCase().includes(filter.toLowerCase())
    );
  }, [logs, filter]);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-blue-500/10 rounded-xl">
            <History className="w-8 h-8 text-blue-500" />
          </div>
          <h2 className="text-3xl font-black italic tracking-tighter uppercase text-blue-400">HISTORICAL TRADE LOG</h2>
        </div>
        
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
          <input 
            placeholder="Search logs..." 
            value={filter}
            onChange={e => setFilter(e.target.value)}
            className="bg-[#12161F] border border-white/5 rounded-xl pl-12 pr-6 py-3 w-80 focus:outline-none focus:border-white/20 transition-all"
          />
        </div>
      </div>

      <div className="bg-[#12161F] border border-white/5 rounded-2xl overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#0B0E14] border-b border-white/5">
              <th className="px-6 py-4 text-[10px] font-mono font-bold uppercase tracking-widest text-white/40">Timestamp</th>
              <th className="px-6 py-4 text-[10px] font-mono font-bold uppercase tracking-widest text-white/40">Team</th>
              <th className="px-6 py-4 text-[10px] font-mono font-bold uppercase tracking-widest text-white/40">Asset</th>
              <th className="px-6 py-4 text-[10px] font-mono font-bold uppercase tracking-widest text-white/40">Type</th>
              <th className="px-6 py-4 text-[10px] font-mono font-bold uppercase tracking-widest text-white/40 text-right">Qty</th>
              <th className="px-6 py-4 text-[10px] font-mono font-bold uppercase tracking-widest text-white/40 text-right">Price</th>
              <th className="px-6 py-4 text-[10px] font-mono font-bold uppercase tracking-widest text-white/40 text-center">Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filteredLogs.map(log => (
              <tr key={log.id} className="hover:bg-white/[0.02] transition-colors">
                <td className="px-6 py-4 font-mono text-[11px] text-white/40">
                  {new Date(log.timestamp).toLocaleTimeString()}
                </td>
                <td className="px-6 py-4 font-bold text-sm uppercase tracking-tight">{log.teamName}</td>
                <td className="px-6 py-4 font-black italic text-xs uppercase tracking-widest text-blue-400">{log.companyName}</td>
                <td className="px-6 py-4">
                  <span className={cn(
                    "px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase",
                    log.side === 'buy' ? "bg-emerald-500/10 text-emerald-500" : "bg-red-500/10 text-red-500"
                  )}>
                    {log.side}
                  </span>
                </td>
                <td className="px-6 py-4 font-mono text-sm text-right">{log.quantity}</td>
                <td className="px-6 py-4 font-mono text-sm text-right text-emerald-500">₹{log.price.toFixed(1)}</td>
                <td className="px-6 py-4 text-center">
                  {log.isAdmin ? (
                    <span className="text-[9px] font-mono font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded uppercase">Admin</span>
                  ) : (
                    <span className="text-[9px] font-mono font-bold text-white/20 uppercase">User</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredLogs.length === 0 && (
          <div className="py-20 text-center text-white/10 font-mono text-sm uppercase tracking-widest">
            No trade logs found
          </div>
        )}
      </div>
    </div>
  );
}

function SettingsDesk({ state, sendAction }: { state: AppState, sendAction: (a: any) => void }) {
  const [tempName, setTempName] = useState(state.appName);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        sendAction({ type: 'UPDATE_APP_CONFIG', appLogo: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center gap-4">
        <div className="p-3 bg-blue-500/10 rounded-xl">
          <Settings className="w-8 h-8 text-blue-500" />
        </div>
        <h2 className="text-3xl font-black italic tracking-tighter uppercase text-blue-400">APPLICATION SETTINGS</h2>
      </div>

      <div className="bg-[#12161F] border border-white/5 rounded-2xl p-8 space-y-8 max-w-2xl">
        <div className="space-y-4">
          <div className="space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-widest text-white/40 italic">APPLICATION NAME</span>
            <div className="flex gap-4">
              <input 
                value={tempName}
                onChange={e => setTempName(e.target.value)}
                className="bg-[#0B0E14] border border-white/10 rounded-xl px-4 py-3 flex-1 focus:outline-none focus:border-blue-500 text-xl font-black italic uppercase tracking-tighter"
                placeholder="Enter App Name..."
              />
              <button 
                onClick={() => sendAction({ type: 'UPDATE_APP_CONFIG', appName: tempName })}
                className="bg-blue-500 hover:bg-blue-400 text-white font-black italic uppercase tracking-widest px-8 py-3 rounded-xl transition-all"
              >
                SAVE
              </button>
            </div>
          </div>

          <div className="space-y-1 pt-4">
            <span className="text-[10px] font-mono uppercase tracking-widest text-white/40 italic">APPLICATION LOGO</span>
            <div className="flex items-center gap-6 bg-[#0B0E14] border border-white/5 rounded-2xl p-6">
              <div className="w-24 h-24 bg-[#12161F] border border-white/10 rounded-xl flex items-center justify-center overflow-hidden">
                {state.appLogo ? (
                  <img src={state.appLogo} alt="App Logo" className="w-full h-full object-contain" />
                ) : (
                  <LayoutDashboard className="w-10 h-10 text-white/10" />
                )}
              </div>
              <div className="space-y-3">
                <p className="text-xs font-mono text-white/40 uppercase tracking-widest">Upload PNG Logo (Transparent preferred)</p>
                <label className="inline-block bg-white/5 hover:bg-white/10 border border-white/10 px-6 py-2 rounded-lg text-[10px] font-mono font-bold uppercase tracking-widest cursor-pointer transition-all">
                  Choose File
                  <input type="file" accept="image/png" className="hidden" onChange={handleLogoUpload} />
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-blue-500/5 border border-blue-500/10 rounded-2xl p-8 space-y-4 max-w-2xl">
        <h3 className="text-sm font-black italic uppercase tracking-widest text-blue-400">PREVIEW</h3>
        <div className="flex items-center gap-4 bg-[#12161F] p-6 rounded-xl border border-white/5">
          {state.appLogo && <img src={state.appLogo} alt="Logo" className="w-10 h-10 object-contain" />}
          <span className="text-3xl font-black italic tracking-tighter uppercase text-white">{state.appName}</span>
        </div>
      </div>
    </div>
  );
}
