import { useState, useEffect } from 'react';
import { useWebSocket } from './hooks/useWebSocket';
import AdminDesk from './components/AdminDesk';
import ProjectionDesk from './components/ProjectionDesk';
import { Layout, Monitor, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const { state, sendAction } = useWebSocket();
  const [view, setView] = useState<'admin' | 'projection'>('admin');
  const [isNavVisible, setIsNavVisible] = useState(false);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      // Show nav if mouse is in the top 60px
      if (e.clientY < 60) {
        setIsNavVisible(true);
      } else {
        setIsNavVisible(false);
      }
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  if (!state) {
    return (
      <div className="min-h-screen bg-[#0B0E14] flex items-center justify-center text-white font-mono">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-blue-500 animate-pulse uppercase tracking-widest text-sm">Initializing Simulation...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0E14] text-white font-sans selection:bg-blue-500 selection:text-white overflow-x-hidden">
      {/* Navigation: Always visible for Admin, Hover-to-reveal for Projection */}
      <AnimatePresence>
        {(view === 'admin' || isNavVisible) && (
          <motion.nav 
            initial={view === 'admin' ? { y: 0 } : { y: -60 }}
            animate={{ y: 0 }}
            exit={{ y: -60 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed top-0 left-0 right-0 h-14 bg-[#013120]/95 backdrop-blur-md text-white flex items-center justify-between px-6 z-[100] border-b border-white/10 shadow-2xl"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded flex items-center justify-center overflow-hidden">
                {state.appLogo ? (
                  <img src={state.appLogo} alt="Logo" className="w-full h-full object-contain" />
                ) : (
                  <Layout className="w-5 h-5 text-white" />
                )}
              </div>
              <span className="font-mono font-bold tracking-tighter text-xl italic uppercase">{state.appName}</span>
            </div>
            
            <div className="flex bg-white/5 p-1 rounded-lg border border-white/10">
              <button
                onClick={() => setView('admin')}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                  view === 'admin' 
                    ? 'bg-blue-500 text-white shadow-lg' 
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                ADMIN DESK
              </button>
              <button
                onClick={() => setView('projection')}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                  view === 'projection' 
                    ? 'bg-blue-500 text-white shadow-lg' 
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                <Monitor className="w-4 h-4" />
                PROJECTION
              </button>
            </div>

            <div className="hidden md:flex items-center gap-4 text-[10px] font-mono opacity-50 uppercase tracking-widest">
              <span>System: Online</span>
              <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse"></span>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      <main className={cn("min-h-screen", view === 'admin' && "pt-14")}>
        {view === 'admin' ? (
          <AdminDesk state={state} sendAction={sendAction} />
        ) : (
          <ProjectionDesk state={state} />
        )}
      </main>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
