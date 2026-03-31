import { useState, useRef } from 'react';
import { Copy, Delete, Trash2, ArrowDownLeft, CaseUpper } from 'lucide-react';
import { cn } from '../lib/utils';

export default function KeypadTab() {
  const [input, setInput] = useState('');
  const [isUpper, setIsUpper] = useState(false);
  const [copied, setCopied] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const insert = (sym: string) => {
    if (textareaRef.current) {
      const start = textareaRef.current.selectionStart;
      const end = textareaRef.current.selectionEnd;
      const newValue = input.slice(0, start) + sym + input.slice(end);
      setInput(newValue);
      
      // Set cursor position after update
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + sym.length;
          textareaRef.current.focus();
        }
      }, 0);
    } else {
      setInput(prev => prev + sym);
    }
  };

  const backspace = () => {
    if (textareaRef.current) {
      const start = textareaRef.current.selectionStart;
      const end = textareaRef.current.selectionEnd;
      if (start !== end) {
        setInput(input.slice(0, start) + input.slice(end));
      } else if (start > 0) {
        setInput(input.slice(0, start - 1) + input.slice(start));
        setTimeout(() => {
          if (textareaRef.current) {
            textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start - 1;
            textareaRef.current.focus();
          }
        }, 0);
      }
    }
  };

  const copy = () => {
    navigator.clipboard.writeText(input);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleCase = () => setIsUpper(!isUpper);

  const vars = isUpper ? ['P', 'Q', 'R', 'S'] : ['p', 'q', 'r', 's'];

  return (
    <div className="bg-surface/50 p-6 rounded-2xl border border-border space-y-6">
      <div>
        <label className="block text-[10px] font-black text-text-muted uppercase tracking-widest mb-3 font-mono">Input Area</label>
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="यहाँ लिखें... symbols नीचे से click करें"
          className="w-full min-h-[120px] p-4 bg-surface border-2 border-border rounded-xl text-text-main font-mono text-lg outline-none focus:border-blue-500 transition-all resize-y"
        />
        <div className="mt-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {copied && <span className="text-green-500 text-xs font-mono animate-in fade-in">✅ Copied!</span>}
          </div>
          <div className="text-[10px] font-mono text-text-muted uppercase tracking-widest">
            {input.length} chars
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {/* Logic Operators */}
        <div>
          <div className="text-[10px] font-black text-blue-500/60 uppercase tracking-widest mb-2 font-mono">Logic Operators</div>
          <div className="flex flex-wrap gap-2">
            {['•', '∨', '⊃', '≡', '~', '¬', '∧', '→', '↔', '⊕', '⊥', '⊢', '∴', '/'].map(op => (
              <button key={op} onClick={() => insert(op)} className="kbtn op">{op}</button>
            ))}
          </div>
        </div>

        {/* Variables */}
        <div>
          <div className="text-[10px] font-black text-purple-500/60 uppercase tracking-widest mb-2 font-mono">Variables</div>
          <div className="flex flex-wrap gap-2">
            {vars.map(v => (
              <button key={v} onClick={() => insert(v)} className="kbtn var">{v}</button>
            ))}
            {['P', 'Q', 'R', 'S'].map(v => (
              <button key={`cap-${v}`} onClick={() => insert(v)} className="kbtn var">{v}</button>
            ))}
            <button onClick={toggleCase} className="kbtn ctrl gap-1">
              <CaseUpper size={14} /> Case
            </button>
          </div>
        </div>

        {/* Syllogism */}
        <div>
          <div className="text-[10px] font-black text-cyan-500/60 uppercase tracking-widest mb-2 font-mono">Syllogism Variables</div>
          <div className="flex flex-wrap gap-2">
            {['S', 'P', 'M', 'S\u0305', 'P\u0305', 'M\u0305', '=', '≠'].map(sym => (
              <button key={sym} onClick={() => insert(sym)} className="kbtn modal-sym">{sym}</button>
            ))}
          </div>
        </div>

        {/* Quantifiers */}
        <div>
          <div className="text-[10px] font-black text-emerald-500/60 uppercase tracking-widest mb-2 font-mono">Quantifiers & Modal</div>
          <div className="flex flex-wrap gap-2">
            {['∀', '∃', '□', '◊', '⋂', '⋃'].map(sym => (
              <button 
                key={sym} 
                onClick={() => insert(sym)} 
                className="kbtn text-emerald-500 border-emerald-500/30 hover:border-emerald-500 hover:bg-emerald-500/10"
              >
                {sym}
              </button>
            ))}
          </div>
        </div>

        {/* Brackets */}
        <div>
          <div className="text-[10px] font-black text-text-muted uppercase tracking-widest mb-2 font-mono">Brackets & Punctuation</div>
          <div className="flex flex-wrap gap-2">
            {['(', ')', '{', '}', '[', ']', '.', ',', ' '].map(sym => (
              <button key={sym} onClick={() => insert(sym)} className="kbtn">{sym === ' ' ? '␣' : sym}</button>
            ))}
          </div>
        </div>

        {/* Numbers */}
        <div>
          <div className="text-[10px] font-black text-text-muted uppercase tracking-widest mb-2 font-mono">Numbers</div>
          <div className="flex flex-wrap gap-2">
            {['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].map(n => (
              <button key={n} onClick={() => insert(n)} className="kbtn num">{n}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="pt-6 border-t border-border flex flex-wrap gap-2">
        <button onClick={() => insert('\n')} className="kbtn ctrl gap-1">
          <ArrowDownLeft size={14} /> Enter
        </button>
        <button onClick={backspace} className="kbtn danger gap-1">
          <Delete size={14} /> Back
        </button>
        <button onClick={() => setInput('')} className="kbtn danger gap-1">
          <Trash2 size={14} /> Clear
        </button>
        <button onClick={copy} className="kbtn ctrl gap-1">
          <Copy size={14} /> Copy
        </button>
      </div>
    </div>
  );
}
