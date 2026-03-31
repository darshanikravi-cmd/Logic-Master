import React, { useState, useRef, useEffect } from 'react';
import { Play, CheckCircle2, XCircle, RotateCcw, MousePointer2 } from 'lucide-react';
import { cn } from '../lib/utils';

interface LogicAnalysis {
  symbol: string;
  name: string;
  quantity: string;
  quality: string;
  subj: string;
  pred: string;
  boolean: string;
}

export default function AnalyzerTab() {
  const [input, setInput] = useState('');
  const [gameLocked, setGameLocked] = useState(true);
  const [answers, setAnswers] = useState<Partial<LogicAnalysis>>({});
  const [correctAnswers, setCorrectAnswers] = useState<LogicAnalysis | null>(null);
  const [status, setStatus] = useState<{ type: 'info' | 'success' | 'fail', msg: string }>({ type: 'info', msg: 'वाक्य analyze करने के बाद विशेषताएं चुनें।' });
  const [validationResult, setValidationResult] = useState<Record<string, boolean>>({});
  
  // Venn Diagram State
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<'shade' | 'x'>('shade');
  const [diagram, setDiagram] = useState({ left: false, mid: false, right: false, xPos: null as number | null });

  useEffect(() => {
    draw();
  }, [diagram]);

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const x1 = 115, x2 = 205, y = 100, r = 75;

    // Shading
    ctx.fillStyle = '#1e3a5f';
    if (diagram.left) fillPart(ctx, x1, y, r, x2, y, r, 'left');
    if (diagram.mid) fillPart(ctx, x1, y, r, x2, y, r, 'mid');
    if (diagram.right) fillPart(ctx, x1, y, r, x2, y, r, 'right');

    // Circles
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x1, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x2, y, r, 0, Math.PI * 2); ctx.stroke();

    // Labels
    ctx.font = 'bold 18px "Fira Code", monospace';
    ctx.fillStyle = '#a78bfa'; ctx.textAlign = 'center'; ctx.fillText('S', x1 - r - 14, y + 6);
    ctx.fillStyle = '#4f8ef7'; ctx.fillText('P', x2 + r + 14, y + 6);

    // X marks
    if (diagram.xPos === 0) drawX(ctx, x1 - r / 2, y);
    if (diagram.xPos === 1) drawX(ctx, (x1 + x2) / 2, y);
    if (diagram.xPos === 2) drawX(ctx, x2 + r / 2, y);
  };

  const fillPart = (ctx: CanvasRenderingContext2D, x1: number, y1: number, r1: number, x2: number, y2: number, r2: number, part: 'left' | 'mid' | 'right') => {
    ctx.save();
    if (part === 'left') {
      ctx.beginPath(); ctx.arc(x1, y1, r1, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); ctx.arc(x2, y2, r2, 0, Math.PI * 2); ctx.fill();
    } else if (part === 'mid') {
      ctx.beginPath(); ctx.arc(x1, y1, r1, 0, Math.PI * 2); ctx.clip();
      ctx.beginPath(); ctx.arc(x2, y2, r2, 0, Math.PI * 2); ctx.fill();
    } else if (part === 'right') {
      ctx.beginPath(); ctx.arc(x2, y2, r2, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); ctx.arc(x1, y1, r1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  };

  const drawX = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    ctx.save();
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4;
    const sz = 10;
    ctx.beginPath();
    ctx.moveTo(x - sz, y - sz); ctx.lineTo(x + sz, y + sz);
    ctx.moveTo(x + sz, y - sz); ctx.lineTo(x - sz, y + sz);
    ctx.stroke();
    ctx.restore();
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (gameLocked) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    const x1 = 115, x2 = 205, yc = 100, r = 75;
    const dS = Math.hypot(x - x1, y - yc), dP = Math.hypot(x - x2, y - yc);

    let area: 'left' | 'mid' | 'right' | null = null;
    if (dS < r && dP < r) area = 'mid';
    else if (dS < r) area = 'left';
    else if (dP < r) area = 'right';

    if (area) {
      if (mode === 'shade') {
        setDiagram(prev => ({
          ...prev,
          left: area === 'left' ? !prev.left : prev.left,
          mid: area === 'mid' ? !prev.mid : prev.mid,
          right: area === 'right' ? !prev.right : prev.right,
        }));
      } else {
        setDiagram(prev => ({ ...prev, xPos: area === 'left' ? 0 : area === 'mid' ? 1 : 2 }));
      }
    }
  };

  const analyze = () => {
    const text = input.trim();
    if (!text) return;

    setGameLocked(false);
    setAnswers({});
    setValidationResult({});
    setDiagram({ left: false, mid: false, right: false, xPos: null });

    const isUniv = /सभी|All/.test(text);
    const isNo = /No|कोई/.test(text);
    const isPart = /कुछ|Some/.test(text);
    const isNeg = /नहीं|not|No|कोई/.test(text);

    let correct: LogicAnalysis;
    if (isUniv && !isNeg) correct = { symbol: "A", name: "UA", quantity: "Universal", quality: "Affirmative", subj: "D", pred: "U", boolean: "SP'=0" };
    else if (isNo || (isUniv && isNeg)) correct = { symbol: "E", name: "UN", quantity: "Universal", quality: "Negative", subj: "D", pred: "D", boolean: "SP=0" };
    else if (isPart && !isNeg) correct = { symbol: "I", name: "PA", quantity: "Particular", quality: "Affirmative", subj: "U", pred: "U", boolean: "SP!=0" };
    else if (isPart && isNeg) correct = { symbol: "O", name: "PN", quantity: "Particular", quality: "Negative", subj: "U", pred: "D", boolean: "SP'!=0" };
    else return;

    setCorrectAnswers(correct);
    setStatus({ type: 'info', msg: '✔ वाक्य सेट हो गया! अब विशेषताएं चुनें और Venn Diagram बनाएं।' });
  };

  const validate = () => {
    if (!correctAnswers) return;

    const results: Record<string, boolean> = {};
    let allLogicCorrect = true;

    Object.entries(correctAnswers).forEach(([key, val]) => {
      const isCorrect = answers[key as keyof LogicAnalysis] === val;
      results[key] = isCorrect;
      if (!isCorrect) allLogicCorrect = false;
    });

    setValidationResult(results);

    const s = correctAnswers.symbol;
    let diagPass = false;
    if (s === 'A' && diagram.left && !diagram.mid && diagram.xPos === null) diagPass = true;
    else if (s === 'E' && !diagram.left && diagram.mid && diagram.xPos === null) diagPass = true;
    else if (s === 'I' && !diagram.left && !diagram.mid && diagram.xPos === 1) diagPass = true;
    else if (s === 'O' && !diagram.left && !diagram.mid && diagram.xPos === 0) diagPass = true;

    if (allLogicCorrect && diagPass) {
      setStatus({ type: 'success', msg: '✅ शानदार! सभी विशेषताएं और Venn Diagram बिल्कुल सही हैं।' });
    } else {
      let msg = '❌ सुधार की आवश्यकता है: ';
      if (!allLogicCorrect) msg += 'कुछ विकल्प गलत हैं। ';
      if (!diagPass) msg += 'Venn Diagram गलत है।';
      setStatus({ type: 'fail', msg });
    }
  };

  const examples = [
    'सभी S, P हैं', 'No S is P', 'Some S is P', 'Some S is not P', 'कोई S, P नहीं है', 'कुछ S, P हैं'
  ];

  return (
    <div className="bg-surface/50 p-6 rounded-2xl border border-border space-y-6">
      <div className="space-y-4">
        <label className="block text-[10px] font-black text-text-muted uppercase tracking-widest mb-1 font-mono">
          तर्क वाक्य दर्ज करें (हिंदी / English):
        </label>
        <div className="flex gap-3 flex-wrap">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && analyze()}
            placeholder="उदा: सभी S, P हैं / No S is P / Some S is not P..."
            className="flex-1 min-w-[280px] p-3 bg-surface border-2 border-blue-500 rounded-xl text-text-main font-hindi outline-none"
          />
          <button onClick={analyze} className="px-6 py-3 bg-blue-500 text-white rounded-xl font-black font-mono text-sm uppercase tracking-widest hover:bg-blue-600 transition-all">
            Analyze
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="text-[10px] font-mono text-text-muted self-center uppercase tracking-wider">Examples:</span>
          {examples.map(ex => (
            <button key={ex} onClick={() => { setInput(ex); setTimeout(analyze, 0); }} className="px-3 py-1 rounded-lg border border-border bg-surface text-text-muted text-[10px] font-mono hover:border-blue-500 hover:text-blue-500 transition-all">
              {ex}
            </button>
          ))}
        </div>
      </div>

      <div className={cn("grid grid-cols-1 lg:grid-cols-2 gap-8 transition-opacity duration-300", gameLocked && "opacity-40 pointer-events-none")}>
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <AnalyzerField 
              label="प्रतीक (Symbol)" 
              value={answers.symbol} 
              onChange={val => setAnswers(prev => ({ ...prev, symbol: val }))}
              isCorrect={validationResult.symbol}
              options={[{v:'A',l:'A'},{v:'E',l:'E'},{v:'I',l:'I'},{v:'O',l:'O'}]}
            />
            <AnalyzerField 
              label="वाक्य का नाम (Name)" 
              value={answers.name} 
              onChange={val => setAnswers(prev => ({ ...prev, name: val }))}
              isCorrect={validationResult.name}
              options={[
                {v:'UA',l:'सर्वव्यापी विधेयात्मक (UA)'},
                {v:'UN',l:'सर्वव्यापी निषेधात्मक (UN)'},
                {v:'PA',l:'अंशव्यापी विधेयात्मक (PA)'},
                {v:'PN',l:'अंशव्यापी निषेधात्मक (PN)'}
              ]}
            />
            <AnalyzerField 
              label="परिमाण (Quantity)" 
              value={answers.quantity} 
              onChange={val => setAnswers(prev => ({ ...prev, quantity: val }))}
              isCorrect={validationResult.quantity}
              options={[{v:'Universal',l:'सर्वव्यापी (Universal)'},{v:'Particular',l:'अंशव्यापी (Particular)'}]}
            />
            <AnalyzerField 
              label="गुण (Quality)" 
              value={answers.quality} 
              onChange={val => setAnswers(prev => ({ ...prev, quality: val }))}
              isCorrect={validationResult.quality}
              options={[{v:'Affirmative',l:'विधेयात्मक (Affirmative)'},{v:'Negative',l:'निषेधात्मक (Negative)'}]}
            />
            <AnalyzerField 
              label="उद्देश्य वितरण (Subject Dist.)" 
              value={answers.subj} 
              onChange={val => setAnswers(prev => ({ ...prev, subj: val }))}
              isCorrect={validationResult.subj}
              options={[{v:'D',l:'व्यापक (Distributed)'},{v:'U',l:'अव्यापक (Undistributed)'}]}
            />
            <AnalyzerField 
              label="विधेय वितरण (Predicate Dist.)" 
              value={answers.pred} 
              onChange={val => setAnswers(prev => ({ ...prev, pred: val }))}
              isCorrect={validationResult.pred}
              options={[{v:'D',l:'व्यापक (Distributed)'},{v:'U',l:'अव्यापक (Undistributed)'}]}
            />
            <div className="sm:col-span-2">
              <AnalyzerField 
                label="बुलियन समीकरण (Boolean Equation)" 
                value={answers.boolean} 
                onChange={val => setAnswers(prev => ({ ...prev, boolean: val }))}
                isCorrect={validationResult.boolean}
                options={[
                  {v:"SP'=0",l:"SP\u0305 = 0 (Empty)"},
                  {v:"SP=0",l:"SP = 0 (Empty)"},
                  {v:"SP!=0",l:"SP \u2260 0 (Not Empty)"},
                  {v:"SP'!=0",l:"SP\u0305 \u2260 0 (Not Empty)"}
                ]}
              />
            </div>
          </div>
          
          <button onClick={validate} className="w-full py-4 bg-emerald-600 text-white rounded-xl font-black font-mono text-sm uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20">
            जांचें — Submit & Check
          </button>
          
          <div className={cn(
            "p-4 rounded-xl text-center font-bold text-sm font-mono border-2 transition-all",
            status.type === 'info' ? "bg-blue-500/10 border-blue-500/30 text-blue-500" :
            status.type === 'success' ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-500" :
            "bg-red-500/10 border-red-500/30 text-red-500"
          )}>
            {status.msg}
          </div>
        </div>

        <div className="bg-surface border border-border rounded-2xl p-6 text-center space-y-4">
          <div className="text-xs font-black font-mono text-blue-500 uppercase tracking-widest">Venn Diagram</div>
          <div className="flex justify-center">
            <canvas
              ref={canvasRef}
              width={320}
              height={200}
              onClick={handleCanvasClick}
              className="rounded-xl border border-border bg-slate-50 dark:bg-slate-950 cursor-crosshair max-w-full"
            />
          </div>
          <div className="flex gap-2 justify-center flex-wrap">
            <button 
              onClick={() => setMode('shade')} 
              className={cn("px-4 py-2 rounded-lg border-2 font-mono text-[10px] font-bold uppercase transition-all", mode === 'shade' ? "bg-slate-500 text-white border-slate-500" : "bg-transparent text-text-muted border-border")}
            >
              Shade
            </button>
            <button 
              onClick={() => setMode('x')} 
              className={cn("px-4 py-2 rounded-lg border-2 font-mono text-[10px] font-bold uppercase transition-all", mode === 'x' ? "bg-red-500 text-white border-red-500" : "bg-transparent text-text-muted border-border")}
            >
              X-Mark
            </button>
            <button onClick={() => setDiagram({ left: false, mid: false, right: false, xPos: null })} className="px-4 py-2 rounded-lg border-2 border-border bg-transparent text-text-muted font-mono text-[10px] font-bold uppercase hover:bg-surface transition-all">
              <RotateCcw size={12} className="inline mr-1" /> Clear
            </button>
          </div>
          <p className="text-[10px] font-mono text-blue-500">Mode: {mode === 'shade' ? 'Shade' : 'X-Mark'}</p>
        </div>
      </div>
    </div>
  );
}

function AnalyzerField({ label, value, onChange, isCorrect, options }: { label: string, value?: string, onChange: (v: string) => void, isCorrect?: boolean, options: {v: string, l: string}[] }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[10px] font-black text-text-muted uppercase tracking-widest font-mono">{label}</label>
      <div className="relative">
        <select
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            "w-full p-2.5 bg-surface border-2 rounded-xl text-text-main font-mono text-xs outline-none transition-all appearance-none",
            isCorrect === true ? "border-emerald-500 bg-emerald-500/5 text-emerald-500" :
            isCorrect === false ? "border-red-500 bg-red-500/5 text-red-500" :
            "border-border focus:border-blue-500"
          )}
        >
          <option value="">-- चुनें --</option>
          {options.map(opt => <option key={opt.v} value={opt.v}>{opt.l}</option>)}
        </select>
        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none flex items-center gap-1">
          {isCorrect === true && <CheckCircle2 size={14} className="text-emerald-500" />}
          {isCorrect === false && <XCircle size={14} className="text-red-500" />}
          <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[4px] border-t-text-muted"></div>
        </div>
      </div>
    </div>
  );
}
