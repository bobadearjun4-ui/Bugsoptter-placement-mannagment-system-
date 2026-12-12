import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Sparkles, Target, UserCheck } from 'lucide-react';
import {
  JobApplication,
  JobOpening,
  JobSearchActivity,
  MockInterviewRecord,
  ReadinessWeights,
  Student,
  UserRole,
  computeStudentReadiness,
  generateRecordId,
} from '../../types/placement';
import { JobMatchItem, matchJobsApi } from '../../services/apiClient';
import {
  createApplicationRecord,
  createNotificationRecord,
} from '../../services/firestoreService';

interface AiJobMatchingModuleProps {
  students: Student[];
  jobOpenings: JobOpening[];
  activities: JobSearchActivity[];
  applications: JobApplication[];
  mockInterviews: MockInterviewRecord[];
  readinessWeights: ReadinessWeights;
  role: UserRole;
  currentUid: string;
}

export const AiJobMatchingModule: React.FC<AiJobMatchingModuleProps> = ({
  students,
  jobOpenings,
  activities,
  applications,
  mockInterviews,
  readinessWeights,
  role,
  currentUid,
}) => {
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id ?? '');
  const [matches, setMatches] = useState<JobMatchItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [appliedMsg, setAppliedMsg] = useState('');

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) ?? students[0],
    [students, selectedStudentId]
  );

  const openJobs = useMemo(
    () => jobOpenings.filter((j) => j.status === 'Open'),
    [jobOpenings]
  );

  const handleRunMatching = async () => {
    if (!selectedStudent) return;
    setError('');
    setLoading(true);
    try {
      const readiness = computeStudentReadiness(
        selectedStudent,
        activities,
        applications,
        mockInterviews,
        readinessWeights
      );
      const res = await matchJobsApi({
        student: { ...selectedStudent, readinessScore: readiness.overall },
        jobs: openJobs,
      });
      setMatches(
        [...(res.matches ?? [])].sort((a, b) => b.matchScore - a.matchScore)
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to run AI Job Matching.');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyOrShortlist = async (job: JobOpening, matchScore: number) => {
    if (!selectedStudent) return;
    const isStaff = role === 'Admin' || role === 'Placement Executive';
    const appRecord: JobApplication = {
      id: generateRecordId('APP'),
      studentId: selectedStudent.id,
      studentName: selectedStudent.name,
      studentOwnerEmail: selectedStudent.ownerEmail,
      company: job.companyName,
      roleTitle: job.title,
      location: job.location,
      packageLpa: job.packageLpa,
      source: 'Institute Drive',
      appliedDate: new Date().toISOString().slice(0, 10),
      status: isStaff ? 'Shortlisted' : 'Applied',
      followUpDate: new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10),
      notes: `Human-reviewed submission (AI match reference: ${Math.round(matchScore)}/100).`,
    };
    await createApplicationRecord(appRecord, currentUid);
    await createNotificationRecord(
      {
        id: generateRecordId('NOTIF'),
        targetRole: 'Student',
        targetStudentId: selectedStudent.id,
        category: 'New Job',
        title: `${isStaff ? 'Shortlisted' : 'Application Submitted'}: ${job.title}`,
        message: `${job.companyName} (${job.packageLpa} LPA). Track status in Job Application Tracker.`,
        isRead: false,
        createdAtIso: new Date().toISOString(),
      },
      currentUid
    );
    setAppliedMsg(`${selectedStudent.name} ${isStaff ? 'shortlisted' : 'applied'} for ${job.title} at ${job.companyName}.`);
    setTimeout(() => setAppliedMsg(''), 4000);
  };

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold flex items-center gap-2">
            <Target className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>AI Job Matching Engine</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Transparent 0–100 matching across {openJobs.length} open job requisitions. Human review governs every selection—no student is ever auto-rejected.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {role !== 'Student' && students.length > 0 && (
            <select
              value={selectedStudent?.id ?? ''}
              onChange={(e) => {
                setSelectedStudentId(e.target.value);
                setMatches([]);
              }}
              aria-label="Select candidate for job matching"
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.technology})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            disabled={loading || !selectedStudent || openJobs.length === 0}
            onClick={handleRunMatching}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            <span>{loading ? 'Evaluating Matches...' : 'Run AI Job Matching'}</span>
          </button>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="px-4 py-3 text-sm rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {appliedMsg && (
        <div className="px-4 py-3 text-sm rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{appliedMsg}</span>
        </div>
      )}

      {matches.length === 0 ? (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
          <p className="font-display text-base font-semibold">
            {openJobs.length === 0
              ? 'No open job requisitions found'
              : 'Ready to compute personalized job matches'}
          </p>
          <p className="text-sm text-slate-500 mt-1 max-w-lg mx-auto">
            Click &ldquo;Run AI Job Matching&rdquo; to compare {selectedStudent?.name ?? 'the candidate'}&apos;s skills, projects, certifications, and readiness against active company job openings.
          </p>
        </section>
      ) : (
        <div className="space-y-4">
          {matches.map((item) => {
            const job = openJobs.find((j) => j.id === item.jobId);
            if (!job) return null;
            const score = Math.round(item.matchScore);
            return (
              <article
                key={job.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                      {job.companyName} · {job.location} · {job.packageLpa} LPA
                    </p>
                    <h3 className="font-display text-lg font-semibold mt-0.5">{job.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Eligibility: <span className="font-medium text-slate-700 dark:text-slate-300">{item.eligibilityStatus}</span>
                    </p>
                  </div>

                  <div className="text-right min-w-[140px]">
                    <span className="text-xs text-slate-500 block">Job Match Score</span>
                    <span className="font-display text-2xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                      {score}/100
                    </span>
                    <div className="mt-1 w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600"
                        style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="font-medium text-emerald-700 dark:text-emerald-400 mb-1">
                      Matching Skills
                    </p>
                    <p className="text-slate-700 dark:text-slate-300">
                      {item.matchingSkills.join(' · ') || 'Transferable foundation'}
                    </p>
                  </div>
                  <div>
                    <p className="font-medium text-amber-700 dark:text-amber-400 mb-1">
                      Missing / Focus Skills
                    </p>
                    <p className="text-slate-700 dark:text-slate-300">
                      {item.missingSkills.join(' · ') || 'No major gaps'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs border-t border-slate-100 dark:border-slate-800 pt-3">
                  <div>
                    <p className="font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Match Reasons
                    </p>
                    <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-400">
                      {item.reasons.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Recommended Preparation Steps
                    </p>
                    <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-400">
                      {item.preparationSteps.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <span className="text-[11px] text-slate-500">
                    Human review applies — you may apply or shortlist regardless of automated score.
                  </span>
                  <button
                    type="button"
                    onClick={() => handleApplyOrShortlist(job, score)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>
                      {role === 'Admin' || role === 'Placement Executive'
                        ? 'Shortlist Candidate (Human Review)'
                        : 'Submit Application'}
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
