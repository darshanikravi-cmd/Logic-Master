import React, { useState, useRef, useEffect } from 'react';
import { Undo, RotateCcw, MousePointer2, X as XIcon } from 'lucide-react';
import { cn } from '../lib/utils';

type RegionCode = "100" | "010" | "001" | "110" | "011" | "101" | "111";
type Mode = 'p1' | 'p2' | 'x';

interface RegionState {
  p1: boolean;
  p2: boolean;
}

interface XMark {
  x: number;
  y: number;
}

export default function VennTab() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<Mode>('p1');
  const [regions, setRegions] = useState<Record<RegionCode, RegionState>>({
    "100": { p1: false, p2: false },
    "010": { p1: false, p2: false },
    "001": { p1: false, p2: false },
    "110": { p1: false, p2: false },
    "011": { p1: false, p2: false },
    "101": { p1: false, p2: false },
    "111": { p1: false, p2: false }
  });
  const [xMarks, setXMarks] = useState<XMark[]>([]);
  const [history, setHistory] = useState<{ regions: Record<RegionCode, RegionState>, xMarks: XMark[] }[]>([]);

  const R = 125;
  const XC = 280;
  const YC = 200;
  const OFF = 70;
  const circles = {
    S: { x: XC - OFF, y: YC - OFF / 1.5 },
    P: { x: XC + OFF, y: YC - OFF / 1.5 },
    M: { x: XC, y: YC + OFF }
  };

  useEffect(() => {
    draw();
  }, [regions, xMarks]);

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Shading
    Object.entries(regions).forEach(([code, r]) => {
      const region = r as RegionState;
      if (region.p1 || region.p2) drawRegion(ctx, code as RegionCode, region.p1, region.p2);
    });

    // Draw Circle Outlines
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#334155';
    Object.entries(circles).forEach(([_, p]) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, R, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Labels
    ctx.font = 'bold 20px "Fira Code", monospace';
    ctx.textAlign = 'center';
    
    ctx.fillStyle = '#a78bfa';
    ctx.fillText('S', circles.S.x - R - 22, circles.S.y);
    
    ctx.fillStyle = '#4f8ef7';
    ctx.fillText('P', circles.P.x + R + 22, circles.P.y);
    
    ctx.fillStyle = '#34d399';
    ctx.fillText('M', circles.M.x, circles.M.y + R + 24);

    // X Marks
    xMarks.forEach(m => {
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 4;
      const sz = 10;
      ctx.beginPath();
      ctx.moveTo(m.x - sz, m.y - sz); ctx.lineTo(m.x + sz, m.y + sz);
      ctx.moveTo(m.x + sz, m.y - sz); ctx.lineTo(m.x - sz, m.y + sz);
      ctx.stroke();
      ctx.restore();
    });
  };

  const drawRegion = (ctx: CanvasRenderingContext2D, code: RegionCode, h: boolean, v: boolean) => {
    ctx.save();
    const [s, p, m] = code.split('').map(b => b === '1');
    
    const clips = [
      { x: circles.S.x, y: circles.S.y, inside: s },
      { x: circles.P.x, y: circles.P.y, inside: p },
      { x: circles.M.x, y: circles.M.y, inside: m }
    ];

    clips.forEach(({ x, y, inside }) => {
      ctx.beginPath();
      if (!inside) {
        ctx.rect(0, 0, canvasRef.current!.width, canvasRef.current!.height);
      }
      ctx.arc(x, y, R, 0, Math.PI * 2);
      ctx.clip(inside ? 'nonzero' : 'evenodd');
    });

    const gap = 5;
    if (h) {
      ctx.strokeStyle = v ? '#475569' : '#1e40af';
      ctx.lineWidth = 1;
      for (let y = 0; y < canvasRef.current!.height; y += gap) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvasRef.current!.width, y); ctx.stroke();
      }
    }
    if (v) {
      ctx.strokeStyle = h ? '#94a3b8' : '#1e3a5f';
      ctx.lineWidth = 1;
      for (let x = 0; x < canvasRef.current!.width; x += gap) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvasRef.current!.height); ctx.stroke();
      }
    }
    ctx.restore();
  };

  const getRegion = (x: number, y: number): RegionCode | null => {
    const inS = Math.hypot(x - circles.S.x, y - circles.S.y) < R;
    const inP = Math.hypot(x - circles.P.x, y - circles.P.y) < R;
    const inM = Math.hypot(x - circles.M.x, y - circles.M.y) < R;
    if (!inS && !inP && !inM) return null;
    return `${inS ? 1 : 0}${inP ? 1 : 0}${inM ? 1 : 0}` as RegionCode;
  };

  const handleInput = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    const code = getRegion(x, y);
    
    // Save state for undo
    setHistory(prev => [...prev, { regions: JSON.parse(JSON.stringify(regions)), xMarks: [...xMarks] }].slice(-40));

    if (mode === 'x') {
      const inAny = Object.values(circles).some(c => Math.hypot(x - c.x, y - c.y) < R);
      if (inAny) {
        setXMarks(prev => [...prev, { x, y }]);
      }
    } else if (code) {
      setRegions(prev => ({
        ...prev,
        [code]: {
          ...prev[code],
          p1: mode === 'p1' ? !prev[code].p1 : prev[code].p1,
          p2: mode === 'p2' ? !prev[code].p2 : prev[code].p2,
        }
      }));
    }
  };

  const undo = () => {
    if (history.length > 0) {
      const last = history[history.length - 1];
      setRegions(last.regions);
      setXMarks(last.xMarks);
      setHistory(prev => prev.slice(0, -1));
    }
  };

  const reset = () => {
    setHistory(prev => [...prev, { regions: JSON.parse(JSON.stringify(regions)), xMarks: [...xMarks] }].slice(-40));
    setRegions({
      "100": { p1: false, p2: false },
      "010": { p1: false, p2: false },
      "001": { p1: false, p2: false },
      "110": { p1: false, p2: false },
      "011": { p1: false, p2: false },
      "101": { p1: false, p2: false },
      "111": { p1: false, p2: false }
    });
    setXMarks([]);
  };

  return (
    <div className="bg-surface/50 p-6 rounded-2xl border border-border space-y-6">
      <div className="flex flex-wrap gap-2">
        <button 
          onClick={() => setMode('p1')}
          className={cn(
            "px-4 py-2 rounded-xl font-black text-xs uppercase tracking-widest font-mono border-2 transition-all",
            mode === 'p1' ? "bg-blue-500 text-white border-blue-500 shadow-lg shadow-blue-500/20" : "bg-transparent text-text-muted border-border hover:border-text-muted"
          )}
        >
          P1 Horizontal
        </button>
        <button 
          onClick={() => setMode('p2')}
          className={cn(
            "px-4 py-2 rounded-xl font-black text-xs uppercase tracking-widest font-mono border-2 transition-all",
            mode === 'p2' ? "bg-slate-500 text-white border-slate-500 shadow-lg shadow-slate-500/20" : "bg-transparent text-text-muted border-border hover:border-text-muted"
          )}
        >
          P2 Vertical
        </button>
        <button 
          onClick={() => setMode('x')}
          className={cn(
            "px-4 py-2 rounded-xl font-black text-xs uppercase tracking-widest font-mono border-2 transition-all",
            mode === 'x' ? "bg-red-500 text-white border-red-500 shadow-lg shadow-red-500/20" : "bg-transparent text-text-muted border-border hover:border-text-muted"
          )}
        >
          ✕ X-Mark
        </button>
        
        <div className="ml-auto flex gap-2">
          <button onClick={undo} className="px-4 py-2 rounded-xl font-black text-xs uppercase tracking-widest font-mono border-2 bg-transparent text-purple-500 border-purple-500/30 hover:bg-purple-500/10 transition-colors">
            <Undo size={14} className="inline mr-1" /> Undo
          </button>
          <button onClick={reset} className="px-4 py-2 rounded-xl font-black text-xs uppercase tracking-widest font-mono border-2 bg-transparent text-red-500 border-red-500/30 hover:bg-red-500/10 transition-colors">
            <RotateCcw size={14} className="inline mr-1" /> Reset
          </button>
        </div>
      </div>

      <div className="flex gap-6 mb-4 flex-wrap justify-center">
        <div className="flex items-center gap-2 text-xs font-mono text-text-muted">
          <span className="inline-block w-10 h-3 rounded-sm" style={{ background: 'repeating-linear-gradient(0deg,transparent,transparent 3px,#3b82f640 3px,#3b82f640 4px)' }}></span>
          P1 Shading
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-text-muted">
          <span className="inline-block w-10 h-3 rounded-sm" style={{ background: 'repeating-linear-gradient(90deg,transparent,transparent 3px,#3b82f640 3px,#3b82f640 4px)' }}></span>
          P2 Shading
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-text-muted">
          <span className="inline-block w-4 h-4 text-center leading-none text-red-500 font-black text-sm">✕</span>
          X-Mark (Exists)
        </div>
      </div>

      <div className="flex justify-center">
        <div className="bg-slate-100 dark:bg-slate-900 rounded-3xl p-4 border border-border shadow-inner">
          <canvas
            ref={canvasRef}
            width={560}
            height={460}
            onMouseDown={handleInput}
            onTouchStart={(e) => { e.preventDefault(); handleInput(e); }}
            className="rounded-2xl cursor-crosshair touch-none bg-white dark:bg-slate-950"
          />
        </div>
      </div>

      <p className="text-center text-xs font-mono text-text-muted mt-3">
        <MousePointer2 size={12} className="inline mr-1" /> Click inside any region to shade • X-Mark mode: click to place existence mark
      </p>
    </div>
  );
}
