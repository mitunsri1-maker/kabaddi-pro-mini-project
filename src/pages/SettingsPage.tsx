import { Database, Download, RotateCcw, Save, Upload } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useLeague } from '../context/LeagueContext';

export const SettingsPage: React.FC = () => {
  const { dataset, updateSettings, resetToDemoData, importDatasetJson, addToast } = useLeague();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState(dataset.settings);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      ...form,
      halfDurationSeconds: Math.max(60, Number(form.halfDurationSeconds)),
      pointsForWin: Math.max(1, Number(form.pointsForWin)),
      pointsForTie: Math.max(0, Number(form.pointsForTie)),
      pointsForLossUnderSeven: Math.max(0, Number(form.pointsForLossUnderSeven)),
      defaultSuperRaidPoints: Math.min(7, Math.max(2, Number(form.defaultSuperRaidPoints))),
    });
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(dataset, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kabaddi-pro-league-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addToast({ title: 'League snapshot exported', variant: 'success' });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        importDatasetJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold text-[#F8FAFC]">League Rules &amp; Platform Settings</h2>
        <p className="text-sm text-[#94A3B8] mt-0.5">
          Configure match regulations, scoring rules, and prototype browser storage data.
        </p>
      </div>

      {/* Match & Scoring Rules */}
      <form
        onSubmit={handleSave}
        className="rounded-xl bg-[#151E29] border border-white/[0.08] overflow-hidden"
      >
        <div className="px-5 py-3.5 bg-[#101720] border-b border-white/[0.07]">
          <h3 className="text-sm font-semibold text-[#F8FAFC]">Competition Rules</h3>
        </div>
        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Half Duration (seconds)
              </label>
              <input
                type="number"
                min={60}
                max={3600}
                value={form.halfDurationSeconds}
                onChange={(e) => setForm({ ...form, halfDurationSeconds: Number(e.target.value) })}
                className="w-full bg-[#101720] border border-white/10 rounded-lg px-3 py-2 text-sm font-mono text-[#F8FAFC]"
              />
              <p className="text-[11px] text-[#64748B] mt-1">Standard Kabaddi half is 1200s (20:00)</p>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Default Super Raid Points
              </label>
              <input
                type="number"
                min={2}
                max={7}
                value={form.defaultSuperRaidPoints}
                onChange={(e) => setForm({ ...form, defaultSuperRaidPoints: Number(e.target.value) })}
                className="w-full bg-[#101720] border border-white/10 rounded-lg px-3 py-2 text-sm font-mono text-[#F8FAFC]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Standings Points (Win)
              </label>
              <input
                type="number"
                min={1}
                value={form.pointsForWin}
                onChange={(e) => setForm({ ...form, pointsForWin: Number(e.target.value) })}
                className="w-full bg-[#101720] border border-white/10 rounded-lg px-3 py-2 text-sm font-mono text-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Standings Points (Tie)
              </label>
              <input
                type="number"
                min={0}
                value={form.pointsForTie}
                onChange={(e) => setForm({ ...form, pointsForTie: Number(e.target.value) })}
                className="w-full bg-[#101720] border border-white/10 rounded-lg px-3 py-2 text-sm font-mono text-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Loss Bonus (Margin &le; 7)
              </label>
              <input
                type="number"
                min={0}
                value={form.pointsForLossUnderSeven}
                onChange={(e) =>
                  setForm({ ...form, pointsForLossUnderSeven: Number(e.target.value) })
                }
                className="w-full bg-[#101720] border border-white/10 rounded-lg px-3 py-2 text-sm font-mono text-[#F8FAFC]"
              />
            </div>
          </div>

          <label className="flex items-center gap-3 pt-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.autoApplyStandingsOnEnd}
              onChange={(e) => setForm({ ...form, autoApplyStandingsOnEnd: e.target.checked })}
              className="w-4 h-4 accent-[#FF7A1A]"
            />
            <span className="text-sm text-[#F8FAFC]">
              Automatically update League Standings when a match is finalized in Match Centre
            </span>
          </label>

          <div className="pt-4 border-t border-white/[0.08] flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-[#FF7A1A] hover:bg-[#EA6A0E] text-white transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>Save Rules</span>
            </button>
          </div>
        </div>
      </form>

      {/* Prototype Persistence & Backend Integration Note */}
      <section className="rounded-xl bg-[#151E29] border border-white/[0.08] overflow-hidden">
        <div className="px-5 py-3.5 bg-[#101720] border-b border-white/[0.07] flex items-center gap-2">
          <Database className="w-4 h-4 text-[#FF7A1A]" />
          <h3 className="text-sm font-semibold text-[#F8FAFC]">
            Data Persistence &amp; Backend Integration Layer
          </h3>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-sm text-[#94A3B8] leading-relaxed">
            This frontend prototype persists league state in your browser&apos;s{' '}
            <code className="font-mono text-xs text-[#F8FAFC] bg-[#101720] px-1.5 py-0.5 rounded">
              localStorage
            </code>{' '}
            through an isolated repository abstraction (
            <code className="font-mono text-xs text-[#F8FAFC] bg-[#101720] px-1.5 py-0.5 rounded">
              IKabaddiRepository
            </code>
            ). To connect a Java + JDBC + MySQL backend, swap the repository implementation with REST
            endpoints mapped to your relational tables (<code className="font-mono text-xs">teams</code>,{' '}
            <code className="font-mono text-xs">players</code>, <code className="font-mono text-xs">matches</code>,{' '}
            <code className="font-mono text-xs">match_events</code>).
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#1B2735] hover:bg-[#243447] text-[#F8FAFC] border border-white/10 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Export JSON Snapshot</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#1B2735] hover:bg-[#243447] text-[#F8FAFC] border border-white/10 transition-colors"
            >
              <Upload className="w-4 h-4" />
              <span>Import JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-[#EF4444]/15 hover:bg-[#EF4444]/25 text-[#EF4444] border border-[#EF4444]/30 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Demo Data</span>
            </button>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          void resetToDemoData();
        }}
        title="Reset League Data"
        message="Restore all teams, players, matches, and scoring timelines back to the default Kabaddi Pro demonstration dataset? Any custom edits stored in browser storage will be replaced."
        confirmLabel="Reset Dataset"
      />
    </div>
  );
};
