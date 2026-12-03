import { useState } from 'react';
import BoardHeader from './components/BoardHeader';
import TimeGrid from './components/TimeGrid';
import LineStopPanel from './components/LineStopPanel';
import ModelSummary from './components/ModelSummary';
import BreakSettingsModal from './components/BreakSettingsModal';
import InputParameterModal from './components/InputParameterModal';
import UpdatePlanningModal from './components/UpdatePlanningModal';
import ConfirmModal from './components/ConfirmModal';
import JalanModal from './components/JalanModal';
import TappingPanel from './components/TappingPanel';
import SyncStatusBadge from './components/SyncStatusBadge';
import { useBoardStore } from './store/boardStore';
import { openLineStop } from './lib/scheduling';
import { useBoardSync } from './hooks/useBoardSync';

const TABS = [
  { key: 'linestop', label: 'INFORMASI LINE STOP' },
  { key: 'model', label: 'MODEL' },
  { key: 'tapping', label: 'URUTAN TAPPING FURNACE' },
] as const;

// Pintas ke Control Flask (aplikasi terpisah yang menggerakkan flask dari plan/line stop board ini).
const CONTROL_FLASK_URL = 'https://control-flask.vercel.app';

type TabKey =(typeof TABS)[number]['key'];

export default function App() {
  useBoardSync();
  const [tab, setTab] = useState<TabKey>('linestop');
  const [showSettings, setShowSettings] = useState(false);
  const [showInputParameter, setShowInputParameter] = useState(false);
  const [showUpdatePlanning, setShowUpdatePlanning] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const resetBoard = useBoardStore((s) => s.resetBoard);
  const lineRunning = useBoardStore((s) => !openLineStop(s.lineStops));
  const startLineStop = useBoardStore((s) => s.startLineStop);
  const endLineStop = useBoardStore((s) => s.endLineStop);
  const [closedStopId, setClosedStopId] = useState<string | null>(null);

  // STOP is one tap so the stop time is exact; the cause is filled in at JALAN.
  const jalan = () => {
    const id = endLineStop();
    if (id) setClosedStopId(id);
  };

  // Reset wipes lots/line stops/furnace overrides for both shifts and can't
  // be undone — confirm before actually clearing the shared board.
  const confirmReset = () => {
    resetBoard();
    setShowResetConfirm(false);
  };

  return (
    <div className="min-h-full bg-black p-2 text-white space-y-1">
      <BoardHeader />
      <TimeGrid />

      <div className="border-2 border-cyan-500/60">
        <div className="flex items-center flex-wrap">
          {TABS.map((t) => (
            <button
              key={t.key}
              className={`px-3 py-1 text-xs font-bold border-r border-cyan-500/40 ${
                tab === t.key ? 'bg-cyan-900/50 text-green-400' : 'text-gray-400 hover:text-white'
              }`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
          <a
            href={CONTROL_FLASK_URL}
            target="_blank"
            rel="noopener noreferrer"
            title="Buka Control Flask: pergerakan flask mengikuti plan dan line stop Shikake"
            className="px-3 py-1 text-xs font-bold border-r border-cyan-500/40 text-gray-400 hover:text-white"
          >
            CONTROL FLASK ↗
          </a>
          <div className="ml-auto flex items-center gap-2 px-2 py-1 text-xs">
            <SyncStatusBadge />
            {lineRunning ? (
              <button
                className="px-3 py-0.5 rounded bg-red-700 hover:bg-red-600 font-bold"
                title="Line berhenti sekarang (line stop berjalan sampai JALAN ditekan)"
                onClick={startLineStop}
              >
                ■ STOP
              </button>
            ) : (
              <button
                className="px-3 py-0.5 rounded bg-green-700 hover:bg-green-600 font-bold animate-pulse"
                title="Line jalan lagi, tutup line stop yang sedang berjalan"
                onClick={jalan}
              >
                ▶ JALAN
              </button>
            )}
            <button
              className="px-2 py-0.5 rounded bg-cyan-700 hover:bg-cyan-600"
              onClick={() => setShowInputParameter(true)}
            >
              ⚙ Input Parameter
            </button>
            <button
              className="px-2 py-0.5 rounded bg-cyan-700 hover:bg-cyan-600 inline-flex items-center gap-1"
              onClick={() => setShowUpdatePlanning(true)}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="5" y="3" width="14" height="18" rx="2" />
                <path d="M9 3h6a1 1 0 0 1 1 1v1a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" />
                <path d="M9 11h6M9 15h6M9 19h3" />
              </svg>
              Update Planning
            </button>
            <button
              className="px-2 py-0.5 rounded bg-gray-700 hover:bg-gray-600"
              title="Setting Dandori/Wakom/Istirahat"
              onClick={() => setShowSettings(true)}
            >
              ⚙ Setting
            </button>
            <button className="px-2 py-0.5 rounded bg-gray-700 hover:bg-gray-600" onClick={() => setShowResetConfirm(true)}>
              Reset
            </button>
          </div>
        </div>
        {tab === 'linestop' && <LineStopPanel />}
        {tab === 'model' && <ModelSummary />}
        {tab === 'tapping' && <TappingPanel />}
      </div>

      {showSettings && <BreakSettingsModal onClose={() => setShowSettings(false)} />}
      {showInputParameter && <InputParameterModal onClose={() => setShowInputParameter(false)} />}
      {showUpdatePlanning && <UpdatePlanningModal onClose={() => setShowUpdatePlanning(false)} />}
      {closedStopId && <JalanModal stopId={closedStopId} onClose={() => setClosedStopId(null)} />}
      {showResetConfirm && (
        <ConfirmModal
          title="RESET BOARD"
          message="Yakin ingin reset board? Semua nomor lot, informasi line stop, dan urutan tapping furnace akan dihapus."
          confirmLabel="Reset"
          onConfirm={confirmReset}
          onCancel={() => setShowResetConfirm(false)}
        />
      )}
    </div>
  );
}
