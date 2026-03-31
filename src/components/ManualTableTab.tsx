import { useState, useRef, useEffect } from 'react';
import { Plus, Minus, Camera, FileText, CheckCircle2 } from 'lucide-react';
import html2canvas from 'html2canvas';
import { saveAs } from 'file-saver';
import * as docx from 'docx';
import { cn } from '../lib/utils';

export default function ManualTableTab() {
  const [rows, setRows] = useState(4);
  const [cols, setCols] = useState(3);
  const [data, setData] = useState<Record<string, string>>({});
  const [activeSwitch, setActiveSwitch] = useState<'T' | 'F' | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  const updateCell = (id: string, value: string) => {
    setData(prev => ({ ...prev, [id]: value }));
  };

  const insertSymbol = (sym: string) => {
    const activeElement = document.activeElement as HTMLInputElement;
    if (activeElement && activeElement.id.startsWith('h-')) {
      const start = activeElement.selectionStart || 0;
      const end = activeElement.selectionEnd || 0;
      const id = activeElement.id;
      const currentValue = data[id] || '';
      const newValue = currentValue.slice(0, start) + sym + currentValue.slice(end);
      updateCell(id, newValue);
      
      setTimeout(() => {
        activeElement.selectionStart = activeElement.selectionEnd = start + sym.length;
        activeElement.focus();
      }, 0);
    }
  };

  const handleCellFocus = (id: string) => {
    if (activeSwitch && !id.startsWith('h-')) {
      updateCell(id, activeSwitch);
    }
  };

  const takeScreenshot = async () => {
    if (!tableRef.current) return;
    const canvas = await html2canvas(tableRef.current, { scale: 2, backgroundColor: '#0e0e14' });
    const dataUrl = canvas.toDataURL('image/png');
    saveAs(dataUrl, 'manual_table.png');
    showStatus('PNG Saved!');
  };

  const downloadWord = async () => {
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
      new docx.TableRow({
        children: Array.from({ length: cols }, (_, i) => mkCell(data[`h-${i}`] || `Col ${i + 1}`, true))
      }),
      ...Array.from({ length: rows }, (_, r) => new docx.TableRow({
        children: Array.from({ length: cols }, (_, c) => mkCell(data[`c-${r}-${c}`] || ''))
      }))
    ];

    const doc = new docx.Document({
      sections: [{
        children: [
          new docx.Table({ rows: tableRows, width: { size: 100, type: docx.WidthType.PERCENTAGE } })
        ]
      }]
    });

    const blob = await docx.Packer.toBlob(doc);
    saveAs(blob, 'manual_table.docx');
    showStatus('Word Saved!');
  };

  const showStatus = (msg: string) => {
    setStatus(msg);
    setTimeout(() => setStatus(null), 2000);
  };

  return (
    <div className="bg-surface/50 p-6 rounded-2xl border border-border space-y-6">
      <div className="space-y-4">
        <div>
          <div className="text-[10px] font-black text-blue-500/60 uppercase tracking-widest mb-2 font-mono">Symbols (Header cells में insert होंगे)</div>
          <div className="flex flex-wrap gap-2">
            {['⊃', '∨', '•', '≡', '~', '(', ')', '[', ']', '{', '}'].map(sym => (
              <button key={sym} onClick={() => insertSymbol(sym)} className="kbtn op w-10 h-10">{sym}</button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <div className="text-[10px] font-black text-text-muted uppercase tracking-widest font-mono">T/F Toggle:</div>
          <button 
            onClick={() => setActiveSwitch(activeSwitch === 'T' ? null : 'T')}
            className={cn("kbtn w-10 h-10 font-bold", activeSwitch === 'T' && "bg-green-500/20 border-green-500 text-green-500")}
          >
            T
          </button>
          <button 
            onClick={() => setActiveSwitch(activeSwitch === 'F' ? null : 'F')}
            className={cn("kbtn w-10 h-10 font-bold", activeSwitch === 'F' && "bg-red-500/20 border-red-500 text-red-500")}
          >
            F
          </button>
          <div className="w-px h-6 bg-border mx-2"></div>
          <button onClick={takeScreenshot} className="kbtn ctrl h-9 px-3 text-xs gap-1">
            <Camera size={14} /> PNG
          </button>
          <button onClick={downloadWord} className="kbtn ctrl h-9 px-3 text-xs gap-1">
            <FileText size={14} /> Word
          </button>
          {status && <span className="text-green-500 text-xs font-mono flex items-center gap-1 animate-in fade-in"><CheckCircle2 size={14} /> {status}</span>}
        </div>
      </div>

      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2">
          <label className="text-xs font-mono text-text-muted uppercase tracking-wider">Rows:</label>
          <select 
            value={rows} 
            onChange={(e) => setRows(parseInt(e.target.value))}
            className="bg-surface border-2 border-blue-500 rounded-lg p-1 text-text-main font-mono text-sm outline-none"
          >
            {Array.from({ length: 32 }, (_, i) => <option key={i+1} value={i+1}>{i+1}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setCols(Math.max(1, cols - 1))} className="kbtn danger w-8 h-8"><Minus size={14} /></button>
          <span className="text-xs font-mono text-text-muted uppercase tracking-wider">Cols: {cols}</span>
          <button onClick={() => setCols(Math.min(12, cols + 1))} className="kbtn text-green-500 border-green-500/30 w-8 h-8"><Plus size={14} /></button>
        </div>
      </div>

      <div ref={tableRef} className="overflow-x-auto rounded-xl border border-border shadow-xl">
        <table className="logic-table min-w-full">
          <thead>
            <tr>
              {Array.from({ length: cols }, (_, i) => (
                <th key={`h-${i}`} className="p-0">
                  <input
                    id={`h-${i}`}
                    type="text"
                    value={data[`h-${i}`] || ''}
                    onChange={(e) => updateCell(`h-${i}`, e.target.value)}
                    placeholder={`Col ${i + 1}`}
                    className="w-full h-10 bg-transparent border-none text-center font-mono font-bold text-blue-500 outline-none placeholder:text-blue-500/30"
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }, (_, r) => (
              <tr key={`r-${r}`}>
                {Array.from({ length: cols }, (_, c) => (
                  <td key={`c-${r}-${c}`} className="p-0">
                    <input
                      id={`c-${r}-${c}`}
                      type="text"
                      value={data[`c-${r}-${c}`] || ''}
                      onChange={(e) => updateCell(`c-${r}-${c}`, e.target.value)}
                      onFocus={() => handleCellFocus(`c-${r}-${c}`)}
                      placeholder="—"
                      className={cn(
                        "w-full h-10 bg-transparent border-none text-center font-mono outline-none",
                        data[`c-${r}-${c}`] === 'T' ? 'text-green-500 font-bold' : data[`c-${r}-${c}`] === 'F' ? 'text-red-500 font-bold' : ''
                      )}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
