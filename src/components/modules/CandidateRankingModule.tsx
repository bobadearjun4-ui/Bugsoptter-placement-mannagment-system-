import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  JobApplication,
  JobSearchActivity,
  Student,
  UserRole,
} from '../../types/placement';
import { updateStudentRecord } from '../../services/firestoreService';

interface CandidateRankingModuleProps {
  students: Student[];
  activities: JobSearchActivity[];
  applications: JobApplication[];
  role: UserRole;
}

export const CandidateRankingModule: React.FC<CandidateRankingModuleProps> = ({
  students,
  activities,
  applications,
  role,
}) => {
  const canEdit = role === 'Admin' || role === 'Placement Executive';
  const [techFilter, setTechFilter] = useState('ALL');
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [techScore, setTechScore] = useState(75);
  const [commScore, setCommScore] = useState(75);
  const [saving, setSaving] = useState(false);

  const technologies = useMemo(
    () => Array.from(new Set(students.map((s) => s.technology))).sort(),
    [students]
  );

  const ranked = useMemo(() => {
    const filtered = students.filter(
      (s) => techFilter === 'ALL' || s.technology === techFilter
    );

    return filtered
      .map((s) => {
        const portalAvg = Math.round(
          (s.resumeScore + s.linkedinScore + s.naukriCompleteness) / 3
        );
        const studentApps = applications.filter((a) => a.studentId === s.id).length;
        const studentLogs = activities.filter((a) => a.studentId === s.id);
        const sentCount = studentLogs.reduce((sum, l) => sum + l.applicationsSent, 0);
        const activityBonus = Math.min(100, sentCount * 3 + studentApps * 15);

        const readinessScore = Math.round(
          s.technicalScore * 0.35 +
            s.communicationScore * 0.25 +
            portalAvg * 0.25 +
            activityBonus * 0.15
        );

        return {
          student: s,
          portalAvg,
          activityBonus,
          readinessScore,
        };
      })
      .sort((a, b) => b.readinessScore - a.readinessScore);
  }, [students, activities, applications, techFilter]);

  const handleOpenScoreModal = (s: Student) => {
    setEditingStudent(s);
    setTechScore(s.technicalScore);
    setCommScore(s.communicationScore);
  };

  const handleSaveScores = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    setSaving(true);
    try {
      await updateStudentRecord({
        ...editingStudent,
        technicalScore: techScore,
        communicationScore: commScore,
      });
      setEditingStudent(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Candidate Readiness Leaderboard
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Weighted index: 35% Technical Mock · 25% Communication · 25% Resume/LinkedIn/Naukri · 15% Search Activity
            </p>
          </div>
          <select
            value={techFilter}
            onChange={(e) => setTechFilter(e.target.value)}
            aria-label="Filter ranking by technology"
            className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Technologies</option>
            {technologies.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {ranked.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No candidates available to rank.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 pl-5 pr-3">Rank</th>
                  <th className="py-3 px-3">Candidate</th>
                  <th className="py-3 px-3 text-right">Technical</th>
                  <th className="py-3 px-3 text-right">Communication</th>
                  <th className="py-3 px-3 text-right">Portal Avg</th>
                  <th className="py-3 px-3 text-right">Activity</th>
                  <th className="py-3 px-3 text-right">Readiness</th>
                  {canEdit && <th className="py-3 pl-3 pr-5 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {ranked.map((row, idx) => (
                  <tr
                    key={row.student.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 pl-5 pr-3 font-mono text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                      #{String(idx + 1).padStart(2, '0')}
                    </td>
                    <td className="py-3.5 px-3 min-w-[190px]">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {row.student.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono">{row.student.id}</span> · {row.student.technology}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums">
                      {row.student.technicalScore}/100
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums">
                      {row.student.communicationScore}/100
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums">
                      {row.portalAvg}%
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums">
                      {row.activityBonus}%
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-sm font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                      {row.readinessScore}
                    </td>
                    {canEdit && (
                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleOpenScoreModal(row.student)}
                          className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          Edit Scores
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

      {editingStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold">
                Update Evaluation · {editingStudent.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveScores} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Technical Mock Score (0-100)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={techScore}
                  onChange={(e) => setTechScore(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Communication Score (0-100)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={commScore}
                  onChange={(e) => setCommScore(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Scores'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
