import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, ChevronDown, ChevronUp, X } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  JobApplication,
  JobSearchActivity,
  MockInterviewRecord,
  ReadinessWeights,
  Student,
  UserRole,
  computeStudentReadiness,
} from '../../types/placement';
import { updateStudentRecord } from '../../services/firestoreService';

interface CandidateRankingModuleProps {
  students: Student[];
  activities: JobSearchActivity[];
  applications: JobApplication[];
  mockInterviews: MockInterviewRecord[];
  readinessWeights: ReadinessWeights;
  role: UserRole;
}

export const CandidateRankingModule: React.FC<CandidateRankingModuleProps> = ({
  students,
  activities,
  applications,
  mockInterviews,
  readinessWeights,
  role,
}) => {
  const canEdit = role === 'Admin' || role === 'Placement Executive';
  const [techFilter, setTechFilter] = useState('ALL');
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(
    students[0]?.id ?? null
  );
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [techScore, setTechScore] = useState(75);
  const [commScore, setCommScore] = useState(75);
  const [codingScore, setCodingScore] = useState(75);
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
        const breakdown = computeStudentReadiness(
          s,
          activities,
          applications,
          mockInterviews,
          readinessWeights
        );
        const studentMocks = mockInterviews.filter((m) => m.studentId === s.id);
        return {
          student: s,
          breakdown,
          mockCount: studentMocks.length,
        };
      })
      .sort((a, b) => b.breakdown.overall - a.breakdown.overall);
  }, [students, activities, applications, mockInterviews, readinessWeights, techFilter]);

  const handleOpenScoreModal = (s: Student) => {
    setEditingStudent(s);
    setTechScore(s.technicalScore);
    setCommScore(s.communicationScore);
    setCodingScore(s.codingAssessmentScore ?? Math.round(s.technicalScore * 0.92));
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
        codingAssessmentScore: codingScore,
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
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Award className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Placement Readiness Scorecard &amp; Leaderboard</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
              Formula: {readinessWeights.technical}% Tech · {readinessWeights.communication}% Comm · {readinessWeights.resume}% Resume · {readinessWeights.linkedin}% LinkedIn · {readinessWeights.naukri}% Naukri · {readinessWeights.coding}% Coding · {readinessWeights.mockInterview}% Mock · {readinessWeights.activity}% Activity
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
                  <th className="py-3 px-3 text-right">Tech</th>
                  <th className="py-3 px-3 text-right">Comm</th>
                  <th className="py-3 px-3 text-right">Coding</th>
                  <th className="py-3 px-3 text-right">Mock</th>
                  <th className="py-3 px-3 text-right">Readiness</th>
                  <th className="py-3 pl-3 pr-5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {ranked.map((row, idx) => {
                  const isExpanded = expandedStudentId === row.student.id;
                  const codingCat = row.breakdown.categories.find((c) => c.key === 'coding');
                  const mockCat = row.breakdown.categories.find((c) => c.key === 'mockInterview');
                  return (
                    <React.Fragment key={row.student.id}>
                      <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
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
                          {row.student.technicalScore}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums">
                          {row.student.communicationScore}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums">
                          {codingCat?.score ?? 0}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums">
                          {mockCat?.score ?? 0}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-sm font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                          {row.breakdown.overall}/100
                        </td>
                        <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedStudentId(isExpanded ? null : row.student.id)
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <span>Scorecard</span>
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => handleOpenScoreModal(row.student)}
                                className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                Edit
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/70 dark:bg-slate-950/40">
                          <td colSpan={8} className="p-5">
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                              <div className="h-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
                                <p className="text-xs font-semibold mb-2">
                                  8-Category Readiness Breakdown
                                </p>
                                <ResponsiveContainer width="100%" height="88%">
                                  <BarChart
                                    data={row.breakdown.categories}
                                    layout="vertical"
                                    margin={{ left: 10, right: 12 }}
                                  >
                                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                                    <XAxis type="number" domain={[0, 100]} hide />
                                    <YAxis
                                      type="category"
                                      dataKey="label"
                                      width={110}
                                      tick={{ fontSize: 10 }}
                                    />
                                    <Tooltip />
                                    <Bar dataKey="score" fill="#4f46e5" radius={[0, 4, 4, 0]} />
                                  </BarChart>
                                </ResponsiveContainer>
                              </div>

                              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3 text-xs">
                                <div>
                                  <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                                    Key Strengths
                                  </p>
                                  <ul className="mt-1 space-y-1 text-slate-600 dark:text-slate-300">
                                    {row.breakdown.strengths.length > 0 ? (
                                      row.breakdown.strengths.map((s) => <li key={s}>· {s}</li>)
                                    ) : (
                                      <li>Building foundational readiness</li>
                                    )}
                                  </ul>
                                </div>
                                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                                  <p className="font-semibold text-amber-700 dark:text-amber-400">
                                    Priority Improvement Areas
                                  </p>
                                  <ul className="mt-1 space-y-1 text-slate-600 dark:text-slate-300">
                                    {row.breakdown.weaknesses.length > 0 ? (
                                      row.breakdown.weaknesses.map((w) => <li key={w}>· {w}</li>)
                                    ) : (
                                      <li>All categories above target threshold (75+)</li>
                                    )}
                                  </ul>
                                </div>
                              </div>

                              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5 text-xs">
                                <p className="font-semibold text-slate-900 dark:text-slate-100">
                                  Recommended Next Actions
                                </p>
                                <ul className="space-y-1.5 text-slate-600 dark:text-slate-300">
                                  {row.breakdown.nextActions.map((act, i) => (
                                    <li key={i} className="flex items-start gap-1.5">
                                      <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                                      <span>{act}</span>
                                    </li>
                                  ))}
                                </ul>
                                <p className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 font-mono">
                                  Historical signals: {row.mockCount} AI Mock Interviews · ATS{' '}
                                  {row.student.atsScore ?? row.student.resumeScore}/100
                                </p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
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
                  Technical Score (0-100)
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
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Coding Assessment Score (0-100)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={codingScore}
                  onChange={(e) => setCodingScore(Number(e.target.value))}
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
