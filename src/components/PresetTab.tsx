import { useState } from 'react';
import { Parser, evaluate, getUniqueSubExpressions } from '../lib/logic-engine';
import { cn } from '../lib/utils';

const dot = (a: boolean, b: boolean) => a && b;
const vel = (a: boolean, b: boolean) => a || b;
const imp = (a: boolean, b: boolean) => !a || b;
const eq = (a: boolean, b: boolean) => a === b;
const not = (a: boolean) => !a;

interface PresetConfig {
  v: string[];
  s: string[];
  f: (d: Record<string, boolean>) => boolean[];
}

const config: Record<string, PresetConfig> = {
  "1": { v: ['P', 'Q'], s: ['P•Q', '~(P•Q)'], f: d => [dot(d.P, d.Q), not(dot(d.P, d.Q))] },
  "2": { v: ['P', 'Q'], s: ['~Q', 'P∨~Q'], f: d => [not(d.Q), vel(d.P, not(d.Q))] },
  "3": { v: ['P', 'Q'], s: ['P⊃Q'], f: d => [imp(d.P, d.Q)] },
  "4": { v: ['P', 'Q'], s: ['P∨Q', '~(P∨Q)'], f: d => [vel(d.P, d.Q), not(vel(d.P, d.Q))] },
  "5": { v: ['P', 'Q', 'R'], s: ['Q∨R', 'P•(Q∨R)'], f: d => [vel(d.Q, d.R), dot(d.P, vel(d.Q, d.R))] },
  "6": { v: ['P', 'Q', 'R'], s: ['P⊃Q', '~R', '(P⊃Q)•~R'], f: d => [imp(d.P, d.Q), not(d.R), dot(imp(d.P, d.Q), not(d.R))] },
  "7": { v: ['P', 'Q', 'R'], s: ['P•Q', '(P•Q)⊃R'], f: d => [dot(d.P, d.Q), imp(dot(d.P, d.Q), d.R)] },
  "8": { v: ['P', 'Q', 'R'], s: ['P≡Q', '(P≡Q)∨R'], f: d => [eq(d.P, d.Q), vel(eq(d.P, d.Q), d.R)] },
  "9": { v: ['P', 'Q', 'R'], s: ['~Q', 'P•~Q', '(P•~Q)⊃R'], f: d => [not(d.Q), dot(d.P, not(d.Q)), imp(dot(d.P, d.Q), d.R)] },
  "10": { v: ['P', 'Q', 'R', 'S'], s: ['P∨Q', 'R∨S', '(P∨Q)•(R∨S)'], f: d => [vel(d.P, d.Q), vel(d.R, d.S), dot(vel(d.P, d.Q), vel(d.R, d.S))] },
  "11": { v: ['P', 'Q', 'R'], s: ['~P', 'Q•R', '~P⊃(Q•R)'], f: d => [not(d.P), dot(d.Q, d.R), imp(not(d.P), dot(d.Q, d.R))] },
  "12": { v: ['P', 'Q', 'R'], s: ['~Q', '~Q∨R', 'P⊃(~Q∨R)'], f: d => [not(d.Q), vel(not(d.Q), d.R), imp(d.P, vel(not(d.Q), d.R))] },
  "13": { v: ['P', 'Q', 'R'], s: ['Q∨R', '~(Q∨R)', 'P≡~(Q∨R)'], f: d => [vel(d.Q, d.R), not(vel(d.Q, d.R)), eq(d.P, not(vel(d.Q, d.R)))] },
  "14": { v: ['P', 'Q', 'R', 'S'], s: ['P•Q', '~S', 'R•~S', '(P•Q)∨(R•~S)'], f: d => [dot(d.P, d.Q), not(d.S), dot(d.R, not(d.S)), vel(dot(d.P, d.Q), dot(d.R, not(d.S)))] },
  "15": { v: ['P', 'Q', 'R', 'S'], s: ['P⊃Q', 'R⊃S', '(P⊃Q)≡(R⊃S)'], f: d => [imp(d.P, d.Q), imp(d.R, d.S), eq(imp(d.P, d.Q), imp(d.R, d.S))] },
  "16": { v: ['P', 'Q', 'R'], s: ['Q•R', '~(Q•R)', 'P∨~(Q•R)'], f: d => [dot(d.Q, d.R), not(dot(d.Q, d.R)), vel(d.P, not(dot(d.Q, d.R)))] },
  "17": { v: ['P', 'Q', 'R'], s: ['~P', '~Q', '~Q∨R', '~P•(~Q∨R)'], f: d => [not(d.P), not(d.Q), vel(not(d.Q), d.R), dot(not(d.P), vel(not(d.Q), d.R))] },
  "18": { v: ['P', 'Q', 'R'], s: ['Q≡R', 'P⊃(Q≡R)'], f: d => [eq(d.Q, d.R), imp(d.P, eq(d.Q, d.R))] },
  "19": { v: ['P', 'Q', 'R', 'S'], s: ['P•Q', '~R', '~R∨S', '(P•Q)⊃(~R∨S)'], f: d => [dot(d.P, d.Q), not(d.R), vel(not(d.R), d.S), imp(dot(d.P, d.Q), vel(not(d.R), d.S))] },
  "20": { v: ['P', 'Q', 'R'], s: ['~R', 'Q⊃~R', 'P∨(Q⊃~R)'], f: d => [not(d.R), imp(d.Q, not(d.R)), vel(d.P, imp(d.Q, not(d.R)))] },
  "21": { v: ['P'], s: ['~P', 'P∨~P'], f: d => [not(d.P), vel(d.P, not(d.P))] },
  "22": { v: ['P', 'Q'], s: ['P•Q', '(P•Q)⊃P'], f: d => [dot(d.P, d.Q), imp(dot(d.P, d.Q), d.P)] },
  "23": { v: ['P', 'Q'], s: ['P⊃Q', '~Q', '(P⊃Q)∨~Q'], f: d => [imp(d.P, d.Q), not(d.Q), vel(imp(d.P, d.Q), not(d.Q))] },
  "24": { v: ['P', 'Q'], s: ['P∨Q', 'Q∨P', '(P∨Q)≡(Q∨P)'], f: d => [vel(d.P, d.Q), vel(d.Q, d.P), eq(vel(d.P, d.Q), vel(d.Q, d.P))] },
  "25": { v: ['P', 'Q'], s: ['Q⊃P', 'P⊃(Q⊃P)'], f: d => [imp(d.Q, d.P), imp(d.P, imp(d.Q, d.P))] },
  "26": { v: ['P'], s: ['~P', 'P•~P', '~(P•~P)'], f: d => [not(d.P), dot(d.P, not(d.P)), not(dot(d.P, not(d.P)))] },
  "27": { v: ['P', 'Q'], s: ['P•Q', 'Q•P', '(P•Q)⊃(Q•P)'], f: d => [dot(d.P, d.Q), dot(d.Q, d.P), imp(dot(d.P, d.Q), dot(d.Q, d.P))] },
  "28": { v: ['P'], s: ['P∨P', '(P∨P)≡P'], f: d => [vel(d.P, d.P), eq(vel(d.P, d.P), d.P)] },
  "29": { v: ['P'], s: ['P≡P'], f: d => [eq(d.P, d.P)] },
  "30": { v: ['P', 'Q'], s: ['P⊃Q', '~Q', '~P', '~Q⊃~P', '(P⊃Q)≡(~Q⊃~P)'], f: d => [imp(d.P, d.Q), not(d.Q), not(d.P), imp(not(d.Q), not(d.P)), eq(imp(d.P, d.Q), imp(not(d.Q), not(d.P)))] },
  "31": { v: ['P'], s: ['~P', 'P•~P'], f: d => [not(d.P), dot(d.P, not(d.P))] },
  "32": { v: ['P', 'Q'], s: ['P⊃Q', '~(P⊃Q)', '(P⊃Q)•~(P⊃Q)'], f: d => [imp(d.P, d.Q), not(imp(d.P, d.Q)), dot(imp(d.P, d.Q), not(imp(d.P, d.Q)))] },
  "33": { v: ['P', 'Q'], s: ['P•Q', '~(P•Q)', '(P•Q)•~(P•Q)'], f: d => [dot(d.P, d.Q), not(dot(d.P, d.Q)), dot(dot(d.P, d.Q), not(dot(d.P, d.Q)))] },
  "34": { v: ['P', 'Q'], s: ['P∨Q', '~(P∨Q)', 'P•~(P∨Q)'], f: d => [vel(d.P, d.Q), not(vel(d.P, d.Q)), dot(d.P, not(vel(d.P, d.Q)))] },
  "35": { v: ['P', 'Q'], s: ['~P', 'P∨Q', '~(P∨Q)', '~P•~(P∨Q)'], f: d => [not(d.P), vel(d.P, d.Q), not(vel(d.P, d.Q)), dot(not(d.P), not(vel(d.P, d.Q)))] },
  "36": { v: ['P', 'Q'], s: ['P⊃Q', '~P⊃Q', '~Q', '(P⊃Q)•(~P⊃Q)•~Q'], f: d => [imp(d.P, d.Q), imp(not(d.P), d.Q), not(d.Q), dot(dot(imp(d.P, d.Q), imp(not(d.P), d.Q)), not(d.Q))] },
  "37": { v: ['P', 'Q'], s: ['P•Q', '~P', '~Q', '~P•~Q', '(P•Q)•(~P•~Q)'], f: d => [dot(d.P, d.Q), not(d.P), not(d.Q), dot(not(d.P), not(d.Q)), dot(dot(d.P, d.Q), dot(not(d.P), not(d.Q)))] },
  "38": { v: ['P', 'Q'], s: ['P∨Q', '~P', '~Q', '~P•~Q', '(P∨Q)•(~P•~Q)'], f: d => [vel(d.P, d.Q), not(d.P), not(d.Q), dot(not(d.P), not(d.Q)), dot(vel(d.P, d.Q), dot(not(d.P), not(d.Q)))] },
  "39": { v: ['P', 'Q'], s: ['P∨Q', '~(P∨Q)', '~(P∨Q)•(P∨Q)'], f: d => [vel(d.P, d.Q), not(vel(d.P, d.Q)), dot(not(vel(d.P, d.Q)), vel(d.P, d.Q))] },
  "40": { v: ['P'], s: ['P⊃P', '~(P⊃P)', '(P⊃P)•~(P⊃P)'], f: d => [imp(d.P, d.P), not(imp(d.P, d.P)), dot(imp(d.P, d.P), not(imp(d.P, d.P)))] },
  "41": { v: ['P', 'Q'], s: ['P∨Q'], f: d => [vel(d.P, d.Q)] },
  "42": { v: ['P', 'Q'], s: ['P⊃Q', '(P⊃Q)•P'], f: d => [imp(d.P, d.Q), dot(imp(d.P, d.Q), d.P)] },
  "43": { v: ['P', 'Q'], s: ['P•Q', '~P', '~P•Q', '(P•Q)∨(~P•Q)'], f: d => [dot(d.P, d.Q), not(d.P), dot(not(d.P), d.Q), vel(dot(d.P, d.Q), dot(not(d.P), d.Q))] },
  "44": { v: ['P', 'Q', 'R'], s: ['P•Q', '~R', '(P•Q)⊃~R'], f: d => [dot(d.P, d.Q), not(d.R), imp(dot(d.P, d.Q), not(d.R))] },
  "45": { v: ['P', 'Q'], s: ['P∨Q', '~P⊃Q', '(P∨Q)•(~P⊃Q)'], f: d => [vel(d.P, d.Q), imp(not(d.P), d.Q), dot(vel(d.P, d.Q), imp(not(d.P), d.Q))] },
  "46": { v: ['P', 'Q'], s: ['~P', 'Q∨~P', 'P⊃(Q∨~P)'], f: d => [not(d.P), vel(d.Q, not(d.P)), imp(d.P, vel(d.Q, not(d.P)))] },
  "47": { v: ['P', 'Q', 'R'], s: ['Q⊃R', 'P•(Q⊃R)'], f: d => [imp(d.Q, d.R), dot(d.P, imp(d.Q, d.R))] },
  "48": { v: ['P', 'Q', 'R'], s: ['P∨~P', 'Q∨R', '(P∨~P)•(Q∨R)'], f: d => [vel(d.P, not(d.P)), vel(d.Q, d.R), dot(vel(d.P, not(d.P)), vel(d.Q, d.R))] },
  "49": { v: ['P', 'Q'], s: ['P•Q', '~P', '~Q', '~P•~Q', '(P•Q)∨(~P•~Q)'], f: d => [dot(d.P, d.Q), not(d.P), not(d.Q), dot(not(d.P), not(d.Q)), vel(dot(d.P, d.Q), dot(not(d.P), not(d.Q)))] },
  "50": { v: ['P', 'Q'], s: ['P⊃Q', '~P', '~P∨Q', '(P⊃Q)•(~P∨Q)'], f: d => [imp(d.P, d.Q), not(d.P), vel(not(d.P), d.Q), dot(imp(d.P, d.Q), vel(not(d.P), d.Q))] }
};

const presetOptions = [
  { label: "Original Exercises (1-20)", start: 1, end: 20 },
  { label: "Tautology (21-30)", start: 21, end: 30 },
  { label: "Contradiction (31-40)", start: 31, end: 40 },
  { label: "Contingent (41-50)", start: 41, end: 50 },
];

export default function PresetTab() {
  const [selectedId, setSelectedId] = useState<string>('');

  const currentConfig = selectedId ? config[selectedId] : null;
  const rowCount = currentConfig ? Math.pow(2, currentConfig.v.length) : 0;

  const getClassification = (results: boolean[]) => {
    if (results.every(r => r === true)) return { label: 'Tautology (पुनरुक्ति)', color: 'text-green-500 bg-green-500/10 border-green-500/30' };
    if (results.every(r => r === false)) return { label: 'Contradiction (व्याघात)', color: 'text-red-500 bg-red-500/10 border-red-500/30' };
    return { label: 'Contingent (आकस्मिक)', color: 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30' };
  };

  const rows = [];
  const finalResults: boolean[] = [];
  if (currentConfig) {
    for (let i = 0; i < rowCount; i++) {
      const vMap: Record<string, boolean> = {};
      currentConfig.v.forEach((v, idx) => {
        vMap[v] = !((i >> (currentConfig.v.length - 1 - idx)) & 1);
      });
      const steps = currentConfig.f(vMap);
      finalResults.push(steps[steps.length - 1]);
      rows.push({ vMap, steps });
    }
  }

  const classification = currentConfig ? getClassification(finalResults) : null;

  return (
    <div className="space-y-6">
      <div className="bg-surface/50 p-6 rounded-2xl border border-border">
        <label className="block text-[10px] font-black text-text-muted uppercase tracking-widest mb-3 font-mono">
          विश्लेषण के लिए प्रश्न चुनें (1–50):
        </label>
        <select 
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="w-full bg-surface border-2 border-blue-500 rounded-xl p-3 text-text-main outline-none font-hindi"
        >
          <option value="">-- प्रश्न का चयन करें --</option>
          {presetOptions.map(group => (
            <optgroup key={group.label} label={group.label}>
              {Array.from({ length: group.end - group.start + 1 }, (_, i) => {
                const id = (group.start + i).toString();
                return <option key={id} value={id}>{id}. {config[id].s[config[id].s.length-1]}</option>;
              })}
            </optgroup>
          ))}
        </select>
      </div>

      {currentConfig && (
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="flex justify-between items-center bg-surface/30 p-4 rounded-xl border border-border">
            <h2 className="text-lg font-bold font-mono text-blue-500">
              {selectedId}. {currentConfig.s[currentConfig.s.length - 1]}
            </h2>
            <span className={cn("text-[0.65rem] font-black px-3 py-1 rounded-full border uppercase tracking-widest font-mono", classification?.color)}>
              {classification?.label}
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border shadow-xl">
            <table className="logic-table">
              <thead>
                <tr>
                  {currentConfig.v.map(v => <th key={v} className="text-purple-500">{v}</th>)}
                  {currentConfig.s.map((s, i) => (
                    <th key={s} className={cn(i === currentConfig.s.length - 1 ? 'result-col' : 'sub-col')}>
                      {s}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i}>
                    {currentConfig.v.map(v => (
                      <td key={v} className={row.vMap[v] ? 'true-val' : 'false-val'}>
                        {row.vMap[v] ? 'T' : 'F'}
                      </td>
                    ))}
                    {row.steps.map((res, si) => (
                      <td key={si} className={cn(si === row.steps.length - 1 ? 'result-col' : '', res ? 'true-val' : 'false-val')}>
                        {res ? 'T' : 'F'}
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
