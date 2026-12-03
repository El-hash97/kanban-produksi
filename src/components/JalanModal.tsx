import { useState } from 'react';
import { useBoardStore } from '../store/boardStore';
import { toHHmm } from '../lib/time';
import type { LineStopCategory } from '../domain/types';

// Shown right after JALAN closes a running line stop: STOP was a single tap
// so the stop time is exact, and the cause is usually only clear now. Lewati
// keeps the stop as-is (flagged "keterangan belum diisi" in the panel).
export default function JalanModal({ stopId, onClose }: { stopId: string; onClose: () => void }) {
  const stop = useBoardStore((s) => s.lineStops.find((l) => l.id === stopId));
  const updateLineStop = useBoardStore((s) => s.updateLineStop);
  const [problem, setProblem] = useState('');
  const [counterMeasure, setCounterMeasure] = useState('');
  const [category, setCategory] = useState<LineStopCategory>('AV');

  if (!stop || stop.endMin === null) return null;
  const { startMin, endMin } = stop;

  const save = () => {
    if (!problem.trim()) return;
    updateLineStop(stopId, startMin, endMin, problem.trim(), counterMeasure.trim(), category);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70" onClick={onClose}>
      <div
        className="bg-black border-2 border-cyan-500 text-white text-xs max-w-md w-[90vw] overflow-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between bg-cyan-900/40 px-3 py-2 border-b border-cyan-500/50">
          <span className="font-bold text-green-400">
            LINE STOP {toHHmm(startMin)}–{toHHmm(endMin)} ({endMin - startMin}&apos;)
          </span>
          <button className="text-gray-300 hover:text-white text-base" onClick={onClose} title="Tutup">✕</button>
        </div>
        <div className="p-4 space-y-2">
          <textarea
            className="w-full bg-black border border-cyan-500 px-2 py-1"
            rows={2}
            placeholder="Problem"
            value={problem}
            onChange={(e) => setProblem(e.target.value)}
            autoFocus
          />
          <textarea
            className="w-full bg-black border border-cyan-500 px-2 py-1"
            rows={2}
            placeholder="Counter Measure"
            value={counterMeasure}
            onChange={(e) => setCounterMeasure(e.target.value)}
          />
          <div className="flex gap-4">
            {(['AV', 'PE', 'RQ'] as const).map((c) => (
              <label key={c} className="flex items-center gap-1">
                <input type="radio" name="jalanCategory" checked={category === c} onChange={() => setCategory(c)} />
                {c}
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button className="px-3 py-1 rounded bg-gray-700 hover:bg-gray-600" onClick={onClose}>
              Lewati
            </button>
            <button
              className="px-3 py-1 rounded bg-green-700 hover:bg-green-600 font-bold disabled:opacity-40"
              onClick={save}
              disabled={!problem.trim()}
            >
              Simpan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
