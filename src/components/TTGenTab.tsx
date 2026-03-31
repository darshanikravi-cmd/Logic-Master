import { useState, useRef } from 'react';
import { Play, Delete, Trash2, Camera, FileText, CheckCircle2 } from 'lucide-react';
import html2canvas from 'html2canvas';
import { saveAs } from 'file-saver';
import * as docx from 'docx';
import { cn } from '../lib/utils';

type TokenType = 'variable' | 'operator' | 'bracket';

interface Token {
  type: TokenType;
  value: string;
  unary?: boolean;
}

export default function TTGenTab() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState<{ headers: string[], rows: boolean[][], classification: any } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  const insert = (val: string) => {
    setInput(prev => prev + val);
    setTimeout(() => generate(input + val), 0);
  };

  const backspace = () => {
    const newValue = [...input].slice(0, -1).join('');
    setInput(newValue);
    generate(newValue);
  };

  const clear = () => {
    setInput('');
    setOutput(null);
    setError(null);
  };

  const tokenize = (input: string): Token[] => {
    const tokens: Token[] = [];
    let i = 0;
    while (i < input.length) {
      const c = input[i];
      if (['p', 'q', 'r', 's'].includes(c)) { tokens.push({ type: 'variable', value: c }); i++; }
      else if (c === '~') {
        const isUnary = i === 0 || ['(', '[', '{', '•', '∨', '⊃', '≡', '~'].includes(input[i - 1]);
        tokens.push({ type: 'operator', value: c, unary: isUnary }); i++;
      }
      else if (['•', '∨', '⊃', '≡'].includes(c)) { tokens.push({ type: 'operator', value: c, unary: false }); i++; }
      else if (['(', ')', '{', '}', '[', ']'].includes(c)) { tokens.push({ type: 'bracket', value: c }); i++; }
      else if (c === ' ') { i++; }
      else { throw new Error('अमान्य चिह्न: ' + c); }
    }
    return tokens;
  };

  const toPostfix = (tokens: Token[]): Token[] => {
    const out: Token[] = [], stack: Token[] = [];
    const prec: Record<string, number> = { '~': 5, '•': 4, '∨': 3, '⊃': 2, '≡': 1 };
    tokens.forEach(tok => {
      if (tok.type === 'variable') { out.push(tok); }
      else if (tok.type === 'bracket') {
        if (['(', '[', '{'].includes(tok.value)) { stack.push(tok); }
        else {
          while (stack.length && !['(', '[', '{'].includes(stack[stack.length - 1].value)) out.push(stack.pop()!);
          stack.pop();
        }
      } else if (tok.type === 'operator') {
        while (stack.length && stack[stack.length - 1].type === 'operator' && prec[tok.value] <= prec[stack[stack.length - 1].value]) out.push(stack.pop()!);
        stack.push(tok);
      }
    });
    while (stack.length) out.push(stack.pop()!);
    return out;
  };

  const getSubExprs = (postfix: Token[]): string[] => {
    const stack: string[] = [], subs: string[] = [];
    postfix.forEach(tok => {
      if (tok.type === 'variable') { stack.push(tok.value); }
      else if (tok.type === 'operator') {
        if (tok.unary && tok.value === '~') {
          const a = stack.pop();
          const ex = '~' + a;
          stack.push(ex); subs.push(ex);
        } else {
          const b = stack.pop(), a = stack.pop();
          const ex = `(${a} ${tok.value} ${b})`;
          stack.push(ex); subs.push(ex);
        }
      }
    });
    return [...new Set(subs)];
  };

  const evaluatePostfix = (postfix: Token[], vars: Record<string, boolean>): boolean[] => {
    const stack: boolean[] = [], results: boolean[] = [];
    postfix.forEach(tok => {
      if (tok.type === 'variable') { stack.push(vars[tok.value]); }
      else if (tok.type === 'operator') {
        if (tok.unary && tok.value === '~') {
          const a = stack.pop()!;
          stack.push(!a); results.push(!a);
        } else {
          const b = stack.pop()!, a = stack.pop()!;
          let r = false;
          switch (tok.value) {
            case '•': r = a && b; break;
            case '∨': r = a || b; break;
            case '⊃': r = !a || b; break;
            case '≡': r = a === b; break;
          }
          stack.push(r); results.push(r);
        }
      }
    });
    return results;
  };

  const generate = (val: string) => {
    const raw = val.trim();
    if (!raw) { setOutput(null); setError(null); return; }
    try {
      const tokens = tokenize(raw);
      const postfix = toPostfix(tokens);
      const subs = getSubExprs(postfix);
      const usedVars = [...new Set(tokens.filter(t => t.type === 'variable').map(t => t.value))].sort();
      const numVars = usedVars.length;
      const numRows = Math.pow(2, numVars);
      const headers = [...usedVars, ...subs];

      const rows: boolean[][] = [];
      const finalResults: boolean[] = [];

      for (let i = numRows - 1; i >= 0; i--) {
        const vars: Record<string, boolean> = {};
        usedVars.forEach((v, idx) => { vars[v] = Boolean((i >> (numVars - 1 - idx)) & 1); });
        const results = evaluatePostfix(postfix, vars);
        finalResults.push(results[results.length - 1]);
        
        const rowValues = usedVars.map(v => vars[v]).concat(results);
        rows.push(rowValues);
      }

      const allT = finalResults.every(r => r === true);
      const allF = finalResults.every(r => r === false);
      const classification = allT 
        ? { label: 'Tautology (पुनरुक्ति)', color: 'text-green-500 bg-green-500/10 border-green-500/30' }
        : allF 
          ? { label: 'Contradiction (व्याघात)', color: 'text-red-500 bg-red-500/10 border-red-500/30' }
          : { label: 'Contingent (आकस्मिक)', color: 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30' };

      setOutput({ headers, rows, classification });
      setError(null);
    } catch (err: any) {
      setError(err.message);
      setOutput(null);
    }
  };

  const takeScreenshot = async () => {
    if (!tableRef.current) return;
    const canvas = await html2canvas(tableRef.current, { scale: 2, backgroundColor: '#0e0e14' });
    const dataUrl = canvas.toDataURL('image/png');
    saveAs(dataUrl, 'truth_table.png');
    showStatus('PNG Saved!');
  };

  const downloadWord = async () => {
    if (!output) return;
    const mkCell = (text: string, isHeader = false) => new docx.TableCell({
      children: [new docx.Paragraph({ text, alignment: docx.AlignmentType.CENTER })],
      verticalAlign: docx.VerticalAlign.CENTER,
      shading: isHeader ? { fill: '1e3a5f' } : {},
      borders: {
        top: { style: docx.BorderStyle.SINGLE, size: 1 },
        bottom: { style: docx.BorderStyle.SINGLE, size: 1 },
        left: { style: docx.BorderStyle.SINGLE, size: 1 },
        right: { style: docx.BorderStyle.SINGLE, size: 1 }
      }
    });

    const tableRows = [
      new docx.TableRow({ children: output.headers.map(h => mkCell(h, true)) }),
      ...output.rows.map(row => new docx.TableRow({
        children: row.map(val => mkCell(val ? 'T' : 'F'))
      }))
    ];

    const doc = new docx.Document({
      sections: [{
        children: [
          new docx.Paragraph({ text: input, heading: docx.HeadingLevel.HEADING_2 }),
          new docx.Table({ rows: tableRows, width: { size: 100, type: docx.WidthType.PERCENTAGE } })
        ]
      }]
    });

    const blob = await docx.Packer.toBlob(doc);
    saveAs(blob, 'truth_table.docx');
    showStatus('Word Saved!');
  };

  const showStatus = (msg: string) => {
    setStatus(msg);
    setTimeout(() => setStatus(null), 2000);
  };

  return (
    <div className="bg-surface/50 p-6 rounded-2xl border border-border space-y-6">
      <div>
        <label className="block text-[10px] font-black text-text-muted uppercase tracking-widest mb-2 font-mono">तार्किक कथन दर्ज करें:</label>
        <input
          type="text"
          value={input}
          onChange={(e) => { setInput(e.target.value); generate(e.target.value); }}
          placeholder="उदा:  p ⊃ q  या  (p • q) ∨ ~r"
          className="w-full p-4 bg-surface border-2 border-border rounded-xl text-text-main font-mono text-lg outline-none focus:border-blue-500 transition-all"
        />
      </div>

      <div className="space-y-4">
        <div>
          <div className="text-[10px] font-black text-purple-500/60 uppercase tracking-widest mb-2 font-mono">Variables</div>
          <div className="flex flex-wrap gap-2">
            {['p', 'q', 'r', 's'].map(v => (
              <button key={v} onClick={() => insert(v)} className="kbtn var w-10 h-10">{v}</button>
            ))}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-black text-blue-500/60 uppercase tracking-widest mb-2 font-mono">Operators</div>
          <div className="flex flex-wrap gap-2">
            {['~', '•', '∨', '⊃', '≡', '(', ')', '[', ']', '{', '}', ' '].map(op => (
              <button key={op} onClick={() => insert(op)} className="kbtn op w-10 h-10">{op === ' ' ? '␣' : op}</button>
            ))}
          </div>
        </div>
        <div className="flex gap-2 flex-wrap items-center pt-2">
          <button onClick={backspace} className="kbtn danger h-9 px-3 text-xs gap-1">
            <Delete size={14} /> Back
          </button>
          <button onClick={clear} className="kbtn danger h-9 px-3 text-xs gap-1">
            <Trash2 size={14} /> Clear
          </button>
          <button onClick={takeScreenshot} className="kbtn ctrl h-9 px-3 text-xs gap-1">
            <Camera size={14} /> PNG
          </button>
          <button onClick={downloadWord} className="kbtn ctrl h-9 px-3 text-xs gap-1">
            <FileText size={14} /> Word
          </button>
          {status && <span className="text-green-500 text-xs font-mono flex items-center gap-1 animate-in fade-in"><CheckCircle2 size={14} /> {status}</span>}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-500 font-mono text-sm">
          ⚠️ {error}
        </div>
      )}

      {output && (
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="text-xs font-mono text-text-muted">
              {output.rows.length} rows • {output.headers.length} columns
            </div>
            <span className={cn("text-[0.65rem] font-black px-3 py-1 rounded-full border uppercase tracking-widest font-mono", output.classification.color)}>
              {output.classification.label}
            </span>
          </div>
          
          <div ref={tableRef} className="overflow-x-auto rounded-xl border border-border shadow-xl">
            <table className="logic-table">
              <thead>
                <tr>
                  {output.headers.map((h, i) => (
                    <th key={i} className={cn(i === output.headers.length - 1 ? 'result-col' : '')}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {output.rows.map((row, i) => (
                  <tr key={i}>
                    {row.map((val, j) => (
                      <td key={j} className={cn(j === row.length - 1 ? 'result-col' : '', val ? 'true-val' : 'false-val')}>
                        {val ? 'T' : 'F'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
