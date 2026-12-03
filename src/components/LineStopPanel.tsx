import { useState } from 'react';
import { useBoardStore } from '../store/boardStore';
import { toHHmm } from '../lib/time';
import { useNowMin } from '../hooks/useNowMin';
import TimeSelect from './TimeSelect';
import type { InformasiNote, LineStop } from '../domain/types';

type Row =
  | { kind: 'stop'; time: number; stop: LineStop }
  | { kind: 'note'; time: number; note: InformasiNote };

export default function LineStopPanel() {
  const shiftConfig = useBoardStore((s) => s.shiftConfig);
  const lineStops = useBoardStore((s) => s.lineStops);
  const informasiLog = useBoardStore((s) => s.informasiLog);
  const updateLineStop = useBoardStore((s) => s.updateLineStop);
  const removeLineStop = useBoardStore((s) => s.removeLineStop);
  const nowMin = useNowMin(shiftConfig);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStart, setEditStart] = useState(0);
  const [editEnd, setEditEnd] = useState(0);
  const [editKet, setEditKet] = useState('');

  const startEdit = (id: string, s: number, e: number, k: string) => {
    setEditingId(id);
    setEditStart(s);
    setEditEnd(e);
    setEditKet(k);
  };

  const saveEdit = () => {
    if (!editingId || editEnd <= editStart || !editKet.trim()) return;
    updateLineStop(editingId, editStart, editEnd, editKet.trim());
    setEditingId(null);
  };

  // Notes entered via Input Parameter's "Input Informasi" tab share this same
  // timeline table with line stops (merged and sorted by time), rather than
  // living only inside that modal. CATEGORY (AV/PE/RQ) is a line-stop-only
  // column; INFORMATION is a separate note-only column — the two are never
  // mixed, even though both render blank for the row kind they don't apply to.
  const rows: Row[] = [
    ...lineStops.map((stop): Row => ({ kind: 'stop', time: stop.startMin, stop })),
    ...informasiLog.map((note): Row => ({ kind: 'note', time: note.at, note })),
  ].sort((a, b) => a.time - b.time);

  return (
    <div className="text-white text-xs">
      <div className="bg-red-900/40 px-2 py-1 font-bold text-green-400">INFORMASI LINE STOP</div>

      <table className="w-full text-[11px]">
        <thead className="text-green-400">
          <tr className="border-b border-red-600/40">
            <th className="text-left px-2 py-1">TIME</th>
            <th className="text-left px-2 py-1">DUR</th>
            <th className="text-left px-2 py-1">PROBLEM</th>
            <th className="px-2 py-1">CATEGORY</th>
            <th className="text-left px-2 py-1">COUNTER MEASURE</th>
            <th className="px-2 py-1">INFORMATION</th>
            <th className="px-2 py-1"></th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr><td colSpan={7} className="px-2 py-2 text-gray-500">Belum ada line stop / informasi.</td></tr>
          )}
          {rows.map((row) => {
            if (row.kind === 'note') {
              const { note } = row;
              return (
                <tr key={note.id} className="border-b border-red-600/20">
                  <td className="px-2 py-1 tabular-nums">{toHHmm(note.at)}</td>
                  <td className="px-2 py-1">–</td>
                  <td className="px-2 py-1">–</td>
                  <td className="px-2 py-1 text-center">–</td>
                  <td className="px-2 py-1">–</td>
                  <td className="px-2 py-1 text-center">{note.text}</td>
                  <td className="px-2 py-1"></td>
                </tr>
              );
            }
            const s = row.stop;
            const running = s.endMin === null;
            return (
              <tr key={s.id} className="border-b border-red-600/20">
                {editingId === s.id ? (
                  <>
                    <td className="px-2 py-1" colSpan={2}>
                      <span className="inline-flex items-center gap-2">
                        <TimeSelect value={editStart} onChange={setEditStart} shift={shiftConfig} />
                        <span>–</span>
                        <TimeSelect value={editEnd} onChange={setEditEnd} shift={shiftConfig} />
                      </span>
                    </td>
                    <td className="px-2 py-1">
                      <input
                        className="bg-black border border-cyan-500 px-1 w-full"
                        value={editKet}
                        onChange={(e) => setEditKet(e.target.value)}
                      />
                    </td>
                    <td className="px-2 py-1 text-center text-gray-500">{s.category ?? 'AV'}</td>
                    <td className="px-2 py-1 text-gray-500">{s.counterMeasure ?? ''}</td>
                    <td className="px-2 py-1 text-center">–</td>
                    <td className="px-2 py-1 text-right whitespace-nowrap">
                      <button className="text-green-400 hover:text-green-200 mr-2" onClick={saveEdit}>✓</button>
                      <button className="text-gray-400 hover:text-gray-200" onClick={() => setEditingId(null)}>✕</button>
                    </td>
                  </>
                ) : (
                  <>
                    <td className="px-2 py-1 tabular-nums">
                      {toHHmm(s.startMin)}–{s.endMin === null ? <span className="text-red-400 font-bold animate-pulse">berlangsung</span> : toHHmm(s.endMin)}
                    </td>
                    <td className="px-2 py-1">{running ? Math.max(0, nowMin - s.startMin) : s.durationMin}'</td>
                    <td className="px-2 py-1">
                      {s.keterangan || (!running && <span className="text-amber-400 italic">keterangan belum diisi</span>)}
                    </td>
                    <td className="px-2 py-1 text-center">{s.category ?? 'AV'}</td>
                    <td className="px-2 py-1">{s.counterMeasure ?? ''}</td>
                    <td className="px-2 py-1 text-center">–</td>
                    <td className="px-2 py-1 text-right whitespace-nowrap">
                      {s.endMin !== null && (
                        <button
                          className="text-cyan-400 hover:text-cyan-200 mr-2"
                          title="Ubah"
                          onClick={() => startEdit(s.id, s.startMin, s.endMin as number, s.keterangan)}
                        >
                          ✎
                        </button>
                      )}
                      <button className="text-red-400 hover:text-red-200" onClick={() => removeLineStop(s.id)}>✕</button>
                    </td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
