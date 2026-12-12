import React, { useMemo, useState } from 'react';
import { ExternalLink, Search, X } from 'lucide-react';
import {
  REVIEW_STATUSES,
  ReviewStatus,
  Student,
  UserRole,
} from '../../types/placement';
import { updateStudentRecord } from '../../services/firestoreService';

export type ReviewChannel = 'resume' | 'linkedin' | 'naukri';

interface ProfileReviewModuleProps {
  channel: ReviewChannel;
  students: Student[];
  role: UserRole;
}

const CHANNEL_META: Record<
  ReviewChannel,
  {
    title: string;
    subtitle: string;
    scoreLabel: string;
    urlLabel: string;
    urlPlaceholder: string;
    notesLabel: string;
    nextStageSuggestion: Student['stage'];
  }
> = {
  resume: {
    title: 'Resume Review',
    subtitle: 'Audit ATS score, project quantification, and resume formatting readiness.',
    scoreLabel: 'ATS Score',
    urlLabel: 'Resume Document URL',
    urlPlaceholder: 'https://drive.google.com/...',
    notesLabel: 'Resume Audit Feedback',
    nextStageSuggestion: 'LinkedIn Review',
  },
  linkedin: {
    title: 'LinkedIn Review',
    subtitle: 'Verify headline keywords, featured projects, About summary, and profile visibility.',
    scoreLabel: 'Profile Score',
    urlLabel: 'LinkedIn Profile URL',
    urlPlaceholder: 'https://linkedin.com/in/username',
    notesLabel: 'LinkedIn Optimization Notes',
    nextStageSuggestion: 'Naukri Review',
  },
  naukri: {
    title: 'Naukri Review',
    subtitle: 'Track Naukri profile completeness, immediate joiner flags, and keyword density.',
    scoreLabel: 'Completeness %',
    urlLabel: 'Naukri Profile URL',
    urlPlaceholder: 'https://naukri.com/profile/...',
    notesLabel: 'Naukri Search Optimization Notes',
    nextStageSuggestion: 'Improvement Suggestions',
  },
};

function getChannelFields(student: Student, channel: ReviewChannel) {
  if (channel === 'resume') {
    return {
      status: student.resumeStatus,
      score: student.resumeScore,
      url: student.resumeUrl,
      notes: student.resumeNotes,
    };
  }
  if (channel === 'linkedin') {
    return {
      status: student.linkedinStatus,
      score: student.linkedinScore,
      url: student.linkedinUrl,
      notes: student.linkedinNotes,
    };
  }
  return {
    status: student.naukriStatus,
    score: student.naukriCompleteness,
    url: student.naukriUrl,
    notes: student.naukriNotes,
  };
}

function getStatusColor(status: ReviewStatus): string {
  switch (status) {
    case 'Approved':
      return 'text-emerald-700 dark:text-emerald-400';
    case 'Needs Revision':
      return 'text-rose-600 dark:text-rose-400';
    case 'In Review':
      return 'text-indigo-600 dark:text-indigo-400';
    default:
      return 'text-amber-700 dark:text-amber-400';
  }
}

export const ProfileReviewModule: React.FC<ProfileReviewModuleProps> = ({
  channel,
  students,
  role,
}) => {
  const meta = CHANNEL_META[channel];
  const canEdit = role === 'Admin' || role === 'Placement Executive';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  const [draftStatus, setDraftStatus] = useState<ReviewStatus>('Pending');
  const [draftScore, setDraftScore] = useState<number>(70);
  const [draftUrl, setDraftUrl] = useState<string>('');
  const [draftNotes, setDraftNotes] = useState<string>('');
  const [advanceStage, setAdvanceStage] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  const stats = useMemo(() => {
    const counts = {
      total: students.length,
      approved: 0,
      needsRevision: 0,
      pendingOrReview: 0,
      avgScore: 0,
    };
    let scoreSum = 0;
    for (const s of students) {
      const f = getChannelFields(s, channel);
      scoreSum += f.score;
      if (f.status === 'Approved') counts.approved += 1;
      else if (f.status === 'Needs Revision') counts.needsRevision += 1;
      else counts.pendingOrReview += 1;
    }
    counts.avgScore = students.length > 0 ? Math.round(scoreSum / students.length) : 0;
    return counts;
  }, [students, channel]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const f = getChannelFields(s, channel);
      if (statusFilter !== 'ALL' && f.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.technology.toLowerCase().includes(q)
      );
    });
  }, [students, channel, search, statusFilter]);

  const openEditor = (student: Student) => {
    const f = getChannelFields(student, channel);
    setEditingStudent(student);
    setDraftStatus(f.status);
    setDraftScore(f.score);
    setDraftUrl(f.url);
    setDraftNotes(f.notes);
    setAdvanceStage(false);
  };

  const handleSaveAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    setSaving(true);
    try {
      const updated: Student = { ...editingStudent };
      if (channel === 'resume') {
        updated.resumeStatus = draftStatus;
        updated.resumeScore = draftScore;
        updated.resumeUrl = draftUrl.trim();
        updated.resumeNotes = draftNotes.trim();
      } else if (channel === 'linkedin') {
        updated.linkedinStatus = draftStatus;
        updated.linkedinScore = draftScore;
        updated.linkedinUrl = draftUrl.trim();
        updated.linkedinNotes = draftNotes.trim();
      } else {
        updated.naukriStatus = draftStatus;
        updated.naukriCompleteness = draftScore;
        updated.naukriUrl = draftUrl.trim();
        updated.naukriNotes = draftNotes.trim();
      }

      if (advanceStage && draftStatus === 'Approved') {
        updated.stage = meta.nextStageSuggestion;
      }

      await updateStudentRecord(updated);
      setEditingStudent(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Approved Profiles
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {stats.approved}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Pending / In Review
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
            {stats.pendingOrReview}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Needs Revision
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
            {stats.needsRevision}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Average {meta.scoreLabel}
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
            {stats.avgScore}%
          </p>
        </div>
      </div>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              {meta.title} Queue
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {meta.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student..."
                className="pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by review status"
              className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">All Statuses</option>
              {REVIEW_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No student profiles match the current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 pl-5 pr-3">ID</th>
                  <th className="py-3 px-3">Student</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">{meta.scoreLabel}</th>
                  <th className="py-3 px-3">Profile Link</th>
                  <th className="py-3 px-3">Reviewer Notes</th>
                  {canEdit && <th className="py-3 pl-3 pr-5 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filtered.map((student) => {
                  const f = getChannelFields(student, channel);
                  return (
                    <tr
                      key={student.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 pl-5 pr-3 font-mono text-xs tabular-nums text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                        {student.id}
                      </td>
                      <td className="py-3.5 px-3 min-w-[180px]">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {student.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {student.technology} · {student.stage}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className={`text-xs font-medium ${getStatusColor(f.status)}`}>
                          {f.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 min-w-[130px]">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-indigo-600 dark:bg-indigo-500"
                              style={{ width: `${f.score}%` }}
                            />
                          </div>
                          <span className="font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                            {f.score}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {f.url ? (
                          <a
                            href={f.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                          >
                            <span>Open Link</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400 dark:text-slate-500">
                            Not provided
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 max-w-[260px]">
                        <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                          {f.notes || 'No audit remarks yet.'}
                        </p>
                      </td>
                      {canEdit && (
                        <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditor(student)}
                            className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            Update Audit
                          </button>
                        </td>
                      )}
                    </tr>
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
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  {meta.title} · {editingStudent.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  {editingStudent.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAudit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Review Status
                  </label>
                  <select
                    value={draftStatus}
                    onChange={(e) => setDraftStatus(e.target.value as ReviewStatus)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    {REVIEW_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {meta.scoreLabel} (0-100)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={draftScore}
                    onChange={(e) => setDraftScore(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {meta.urlLabel}
                </label>
                <input
                  type="url"
                  value={draftUrl}
                  onChange={(e) => setDraftUrl(e.target.value)}
                  placeholder={meta.urlPlaceholder}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {meta.notesLabel}
                </label>
                <textarea
                  rows={3}
                  value={draftNotes}
                  onChange={(e) => setDraftNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              {draftStatus === 'Approved' && (
                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={advanceStage}
                    onChange={(e) => setAdvanceStage(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>
                    Also move workflow stage to{' '}
                    <strong>{meta.nextStageSuggestion}</strong>
                  </span>
                </label>
              )}

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
