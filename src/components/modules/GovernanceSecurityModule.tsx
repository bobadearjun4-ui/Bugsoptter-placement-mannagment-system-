import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyRound,
  RefreshCw,
  Sliders,
} from 'lucide-react';
import {
  AuditLogEntry,
  DEFAULT_READINESS_WEIGHTS,
  ReadinessWeights,
  generateRecordId,
} from '../../types/placement';
import {
  createAuditLogEntry,
  saveReadinessWeights,
} from '../../services/firestoreService';
import {
  getAuthBearerToken,
  updateAdminPasscodeApi,
} from '../../services/apiClient';

interface GovernanceSecurityModuleProps {
  currentUid: string;
  actorName: string;
  readinessWeights: ReadinessWeights;
  auditLogs: AuditLogEntry[];
}

export const GovernanceSecurityModule: React.FC<GovernanceSecurityModuleProps> = ({
  currentUid,
  actorName,
  readinessWeights,
  auditLogs,
}) => {
  const [weightsDraft, setWeightsDraft] = useState<ReadinessWeights>(readinessWeights);
  const [weightsStatus, setWeightsStatus] = useState('');
  const [savingWeights, setSavingWeights] = useState(false);

  const [newPasscode, setNewPasscode] = useState('');
  const [passcodeStatus, setPasscodeStatus] = useState('');
  const [serverLogs, setServerLogs] = useState<AuditLogEntry[]>([]);
  const [logSearch, setLogSearch] = useState('');
  const [loadingLogs, setLoadingLogs] = useState(false);

  useEffect(() => {
    setWeightsDraft(readinessWeights);
  }, [readinessWeights]);

  const fetchServerLogs = async () => {
    const token = getAuthBearerToken();
    if (!token) return;
    setLoadingLogs(true);
    try {
      const res = await fetch('/api/audit-logs', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { logs?: AuditLogEntry[] };
        if (Array.isArray(data.logs)) setServerLogs(data.logs);
      }
    } catch {
      // Non-fatal
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    void fetchServerLogs();
  }, []);

  const weightSum =
    weightsDraft.technical +
    weightsDraft.communication +
    weightsDraft.resume +
    weightsDraft.linkedin +
    weightsDraft.naukri +
    weightsDraft.coding +
    weightsDraft.mockInterview +
    weightsDraft.activity;

  const handleSaveWeights = async (e: React.FormEvent) => {
    e.preventDefault();
    if (weightSum !== 100) {
      setWeightsStatus('Weights must total exactly 100%.');
      return;
    }
    setSavingWeights(true);
    setWeightsStatus('');
    try {
      await saveReadinessWeights({ ...weightsDraft, updatedBy: actorName }, currentUid);
      await createAuditLogEntry(
        {
          id: generateRecordId('AUD'),
          actorRole: 'Admin',
          actorId: actorName,
          action: 'READINESS_FORMULA_UPDATED',
          targetType: 'Settings',
          targetId: 'readiness_weights',
          details: `Updated formula weights (Tech ${weightsDraft.technical}%, Comm ${weightsDraft.communication}%, Resume ${weightsDraft.resume}%).`,
          timestampIso: new Date().toISOString(),
        },
        currentUid
      );
      setWeightsStatus('Readiness scoring formula saved across all student scorecards.');
    } finally {
      setSavingWeights(false);
    }
  };

  const handleSavePasscode = async (clear = false) => {
    setPasscodeStatus('');
    try {
      const res = await updateAdminPasscodeApi(clear ? '' : newPasscode.trim());
      setNewPasscode('');
      setPasscodeStatus(
        res.adminPasscodeRequired
          ? 'Admin passcode protection is enabled (hashed via scrypt).'
          : 'Admin passcode requirement cleared.'
      );
      void fetchServerLogs();
    } catch (err) {
      setPasscodeStatus(err instanceof Error ? err.message : 'Failed to update passcode.');
    }
  };

  const combinedLogs = useMemo(() => {
    const map = new Map<string, AuditLogEntry>();
    for (const item of [...serverLogs, ...auditLogs]) {
      if (!map.has(item.id)) map.set(item.id, item);
    }
    const q = logSearch.trim().toLowerCase();
    return Array.from(map.values())
      .filter(
        (l) =>
          !q ||
          l.action.toLowerCase().includes(q) ||
          l.actorId.toLowerCase().includes(q) ||
          l.details.toLowerCase().includes(q)
      )
      .sort((a, b) => (b.timestampIso || '').localeCompare(a.timestampIso || ''));
  }, [serverLogs, auditLogs, logSearch]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 2. Configurable Readiness Formula */}
        <form
          onSubmit={handleSaveWeights}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold flex items-center gap-2">
                <Sliders className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Placement Readiness Formula (%)</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Transparent category weights applied across student scorecards. Total must equal 100%.
              </p>
            </div>
            <span
              className={`font-mono text-xs font-bold tabular-nums ${
                weightSum === 100
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              Sum: {weightSum}%
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(
              [
                ['technical', 'Technical'],
                ['communication', 'Communication'],
                ['resume', 'Resume / ATS'],
                ['linkedin', 'LinkedIn'],
                ['naukri', 'Naukri'],
                ['coding', 'Coding Test'],
                ['mockInterview', 'Mock Interview'],
                ['activity', 'Job Activity'],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {label} (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={weightsDraft[key]}
                  onChange={(e) =>
                    setWeightsDraft((prev) => ({
                      ...prev,
                      [key]: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                    }))
                  }
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            ))}
          </div>

          {weightsStatus && (
            <p className="text-xs text-indigo-600 dark:text-indigo-400">{weightsStatus}</p>
          )}

          <div className="flex items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => setWeightsDraft({ ...DEFAULT_READINESS_WEIGHTS })}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700"
            >
              Reset Default (20/15/15/10...)
            </button>
            <button
              type="submit"
              disabled={savingWeights || weightSum !== 100}
              className="px-4 py-2 text-xs sm:text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white"
            >
              {savingWeights ? 'Saving...' : 'Save Scoring Formula'}
            </button>
          </div>
        </form>

        {/* 3. Admin Passcode Security */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Admin Console Passcode Protection</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Optional secondary passcode required when entering the Admin role (stored as salted scrypt hash on server).
            </p>
          </div>

          <div className="space-y-3">
            <input
              type="password"
              value={newPasscode}
              onChange={(e) => setNewPasscode(e.target.value)}
              placeholder="Enter new Admin passcode (min 4 chars)"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            {passcodeStatus && (
              <p className="text-xs text-indigo-600 dark:text-indigo-400">{passcodeStatus}</p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={newPasscode.trim().length < 4}
                onClick={() => handleSavePasscode(false)}
                className="px-4 py-2 text-xs sm:text-sm font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 disabled:opacity-50"
              >
                Enable / Update Passcode
              </button>
              <button
                type="button"
                onClick={() => handleSavePasscode(true)}
                className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700"
              >
                Clear Passcode
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Security Audit Logs */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold">Security &amp; Activity Audit Logs</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Immutable append-only trail of authentication events, AI runs, and data edits.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="search"
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              placeholder="Filter logs..."
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
            <button
              type="button"
              onClick={fetchServerLogs}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        <div className="max-h-[380px] overflow-y-auto overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-slate-500">
                <th className="py-2.5 pl-5 pr-3">Timestamp</th>
                <th className="py-2.5 px-3">Actor</th>
                <th className="py-2.5 px-3">Action</th>
                <th className="py-2.5 px-3">Target</th>
                <th className="py-2.5 pl-3 pr-5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {combinedLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    No audit events recorded in this session yet.
                  </td>
                </tr>
              ) : (
                combinedLogs.slice(0, 80).map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 pl-5 pr-3 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {log.timestampIso?.slice(0, 19).replace('T', ' ')}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {log.actorRole}
                      </span>{' '}
                      <span className="text-slate-400 font-mono">({log.actorId})</span>
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-500 whitespace-nowrap">
                      {log.targetType} · {log.targetId}
                    </td>
                    <td className="py-2.5 pl-3 pr-5 text-slate-600 dark:text-slate-300">
                      {log.details}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
