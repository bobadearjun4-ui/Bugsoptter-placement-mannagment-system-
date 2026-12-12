import React, { useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import {
  ACTIVITY_PLATFORMS,
  ActivityPlatform,
  JobSearchActivity,
  Student,
  UserRole,
  generateRecordId,
} from '../../types/placement';
import {
  createActivityRecord,
  deleteCollectionDoc,
} from '../../services/firestoreService';

interface JobSearchActivityModuleProps {
  activities: JobSearchActivity[];
  students: Student[];
  role: UserRole;
  currentUid: string;
}

export const JobSearchActivityModule: React.FC<JobSearchActivityModuleProps> = ({
  activities,
  students,
  role,
  currentUid,
}) => {
  const canDelete = role === 'Admin';
  const [platformFilter, setPlatformFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);

  const [studentId, setStudentId] = useState(students[0]?.id ?? '');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [platform, setPlatform] = useState<ActivityPlatform>('Naukri');
  const [applicationsSent, setApplicationsSent] = useState(5);
  const [outreachCount, setOutreachCount] = useState(3);
  const [assessmentsCompleted, setAssessmentsCompleted] = useState(1);
  const [hoursSpent, setHoursSpent] = useState(2.5);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    return activities
      .filter((a) => platformFilter === 'ALL' || a.platform === platformFilter)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [activities, platformFilter]);

  const totals = useMemo(() => {
    return activities.reduce(
      (acc, a) => ({
        apps: acc.apps + a.applicationsSent,
        outreach: acc.outreach + a.outreachCount,
        assessments: acc.assessments + a.assessmentsCompleted,
        hours: Math.round((acc.hours + a.hoursSpent) * 10) / 10,
      }),
      { apps: 0, outreach: 0, assessments: 0, hours: 0 }
    );
  }, [activities]);

  const openModal = () => {
    setStudentId(students[0]?.id ?? '');
    setDate(new Date().toISOString().slice(0, 10));
    setPlatform('Naukri');
    setApplicationsSent(5);
    setOutreachCount(3);
    setAssessmentsCompleted(1);
    setHoursSpent(2.5);
    setNotes('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find((s) => s.id === studentId) ?? students[0];
    if (!student) return;
    setSaving(true);
    try {
      await createActivityRecord(
        {
          id: generateRecordId('ACT'),
          studentId: student.id,
          studentName: student.name,
          studentOwnerEmail: student.ownerEmail || student.email,
          date,
          platform,
          applicationsSent,
          outreachCount,
          assessmentsCompleted,
          hoursSpent,
          notes: notes.trim(),
        },
        currentUid
      );
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Applications Sent
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
            {totals.apps}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Recruiter Outreach
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {totals.outreach}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Assessments Completed
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {totals.assessments}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Hours Logged
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {totals.hours}h
          </p>
        </div>
      </div>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            aria-label="Filter activity by platform"
            className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Platforms</option>
            {ACTIVITY_PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={openModal}
            disabled={students.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Log Activity</span>
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No job search activity logged yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 pl-5 pr-3">Date</th>
                  <th className="py-3 px-3">Student</th>
                  <th className="py-3 px-3">Platform</th>
                  <th className="py-3 px-3 text-right">Applied</th>
                  <th className="py-3 px-3 text-right">Outreach</th>
                  <th className="py-3 px-3 text-right">Tests</th>
                  <th className="py-3 px-3 text-right">Hours</th>
                  <th className="py-3 px-3">Notes</th>
                  {canDelete && <th className="py-3 pl-3 pr-5 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filtered.map((act) => (
                  <tr
                    key={act.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 pl-5 pr-3 font-mono text-xs tabular-nums whitespace-nowrap">
                      {act.date}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span className="font-medium text-slate-900 dark:text-slate-100">
                        {act.studentName}
                      </span>{' '}
                      <span className="font-mono text-xs text-slate-400">
                        ({act.studentId})
                      </span>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">{act.platform}</td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums">
                      {act.applicationsSent}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums">
                      {act.outreachCount}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums">
                      {act.assessmentsCompleted}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums">
                      {act.hoursSpent}h
                    </td>
                    <td className="py-3.5 px-3 max-w-[240px]">
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {act.notes || '—'}
                      </p>
                    </td>
                    {canDelete && (
                      <td className="py-3.5 pl-3 pr-5 text-right">
                        <button
                          type="button"
                          onClick={() => deleteCollectionDoc('activities', act.id)}
                          className="p-1.5 rounded-md border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                          aria-label="Delete activity log"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold">
                Log Daily Job Search Activity
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              {role !== 'Student' && (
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

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Platform
                  </label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value as ActivityPlatform)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {ACTIVITY_PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Applied
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    value={applicationsSent}
                    onChange={(e) => setApplicationsSent(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Outreach
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    value={outreachCount}
                    onChange={(e) => setOutreachCount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Tests
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={assessmentsCompleted}
                    onChange={(e) => setAssessmentsCompleted(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Hours
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={24}
                    step="0.5"
                    value={hoursSpent}
                    onChange={(e) => setHoursSpent(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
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
                  {saving ? 'Saving...' : 'Save Activity'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
