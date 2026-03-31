import { useState, useMemo } from 'react';
import { Parser, evaluate, getUniqueSubExpressions, LogicNode } from '../lib/logic-engine';
import { cn } from '../lib/utils';
import { Trash2, Delete, Zap } from 'lucide-react';

export default function CustomBuilderTab() {
  const [formula, setFormula] = useState('');
  const [result, setResult] = useState<{ ast: LogicNode, vars: string[], formulaStr: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const vars = useMemo(() => {
    return [...new Set([...formula].filter(c => 'PQRS'.includes(c)))].sort();
  }, [formula]);

  const insert = (sym: string) => setFormula(prev => prev + sym);
  const clear = () => { setFormula(''); setResult(null); setError(null); };
  const backspace = () => setFormula(prev => [...prev].slice(0, -1).join(''));

  const analyze = () => {
    setError(null);
    if (!formula.trim()) {
      setError('Formula खाली है!');
      return;
    }
    if (vars.length === 0) {
      setError('कोई Variable (P, Q, R, S) नहीं मिला!');
      return;
    }

    try {
      const parser = new Parser(formula);
      const ast = parser.parse();
      setResult({ ast, vars, formulaStr: formula });
    } catch (e: any) {
      setError('Formula में गलती: ' + e.message);
    }
  };

  const examples = [
    { label: '(P⊃Q)•(Q⊃R)', val: '(P⊃Q)•(Q⊃R)' },
    { label: '~P∨(Q•R)', val: '~P∨(Q•R)' },
    { label: '(P∨Q)⊃(P•Q)', val: '(P∨Q)⊃(P•Q)' },
    { label: 'P≡(Q•~P)', val: 'P≡(Q•~P)' },
    { label: '~(P•Q)≡(~P∨~Q)', val: '~(P•Q)≡(~P∨~Q)' },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-surface/50 p-6 rounded-2xl border border-border">
        <label className="block text-[10px] font-black text-text-muted uppercase tracking-widest mb-3 font-mono">
          अपना Formula यहाँ बनाएं:
        </label>
        
        <div className="relative group">
          <div className="min-h-[60px] bg-surface border-2 border-border rounded-xl p-4 flex items-center gap-1 flex-wrap break-all cursor-text group-focus-within:border-blue-500 transition-all">
            {formula ? (
              [...formula].map((c, i) => {
                let color = 'text-text-main';
                if ('PQRS'.includes(c)) color = 'text-purple-500';
                else if ('~•∨⊃≡'.includes(c)) color = 'text-blue-500';
                else if ('()'.includes(c)) color = 'text-text-muted';
                return <span key={i} className={cn("font-mono font-bold text-xl", color)}>{c}</span>;
              })
            ) : (
              <span className="text-text-muted italic font-hindi">यहाँ formula दिखेगा...</span>
            )}
            <span className="inline-block w-0.5 h-6 bg-blue-500 animate-pulse ml-0.5"></span>
          </div>
        </div>

        <div className="mt-3 flex gap-2 flex-wrap items-center">
          <button onClick={clear} className="kbtn danger h-8 px-3 text-xs">
            <Trash2 size={14} className="mr-1" /> Clear
          </button>
          <button onClick={backspace} className="kbtn h-8 px-3 text-xs">
            <Delete size={14} className="mr-1" /> Backspace
          </button>
          <div className="ml-auto text-[10px] font-mono text-text-muted uppercase tracking-widest">
            Variables: {vars.length > 0 ? vars.join(', ') : '—'}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <div className="text-[10px] font-black text-purple-500/70 uppercase tracking-widest mb-2 font-mono">Variables</div>
            <div className="flex gap-2 flex-wrap">
              {['P', 'Q', 'R', 'S'].map(v => (
                <button key={v} onClick={() => insert(v)} className="kbtn var w-12 h-12 text-xl">{v}</button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-black text-blue-500/70 uppercase tracking-widest mb-2 font-mono">Operators</div>
            <div className="flex gap-2 flex-wrap">
              {['~', '•', '∨', '⊃', '≡', '(', ')'].map(op => (
                <button key={op} onClick={() => insert(op)} className="kbtn op w-12 h-12 text-xl">{op}</button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-border">
          <div className="text-[10px] font-black text-text-muted uppercase tracking-widest mb-3 font-mono">Quick Examples:</div>
          <div className="flex flex-wrap gap-2">
            {examples.map(ex => (
              <button 
                key={ex.label} 
                onClick={() => setFormula(ex.val)}
                className="px-3 py-1.5 rounded-lg border border-border bg-surface text-text-muted text-xs font-mono hover:border-blue-500 hover:text-blue-500 transition-all"
              >
                {ex.label}
              </button>
            ))}
          </div>
        </div>

        <button 
          onClick={analyze}
          className="mt-8 w-full py-4 rounded-xl bg-blue-500 text-white font-black uppercase tracking-widest text-sm font-mono hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2"
        >
          <Zap size={18} /> Truth Table Generate करें
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-500 font-mono text-sm">
          ⚠️ {error}
        </div>
      )}

      {result && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <TruthTable ast={result.ast} vars={result.vars} formulaStr={result.formulaStr} />
        </div>
      )}
    </div>
  );
}

function TruthTable({ ast, vars, formulaStr }: { ast: LogicNode, vars: string[], formulaStr: string }) {
  const cols = useMemo(() => getUniqueSubExpressions(ast, vars), [ast, vars]);
  const rowCount = Math.pow(2, vars.length);

  const rows = [];
  const finalResults: boolean[] = [];

  for (let i = 0; i < rowCount; i++) {
    const env: Record<string, boolean> = {};
    vars.forEach((v, idx) => {
      env[v] = !((i >> (vars.length - 1 - idx)) & 1);
    });
    const stepResults = cols.map(col => evaluate(col.node, env));
    finalResults.push(stepResults[stepResults.length - 1]);
    rows.push({ env, stepResults });
  }

  const isTautology = finalResults.every(r => r === true);
  const isContradiction = finalResults.every(r => r === false);
  const classification = isTautology 
    ? { label: 'Tautology (पुनरुक्ति)', color: 'text-green-500 bg-green-500/10 border-green-500/30' }
    : isContradiction 
      ? { label: 'Contradiction (व्याघात)', color: 'text-red-500 bg-red-500/10 border-red-500/30' }
      : { label: 'Contingent (आकस्मिक)', color: 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30' };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center bg-surface/30 p-4 rounded-xl border border-border">
        <h2 className="text-lg font-bold font-mono text-blue-500">{formulaStr}</h2>
        <span className={cn("text-[0.65rem] font-black px-3 py-1 rounded-full border uppercase tracking-widest font-mono", classification.color)}>
          {classification.label}
        </span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border shadow-xl">
        <table className="logic-table">
          <thead>
            <tr>
              {vars.map(v => <th key={v} className="text-purple-500">{v}</th>)}
              {cols.map((col, i) => (
                <th key={i} className={cn(i === cols.length - 1 ? 'result-col' : 'sub-col')}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {vars.map(v => (
                  <td key={v} className={row.env[v] ? 'true-val' : 'false-val'}>
                    {row.env[v] ? 'T' : 'F'}
                  </td>
                ))}
                {row.stepResults.map((res, si) => (
                  <td key={si} className={cn(si === row.stepResults.length - 1 ? 'result-col' : '', res ? 'true-val' : 'false-val')}>
                    {res ? 'T' : 'F'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-surface/50 border border-border rounded-xl p-4">
        <div className="text-[10px] font-black text-text-muted uppercase tracking-widest font-mono mb-2">Sub-expressions:</div>
        <div className="flex flex-wrap gap-2">
          {cols.map((c, i) => (
            <span key={i} className="bg-blue-500/10 border border-blue-500/20 text-blue-500 rounded-lg px-2 py-1 font-mono text-xs">
              {i + 1}. {c.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
