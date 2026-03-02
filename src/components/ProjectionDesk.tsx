import { AppState, Team, Company } from '../hooks/useWebSocket';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, TrendingUp, TrendingDown, Activity } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ProjectionDeskProps {
  state: AppState;
}

export default function ProjectionDesk({ state }: ProjectionDeskProps) {
  const sortedTeams = [...state.teams].sort((a, b) => {
    const valA = a.cash + calculatePortfolioValue(a, state.companies);
    const valB = b.cash + calculatePortfolioValue(b, state.companies);
    return valB - valA;
  });

  const isSinglePage = state.companies.length <= 4;

  return (
    <div className={cn(
      "min-h-screen bg-[#0B0E14] text-white p-6 font-sans",
      isSinglePage && "h-screen overflow-hidden"
    )}>
      <div className={cn(
        "grid grid-cols-1 lg:grid-cols-4 gap-8 max-w-[1800px] mx-auto",
        isSinglePage && "h-full"
      )}>
        
        {/* Left Column: Market Graphs (3/4 width) */}
        <div className={cn(
          "lg:col-span-3 space-y-8 flex flex-col",
          isSinglePage && "h-full"
        )}>
          <div className="flex items-center gap-4 mb-2 shrink-0">
            <div className="p-2 bg-blue-500/10 rounded-lg">
              <Activity className="w-6 h-6 text-blue-500" />
            </div>
            <h2 className="text-2xl font-black italic tracking-tighter uppercase text-blue-400">MARKET PROJECTION</h2>
          </div>

          <div className={cn(
            "grid grid-cols-1 md:grid-cols-2 gap-6",
            isSinglePage ? "flex-1 min-h-0" : ""
          )}>
            {state.companies.map((company) => (
              <div 
                key={company.id} 
                className={cn(
                  "bg-[#12161F] border border-white/5 rounded-2xl p-6 relative overflow-hidden group hover:border-white/10 transition-all flex flex-col",
                  isSinglePage && "min-h-0"
                )}
              >
                <div className="relative z-10 flex justify-between items-start mb-4 shrink-0">
                  <div className="space-y-1">
                    <h3 className="font-mono text-[10px] font-bold uppercase tracking-widest text-white/40 italic">{company.sector} // {company.name}</h3>
                    <div className="flex items-baseline gap-3">
                      <span className="text-4xl font-black italic tracking-tighter">₹{company.price.toFixed(1)}</span>
                      <PriceChangeBadge history={company.history} />
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-[8px] font-mono text-white/20 uppercase tracking-widest">Live Stream</span>
                    <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse mt-1 shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                  </div>
                </div>
                
                <div className="flex-1 min-h-0 w-full mt-4">
                  <Sparkline data={company.history} />
                </div>

                <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-blue-500/10 to-transparent" />
              </div>
            ))}
            
            {/* Market Sentiment Widget */}
            <div className={cn(
              "md:col-span-2 bg-[#12161F] border border-white/5 rounded-2xl p-8 flex flex-col justify-center items-center text-center relative overflow-hidden",
              isSinglePage && "min-h-0 py-4"
            )}>
              <div className="absolute inset-0 bg-blue-500/5 pointer-events-none" />
              <span className="relative z-10 font-mono text-[10px] font-bold uppercase tracking-widest text-blue-400 mb-2">Global Market Mood</span>
              <div className={cn(
                "relative z-10 font-black italic uppercase tracking-tighter leading-none text-white",
                isSinglePage ? "text-4xl" : "text-6xl"
              )}>
                {state.marketSentiment > 0.3 ? 'Bullish' : state.marketSentiment < -0.3 ? 'Bearish' : 'Neutral'}
              </div>
              <div className={cn(
                "relative z-10 w-full max-w-2xl bg-white/5 rounded-full overflow-hidden",
                isSinglePage ? "mt-4 h-1.5" : "mt-8 h-2"
              )}>
                <motion.div 
                  className="absolute top-0 bottom-0 bg-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.6)]"
                  initial={false}
                  animate={{ left: `${(state.marketSentiment + 1) * 50}%`, width: '12px' }}
                  transition={{ type: 'spring', stiffness: 100 }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Leaderboard (1/4 width) */}
        <div className={cn(
          "lg:col-span-1",
          isSinglePage && "h-full"
        )}>
          <section className={cn(
            "bg-[#12161F] border border-white/10 rounded-2xl overflow-hidden shadow-2xl flex flex-col",
            isSinglePage ? "h-full" : "sticky top-6"
          )}>
            <div className="bg-blue-500/10 border-b border-white/5 p-5 flex items-center gap-3 shrink-0">
              <Trophy className="w-6 h-6 text-blue-400" />
              <h2 className="font-mono text-xl font-black italic uppercase tracking-tighter text-blue-400">Leaderboard</h2>
            </div>
            
            <div className="p-4 space-y-3 flex-1 overflow-y-auto custom-scrollbar">
              <AnimatePresence mode="popLayout">
                {sortedTeams.map((team, index) => {
                  const totalValue = team.cash + calculatePortfolioValue(team, state.companies);
                  return (
                    <motion.div
                      key={team.id}
                      layout
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                      className={cn(
                        "flex items-center gap-4 p-4 rounded-xl border transition-all",
                        index === 0 
                          ? "bg-blue-500/10 border-blue-500/30 shadow-[0_0_20px_rgba(59,130,246,0.1)]" 
                          : "bg-[#0B0E14]/50 border-white/5"
                      )}
                    >
                      <div className={cn(
                        "w-10 h-10 flex items-center justify-center font-mono font-black text-xl italic rounded-lg border shrink-0",
                        index === 0 ? "bg-blue-500 text-white border-blue-400" : "bg-[#12161F] text-white/40 border-white/5"
                      )}>
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-mono font-bold uppercase tracking-tight text-xs truncate">{team.name}</h3>
                        <div className="flex justify-between items-baseline">
                          <span className="text-[8px] font-mono uppercase opacity-30">Net Worth</span>
                          <span className="font-mono font-bold text-emerald-500 text-sm">₹{totalValue.toLocaleString(undefined, { minimumFractionDigits: 0 })}</span>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            <div className="p-5 border-t border-white/5 bg-[#0B0E14]/30 shrink-0">
              <div className="flex justify-between items-center text-[9px] font-mono uppercase font-bold text-white/40">
                <span>Total Market Cap</span>
                <span className="text-white">₹{state.companies.reduce((acc, c) => acc + c.price * 1000, 0).toLocaleString()}</span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function Sparkline({ data }: { data: number[] }) {
  if (data.length < 2) return null;
  
  const min = Math.min(...data) * 0.98;
  const max = Math.max(...data) * 1.02;
  const range = max - min;
  
  const width = 400;
  const height = 100;
  
  const points = data.map((val, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((val - min) / range) * height;
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible" preserveAspectRatio="none">
      <defs>
        <linearGradient id="spark-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d={`M 0,${height} L ${points} L ${width},${height} Z`}
        fill="url(#spark-gradient)"
      />
      <polyline
        fill="none"
        stroke="#10b981"
        strokeWidth="2.5"
        strokeLinejoin="round"
        points={points}
      />
      <motion.circle
        initial={false}
        animate={{ cx: width, cy: height - ((data[data.length - 1] - min) / range) * height }}
        r="3"
        fill="#10b981"
        className="drop-shadow-[0_0_8px_rgba(16,185,129,0.8)]"
      />
    </svg>
  );
}

function PriceChangeBadge({ history }: { history: number[] }) {
  if (history.length < 2) return null;
  const current = history[history.length - 1];
  const prev = history[history.length - 2];
  const diff = current - prev;
  const percent = (diff / prev) * 100;

  return (
    <div className={cn(
      "px-2 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1",
      diff >= 0 ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"
    )}>
      {diff >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
      {Math.abs(percent).toFixed(1)}%
    </div>
  );
}

function calculatePortfolioValue(team: Team, companies: Company[]) {
  return Object.entries(team.portfolio).reduce((total, [compId, shares]) => {
    const company = companies.find(c => c.id === compId);
    return total + (company ? company.price * shares : 0);
  }, 0);
}
