import { useState, useEffect } from 'react';
import { Moon, Sun, Layout, PenTool, Keyboard, CircleDot, Play, Table as TableIcon, Brain, Github, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

// Tabs
import PresetTab from './components/PresetTab';
import CustomBuilderTab from './components/CustomBuilderTab';
import KeypadTab from './components/KeypadTab';
import VennTab from './components/VennTab';
import TTGenTab from './components/TTGenTab';
import ManualTableTab from './components/ManualTableTab';
import AnalyzerTab from './components/AnalyzerTab';

type TabType = 'preset' | 'custom' | 'keypad' | 'venn' | 'ttgen' | 'manualtable' | 'analyzer';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [activeTab, setActiveTab] = useState<TabType>('preset');

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const tabs = [
    { id: 'preset', label: 'Preset (1-50)', icon: Layout },
    { id: 'custom', label: 'Custom Builder', icon: PenTool },
    { id: 'keypad', label: 'Logic Keypad', icon: Keyboard },
    { id: 'venn', label: 'Venn Diagram', icon: CircleDot },
    { id: 'ttgen', label: 'TT Generator', icon: Play },
    { id: 'manualtable', label: 'Manual Table', icon: TableIcon },
    { id: 'analyzer', label: 'Logic Analyzer', icon: Brain },
  ];

  return (
    <div className="min-h-screen bg-bg text-text-main transition-colors duration-300">
      <div className="max-w-6xl mx-auto p-4 md:p-8 relative z-10">
        
        {/* Header */}
        <header className="mb-8 pb-6 border-b border-border flex flex-col md:flex-row md:items-end gap-4 justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl md:text-4xl font-black tracking-tight">
                Logic<span className="text-blue-500 italic">Matrix</span>
                <span className="text-text-muted text-2xl font-light ml-1">Pro</span>
              </h1>
              <button 
                onClick={toggleTheme}
                className="p-2 rounded-full hover:bg-surface border border-border transition-all"
                title="Toggle Theme"
              >
                {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
              </button>
            </div>
            <p className="text-text-muted text-xs mt-2 font-mono uppercase tracking-widest">
              Preset 50 • Custom Builder • Keypad • Venn • TT Gen • Manual Table • Logic Analyzer
            </p>
          </div>
          
          <div className="flex gap-6 text-right">
            <div>
              <div className="text-[10px] text-text-muted uppercase tracking-widest font-mono">Operators</div>
              <div className="font-mono text-blue-500 font-bold text-sm">~ • ∨ ⊃ ≡</div>
            </div>
            <div>
              <div className="text-[10px] text-text-muted uppercase tracking-widest font-mono">Variables</div>
              <div className="font-mono text-purple-500 font-bold text-sm">P Q R S</div>
            </div>
          </div>
        </header>

        {/* Tab Navigation */}
        <nav className="flex gap-2 mb-8 bg-surface/50 p-1.5 rounded-xl border border-border w-fit flex-wrap">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 rounded-lg text-[0.78rem] font-bold uppercase tracking-wider transition-all duration-200 font-mono whitespace-nowrap",
                activeTab === tab.id 
                  ? "bg-blue-500/15 border-2 border-blue-500 text-blue-500" 
                  : "text-text-muted hover:border-border border-2 border-transparent hover:text-text-main"
              )}
            >
              <tab.icon size={16} />
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Tab Content */}
        <main className="relative min-h-[400px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'preset' && <PresetTab />}
              {activeTab === 'custom' && <CustomBuilderTab />}
              {activeTab === 'keypad' && <KeypadTab />}
              {activeTab === 'venn' && <VennTab />}
              {activeTab === 'ttgen' && <TTGenTab />}
              {activeTab === 'manualtable' && <ManualTableTab />}
              {activeTab === 'analyzer' && <AnalyzerTab />}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Footer */}
        <footer className="mt-16 pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4 text-text-muted text-xs font-mono">
          <div className="flex items-center gap-4">
            <span>© 2026 Logic Matrix Pro</span>
            <span className="flex items-center gap-1"><Info size={14} /> Educational Tool</span>
          </div>
          <div className="flex items-center gap-4">
            <a href="#" className="hover:text-blue-500 transition-colors flex items-center gap-1">
              <Github size={14} /> Source
            </a>
            <span>v2.1.0-stable</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
