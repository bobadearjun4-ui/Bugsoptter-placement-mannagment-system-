import React, { useMemo, useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  INTERVIEW_MODES,
  INTERVIEW_OUTCOMES,
  INTERVIEW_ROUNDS,
  InterviewMode,
  InterviewOutcome,
  InterviewRecord,
  InterviewRound,
  Student,
  UserRole,
  generateRecordId,
} from '../../types/placement';
import {
  createInterviewRecord,
  deleteCollectionDoc,
  updateInterviewRecord,
} from '../../services/firestoreService';

interface InterviewTrackerModuleProps {
  interviews: InterviewRecord[];
  students: Student[];
  role: UserRole;
  currentUid: string;
}

export const InterviewTrackerModule: React.FC<InterviewTrackerModuleProps> = ({
  interviews,
  students,
  role,
  currentUid,
}) => {
  const canEdit = role === 'Admin' || role === 'Placement Executive';
  const canDelete = role === 'Admin';

  const [outcomeFilter, setOutcomeFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InterviewRecord | null>(null);

  const [studentId, setStudentId] = useState(students[0]?.id ?? '');
  const [company, setCompany] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [round, setRound] = useState<InterviewRound>('Technical Round 1');
  const [interviewDate, setInterviewDate] = useState(new Date().toISOString().slice(0, 10));
  const [interviewTime, setInterviewTime] = useState('11:00');
  const [mode, setMode] = useState<InterviewMode>('Virtual');
  const [outcome, setOutcome] = useState<InterviewOutcome>('Scheduled');
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    return [...interviews]
      .filter((iv) => outcomeFilter === 'ALL' || iv.outcome === outcomeFilter)
      .sort((a, b) => b.interviewDate.localeCompare(a.interviewDate));
  }, [interviews, outcomeFilter]);

  const counts = useMemo(() => {
    return {
      total: interviews.length,
      scheduled: interviews.filter((i) => i.outcome === 'Scheduled').length,
      cleared: interviews.filter((i) => i.outcome === 'Cleared').length,
      onHoldOrRejected: interviews.filter(
        (i) => i.outcome === 'On Hold' || i.outcome === 'Rejected'
      ).length,
    };
  }, [interviews]);

  const openAdd = () => {
    setEditing(null);
    setStudentId(students[0]?.id ?? '');
    setCompany('');
    setRoleTitle('');
    setRound('Technical Round 1');
    setInterviewDate(new Date().toISOString().slice(0, 10));
    setInterviewTime('11:00');
    setMode('Virtual');
    setOutcome('Scheduled');
    setFeedback('');
    setModalOpen(true);
  };

  const openEdit = (iv: InterviewRecord) => {
    setEditing(iv);
    setStudentId(iv.studentId);
    setCompany(iv.company);
    setRoleTitle(iv.roleTitle);
    setRound(iv.round);
    setInterviewDate(iv.interviewDate);
    setInterviewTime(iv.interviewTime);
    setMode(iv.mode);
    setOutcome(iv.outcome);
    setFeedback(iv.feedback);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !roleTitle.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await updateInterviewRecord({
          ...editing,
          company: company.trim(),
          roleTitle: roleTitle.trim(),
          round,
          interviewDate,
          interviewTime,
          mode,
          outcome,
          feedback: feedback.trim(),
        });
      } else {
        const student = students.find((s) => s.id === studentId) ?? students[0];
        if (!student) return;
        await createInterviewRecord(
          {
            id: generateRecordId('INT'),
            studentId: student.id,
            studentName: student.name,
            studentOwnerEmail: student.ownerEmail || student.email,
            company: company.trim(),
            roleTitle: roleTitle.trim(),
            round,
            interviewDate,
            interviewTime,
            mode,
            outcome,
            feedback: feedback.trim(),
          },
          currentUid
        );
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleMarkCleared = async (iv: InterviewRecord) => {
    await updateInterviewRecord({
      ...iv,
      outcome: 'Cleared',
    });
  };

  const outcomeTone = (oc: InterviewOutcome) => {
    if (oc === 'Cleared') return 'text-emerald-700 dark:text-emerald-400';
    if (oc === 'Scheduled') return 'text-indigo-600 dark:text-indigo-400';
    if (oc === 'On Hold') return 'text-amber-700 dark:text-amber-400';
    return 'text-rose-600 dark:text-rose-400';
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Rounds Logged
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {counts.total}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Upcoming / Scheduled
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
            {counts.scheduled}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Rounds Cleared
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {counts.cleared}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            On Hold / Rejected
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
            {counts.onHoldOrRejected}
          </p>
        </div>
      </div>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <select
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value)}
            aria-label="Filter interviews by outcome"
            className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Outcomes</option>
            {INTERVIEW_OUTCOMES.map((oc) => (
              <option key={oc} value={oc}>
                {oc}
              </option>
            ))}
          </select>

          {canEdit && (
            <button
              type="button"
              onClick={openAdd}
              disabled={students.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule Interview</span>
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No interview rounds logged for this filter.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {filtered.map((iv) => (
              <div
                key={iv.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums font-medium text-indigo-600 dark:text-indigo-400">
                      {iv.studentId}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {iv.studentName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {iv.interviewDate} {iv.interviewTime}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{iv.mode}</span>
                  </div>

                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    {iv.company} — {iv.round}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{iv.roleTitle}</p>
                  {iv.feedback && (
                    <p className="text-sm text-slate-600 dark:text-slate-300 pt-1">
                      {iv.feedback}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <span className={`text-xs font-medium mr-2 ${outcomeTone(iv.outcome)}`}>
                    {iv.outcome}
                  </span>

                  {canEdit && iv.outcome === 'Scheduled' && (
                    <button
                      type="button"
                      onClick={() => handleMarkCleared(iv)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md border border-emerald-200 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 whitespace-nowrap"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Mark Cleared</span>
                    </button>
                  )}

                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => openEdit(iv)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  )}

                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => deleteCollectionDoc('interviews', iv.id)}
                      className="p-1.5 rounded-md border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      aria-label={`Delete interview with ${iv.company}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                {editing ? 'Update Interview Round' : 'Schedule Interview Round'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="overflow-y-auto p-6 space-y-4">
              {!editing && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Student
                  </label>
                  <select
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.id} · {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. Accenture"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Role Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    placeholder="e.g. Associate Software Engineer"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Round
                  </label>
                  <select
                    value={round}
                    onChange={(e) => setRound(e.target.value as InterviewRound)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {INTERVIEW_ROUNDS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Mode
                  </label>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value as InterviewMode)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {INTERVIEW_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={interviewDate}
                    onChange={(e) => setInterviewDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Time
                  </label>
                  <input
                    type="text"
                    required
                    value={interviewTime}
                    onChange={(e) => setInterviewTime(e.target.value)}
                    placeholder="11:00 AM"
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Outcome
                </label>
                <select
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value as InterviewOutcome)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {INTERVIEW_OUTCOMES.map((oc) => (
                    <option key={oc} value={oc}>
                      {oc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Interviewer Feedback & Topics Asked
                </label>
                <textarea
                  rows={3}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Interview'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
