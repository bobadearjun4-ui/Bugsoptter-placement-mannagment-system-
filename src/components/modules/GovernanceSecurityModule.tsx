import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  AuditLogEntry,
  DEFAULT_EXECUTIVES,
  DEFAULT_READINESS_WEIGHTS,
  ReadinessWeights,
  RoleAssignment,
  Student,
  UserAccount,
  UserRole,
  generateRecordId,
} from '../../types/placement';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  PersistenceMode,
  createAuditLogEntry,
  deleteRoleAssignment,
  saveReadinessWeights,
  saveRoleAssignment,
  subscribeRoleAssignments,
  subscribeUsersDirectory,
  updateUserAccountRole,
} from '../../services/firestoreService';
import {
  getAuthBearerToken,
  updateAdminPasscodeApi,
} from '../../services/apiClient';

interface GovernanceSecurityModuleProps {
  role: UserRole;
  authMode: PersistenceMode;
  currentUid: string;
  actorName: string;
  readinessWeights: ReadinessWeights;
  auditLogs: AuditLogEntry[];
  students: Student[];
}

export const GovernanceSecurityModule: React.FC<GovernanceSecurityModuleProps> = ({
  role,
  authMode,
  currentUid,
  actorName,
  readinessWeights,
  auditLogs,
  students,
}) => {
  const isAdmin = role === 'Admin';
  const [weightsDraft, setWeightsDraft] = useState<ReadinessWeights>(readinessWeights);
  const [weightsStatus, setWeightsStatus] = useState('');
  const [savingWeights, setSavingWeights] = useState(false);

  const [newPasscode, setNewPasscode] = useState('');
  const [passcodeStatus, setPasscodeStatus] = useState('');
  const [serverLogs, setServerLogs] = useState<AuditLogEntry[]>([]);
  const [logSearch, setLogSearch] = useState('');
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Firestore RBAC Directory
  const [roleAssignments, setRoleAssignments] = useState<RoleAssignment[]>([]);
  const [usersDirectory, setUsersDirectory] = useState<UserAccount[]>([]);
  const [assignEmail, setAssignEmail] = useState('');
  const [assignDisplayName, setAssignDisplayName] = useState('');
  const [assignRole, setAssignRole] = useState<UserRole>('Placement Executive');
  const [assignExecName, setAssignExecName] = useState<string>(DEFAULT_EXECUTIVES[0]);
  const [assignStudentId, setAssignStudentId] = useState<string>(students[0]?.id ?? 'BS1001');
  const [rbacStatus, setRbacStatus] = useState('');
  const [savingRbac, setSavingRbac] = useState(false);

  useEffect(() => {
    setWeightsDraft(readinessWeights);
  }, [readinessWeights]);

  useEffect(() => {
    if (authMode !== 'firestore') {
      setRoleAssignments([]);
      setUsersDirectory([]);
      return;
    }
    const unsubAssign = subscribeRoleAssignments(setRoleAssignments);
    const unsubUsers = subscribeUsersDirectory(setUsersDirectory);
    return () => {
      unsubAssign();
      unsubUsers();
    };
  }, [authMode]);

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

  const handleSaveRoleAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setRbacStatus('');
    const cleanEmail = assignEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setRbacStatus('Please enter a valid Google email address.');
      return;
    }
    if (!isAdmin) {
      setRbacStatus('Only Admin can provision user roles.');
      return;
    }
    setSavingRbac(true);
    try {
      await saveRoleAssignment(
        {
          email: cleanEmail,
          displayName: assignDisplayName.trim() || cleanEmail,
          role: assignRole,
          executiveName: assignRole === 'Placement Executive' ? assignExecName : undefined,
          linkedStudentId: assignRole === 'Student' ? assignStudentId : undefined,
        },
        currentUid
      );
      await createAuditLogEntry(
        {
          id: generateRecordId('AUD'),
          actorRole: 'Admin',
          actorId: actorName,
          action: 'RBAC_ROLE_PROVISIONED',
          targetType: 'RoleAssignment',
          targetId: cleanEmail.slice(0, 64),
          details: `Provisioned ${assignRole} access for ${cleanEmail}.`,
          timestampIso: new Date().toISOString(),
        },
        currentUid
      );
      setAssignEmail('');
      setAssignDisplayName('');
      setRbacStatus(`Provisioned ${assignRole} access for ${cleanEmail}.`);
    } catch (err) {
      setRbacStatus(err instanceof Error ? err.message : 'Failed to provision role assignment.');
    } finally {
      setSavingRbac(false);
    }
  };

  const handleUpdateLiveUserRole = async (user: UserAccount, nextRole: UserRole) => {
    setRbacStatus('');
    try {
      await updateUserAccountRole({
        ...user,
        role: nextRole,
      });
      setRbacStatus(`Updated ${user.email} role to ${nextRole}.`);
    } catch (err) {
      setRbacStatus(err instanceof Error ? err.message : 'Unable to update user role.');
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

  const assignableRoles: UserRole[] = ['Admin', 'Placement Executive', 'Student'];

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

      {/* 3b. Firestore RBAC Provisioning & User Directory */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Firestore RBAC Role Provisioning</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Admin ({BOOTSTRAPPED_ADMIN_EMAIL} and provisioned Admins) can manage Admin, Placement Executive, and Student accounts.
            </p>
          </div>
          <span className="text-xs font-mono px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300">
            Sync: {authMode === 'firestore' ? 'Firestore Cloud' : 'Local Fallback'}
          </span>
        </div>

        {authMode !== 'firestore' ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg p-3">
            Currently running in Local Fallback mode. Sign in with a verified Google Admin account on the home screen to provision live Firestore user roles.
          </p>
        ) : (
          <div className="space-y-4">
            <form
              onSubmit={handleSaveRoleAssignment}
              className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
            >
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Google Email
                </label>
                <input
                  type="email"
                  required
                  value={assignEmail}
                  onChange={(e) => setAssignEmail(e.target.value)}
                  placeholder="executive@institute.com"
                  className="w-full px-3 py-1.5 text-xs sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={assignDisplayName}
                  onChange={(e) => setAssignDisplayName(e.target.value)}
                  placeholder="Full name"
                  className="w-full px-3 py-1.5 text-xs sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Assigned Role
                </label>
                <select
                  value={assignRole}
                  onChange={(e) => setAssignRole(e.target.value as UserRole)}
                  className="w-full px-3 py-1.5 text-xs sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {assignableRoles.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end gap-2">
                {assignRole === 'Placement Executive' && (
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Executive Name
                    </label>
                    <select
                      value={assignExecName}
                      onChange={(e) => setAssignExecName(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      {DEFAULT_EXECUTIVES.map((ex) => (
                        <option key={ex} value={ex}>
                          {ex}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {assignRole === 'Student' && (
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Student ID
                    </label>
                    <select
                      value={assignStudentId}
                      onChange={(e) => setAssignStudentId(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs sm:text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      {students.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.id} ({st.name})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={savingRbac}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white whitespace-nowrap shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{savingRbac ? 'Saving...' : 'Assign'}</span>
                </button>
              </div>
            </form>

            {rbacStatus && (
              <p className="text-xs text-indigo-600 dark:text-indigo-400">{rbacStatus}</p>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
                  Provisioned Email Mappings ({roleAssignments.length})
                </div>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-48 overflow-y-auto text-xs">
                  {roleAssignments.length === 0 ? (
                    <p className="p-3 text-slate-500">No email role mappings added yet.</p>
                  ) : (
                    roleAssignments.map((ra) => {
                      const lockedFromAdmin = ra.email === BOOTSTRAPPED_ADMIN_EMAIL;
                      return (
                        <div key={ra.id} className="px-3.5 py-2 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-medium truncate">{ra.email}</p>
                            <p className="text-[11px] text-slate-500">
                              {ra.role}
                              {ra.executiveName ? ` · ${ra.executiveName}` : ''}
                              {ra.linkedStudentId ? ` · ${ra.linkedStudentId}` : ''}
                            </p>
                          </div>
                          {!lockedFromAdmin && (
                            <button
                              type="button"
                              onClick={() => void deleteRoleAssignment(ra.id)}
                              aria-label={`Remove role assignment for ${ra.email}`}
                              className="p-1.5 text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
                  Active Signed-In Accounts ({usersDirectory.length})
                </div>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-48 overflow-y-auto text-xs">
                  {usersDirectory.length === 0 ? (
                    <p className="p-3 text-slate-500">No Firestore user profiles found.</p>
                  ) : (
                    usersDirectory.map((usr) => {
                      const isTargetProtected =
                        usr.email === BOOTSTRAPPED_ADMIN_EMAIL || !isAdmin;
                      return (
                        <div key={usr.uid} className="px-3.5 py-2 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-medium truncate">{usr.email}</p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {usr.displayName}
                              {usr.executiveName ? ` · ${usr.executiveName}` : ''}
                              {usr.linkedStudentId ? ` · ${usr.linkedStudentId}` : ''}
                            </p>
                          </div>
                          <select
                            value={usr.role}
                            disabled={isTargetProtected}
                            onChange={(e) =>
                              void handleUpdateLiveUserRole(usr, e.target.value as UserRole)
                            }
                            aria-label={`Role for ${usr.email}`}
                            className="px-2 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:opacity-60"
                          >
                            {(['Admin', 'Placement Executive', 'Student'] as UserRole[]).map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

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
