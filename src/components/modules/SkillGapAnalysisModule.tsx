import React, { useMemo, useState } from 'react';
import { AlertCircle, Compass, Sparkles } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Student, UserRole } from '../../types/placement';
import { SkillGapResponse, analyzeSkillGapApi } from '../../services/apiClient';

interface SkillGapAnalysisModuleProps {
  students: Student[];
  role: UserRole;
}

const TARGET_ROLES = [
  'Data Engineer',
  'Data Analyst',
  'Python Developer',
  'Java Developer',
  'Full Stack Developer',
  'Software Engineer',
];

export const SkillGapAnalysisModule: React.FC<SkillGapAnalysisModuleProps> = ({
  students,
  role,
}) => {
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id ?? '');
  const [targetRole, setTargetRole] = useState(TARGET_ROLES[0]);
  const [customRole, setCustomRole] = useState('');
  const [result, setResult] = useState<SkillGapResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) ?? students[0],
    [students, selectedStudentId]
  );

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    const roleChoice = customRole.trim() || targetRole;
    setError('');
    setLoading(true);
    try {
      const data = await analyzeSkillGapApi({
        student: selectedStudent,
        targetRole: roleChoice,
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Skill gap analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAnalyze}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold flex items-center gap-2">
              <Compass className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>AI Skill Gap Analysis &amp; Learning Roadmaps</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Benchmark current skills against target role expectations with 30-day and 60-day study plans.
            </p>
          </div>

          {role !== 'Student' && students.length > 0 && (
            <select
              value={selectedStudent?.id ?? ''}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              aria-label="Select student"
              className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.technology})
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Target Job Role
            </label>
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {TARGET_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Or Custom Target Role
            </label>
            <input
              type="text"
              value={customRole}
              onChange={(e) => setCustomRole(e.target.value)}
              placeholder="e.g. DevOps Engineer, QA SDET"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !selectedStudent}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white"
          >
            <Sparkles className="w-4 h-4" />
            <span>{loading ? 'Analyzing Gaps...' : 'Generate Skill Gap Plan'}</span>
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="px-4 py-3 text-xs sm:text-sm rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </form>

      {result && (
        <div className="space-y-6">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h3 className="font-display text-base font-semibold mb-1">
              Current vs Required Skill Levels
            </h3>
            <p className="text-xs text-slate-500 mb-4">{result.summary}</p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={result.skillsComparison}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="skill" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="currentLevel" name="Current Level" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="requiredLevel" name="Required Level" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-base font-semibold">
                Skill Gap Breakdown &amp; Practice Plan
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs text-slate-500">
                    <th className="py-3 pl-5 pr-3">Skill</th>
                    <th className="py-3 px-3 text-right">Current</th>
                    <th className="py-3 px-3 text-right">Required</th>
                    <th className="py-3 px-3 text-right">Gap</th>
                    <th className="py-3 px-3">Priority</th>
                    <th className="py-3 px-3">Learning Resource</th>
                    <th className="py-3 pl-3 pr-5">Practice Task</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {result.skillsComparison.map((row) => (
                    <tr key={row.skill}>
                      <td className="py-3 pl-5 pr-3 font-medium">{row.skill}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{row.currentLevel}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{row.requiredLevel}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">
                        {row.gap}
                      </td>
                      <td className="py-3 px-3 font-medium">{row.priority}</td>
                      <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">
                        {row.learningResource}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-xs text-slate-600 dark:text-slate-300">
                        {row.practiceTask}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h3 className="font-display text-sm font-semibold text-indigo-600 dark:text-indigo-400 mb-3">
                30-Day Focused Roadmap
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 list-disc pl-4">
                {result.roadmap30Days.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>
            </section>

            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h3 className="font-display text-sm font-semibold text-emerald-700 dark:text-emerald-400 mb-3">
                60-Day Job Readiness Roadmap
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 list-disc pl-4">
                {result.roadmap60Days.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
