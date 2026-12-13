import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  FolderGit2,
  Globe,
  Lock,
} from 'lucide-react';
import {
  JobApplication,
  JobSearchActivity,
  MockInterviewRecord,
  PlacementRecord,
  PublicPortfolio,
  ReadinessWeights,
  Student,
  UserRole,
  computeStudentReadiness,
} from '../../types/placement';
import {
  syncPublicPortfolio,
  updateStudentRecord,
  updateStudentSelfFields,
} from '../../services/firestoreService';

interface DigitalPortfolioModuleProps {
  students: Student[];
  activities: JobSearchActivity[];
  applications: JobApplication[];
  mockInterviews: MockInterviewRecord[];
  placements: PlacementRecord[];
  readinessWeights: ReadinessWeights;
  role: UserRole;
  currentUid: string;
}

export const DigitalPortfolioModule: React.FC<DigitalPortfolioModuleProps> = ({
  students,
  activities,
  applications,
  mockInterviews,
  placements,
  readinessWeights,
  role,
  currentUid,
}) => {
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id ?? '');
  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) ?? students[0],
    [students, selectedStudentId]
  );

  const [education, setEducation] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [projects, setProjects] = useState('');
  const [certificationsText, setCertificationsText] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [resumeUrl, setResumeUrl] = useState('');
  const [achievements, setAchievements] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [slug, setSlug] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!selectedStudent) return;
    setEducation(selectedStudent.education ?? '');
    setSkillsText((selectedStudent.skills ?? []).join(', '));
    setProjects(selectedStudent.projects ?? '');
    setCertificationsText((selectedStudent.certifications ?? []).join(', '));
    setGithubUrl(selectedStudent.githubUrl ?? '');
    setLinkedinUrl(selectedStudent.linkedinUrl ?? '');
    setResumeUrl(selectedStudent.resumeUrl ?? '');
    setAchievements(selectedStudent.achievements ?? '');
    setIsPublic(Boolean(selectedStudent.portfolioPublic));
    setSlug(
      selectedStudent.portfolioSlug ||
        `${selectedStudent.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')}-${selectedStudent.id.toLowerCase()}`.slice(0, 64)
    );
  }, [selectedStudent]);

  if (!selectedStudent) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500">
        No student profile loaded.
      </div>
    );
  }

  const readiness = computeStudentReadiness(
    selectedStudent,
    activities,
    applications,
    mockInterviews,
    readinessWeights
  );

  const placement = placements.find(
    (p) => p.studentId === selectedStudent.id && p.offerStatus !== 'Declined'
  );

  const cleanSlug =
    slug.trim().replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase() ||
    selectedStudent.id.toLowerCase();

  const publicUrl = `${window.location.origin}/?portfolio=${encodeURIComponent(cleanSlug)}`;

  const handleSavePortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedBanner('');
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 30);
      const certifications = certificationsText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean)
        .slice(0, 20);

      const updatedStudent: Student = {
        ...selectedStudent,
        education: education.trim(),
        skills,
        projects: projects.trim(),
        certifications,
        githubUrl: githubUrl.trim(),
        linkedinUrl: linkedinUrl.trim(),
        resumeUrl: resumeUrl.trim(),
        achievements: achievements.trim(),
        portfolioPublic: isPublic,
        portfolioSlug: cleanSlug,
      };

      const publicRecord: PublicPortfolio = {
        id: cleanSlug,
        studentId: selectedStudent.id,
        name: selectedStudent.name,
        technology: selectedStudent.technology,
        batch: selectedStudent.batch,
        education: updatedStudent.education ?? '',
        skills,
        projects: updatedStudent.projects ?? '',
        certifications,
        githubUrl: updatedStudent.githubUrl ?? '',
        linkedinUrl: updatedStudent.linkedinUrl ?? '',
        resumeUrl: updatedStudent.resumeUrl ?? '',
        achievements: updatedStudent.achievements ?? '',
        placementStatus: selectedStudent.stage,
        placedCompany: placement ? placement.company : '',
        readinessScore: readiness.overall,
        isPublic,
      };

      if (role === 'Student') {
        await updateStudentSelfFields(selectedStudent.id, {
          education: updatedStudent.education,
          skills,
          projects: updatedStudent.projects,
          certifications,
          githubUrl: updatedStudent.githubUrl,
          achievements: updatedStudent.achievements,
          portfolioPublic: isPublic,
          portfolioSlug: cleanSlug,
        });
      } else {
        await updateStudentRecord(updatedStudent);
      }
      await syncPublicPortfolio(publicRecord, currentUid);
      setSavedBanner(
        isPublic
          ? 'Portfolio saved and published to your shareable public URL.'
          : 'Portfolio saved privately (public link disabled).'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(publicUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold flex items-center gap-2">
            <FolderGit2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>Shareable Digital Student Portfolio</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Curate your projects, skills, certifications, and links. Private phone &amp; email are never exposed on the public link.
          </p>
        </div>

        {role !== 'Student' && students.length > 1 && (
          <select
            value={selectedStudent.id}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            aria-label="Select student portfolio"
            className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.id})
              </option>
            ))}
          </select>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Editor */}
        <form
          onSubmit={handleSavePortfolio}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <span className="font-display text-sm font-semibold">Portfolio Details</span>
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="rounded border-slate-300"
              />
              {isPublic ? (
                <span className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5" /> Public Link Enabled
                </span>
              ) : (
                <span className="text-slate-500 inline-flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" /> Private Only
                </span>
              )}
            </label>
          </div>

          {savedBanner && (
            <div className="px-3 py-2 text-xs rounded-lg bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/60">
              {savedBanner}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium mb-1">Education</label>
            <input
              type="text"
              value={education}
              onChange={(e) => setEducation(e.target.value)}
              placeholder="B.E. Computer Engineering (8.3 CGPA)"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              Technical Skills (comma-separated)
            </label>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Projects</label>
            <textarea
              rows={3}
              value={projects}
              onChange={(e) => setProjects(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              Certifications (comma-separated)
            </label>
            <input
              type="text"
              value={certificationsText}
              onChange={(e) => setCertificationsText(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Achievements</label>
            <textarea
              rows={2}
              value={achievements}
              onChange={(e) => setAchievements(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">GitHub URL</label>
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">LinkedIn URL</label>
              <input
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Resume URL</label>
              <input
                type="url"
                value={resumeUrl}
                onChange={(e) => setResumeUrl(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Public Link Slug</label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white"
          >
            {saving ? 'Saving & Syncing...' : 'Save Portfolio Settings'}
          </button>
        </form>

        {/* Preview & Share Card */}
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Shareable Portfolio Link
              </span>
              <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                {isPublic ? 'Active with consent' : 'Consent required'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={publicUrl}
                className="flex-1 px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
              <button
                type="button"
                disabled={!isPublic}
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              {isPublic && (
                <a
                  href={`/?portfolio=${encodeURIComponent(cleanSlug)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
                >
                  <span>Open</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>

          <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                  {selectedStudent.name}
                </h3>
                <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium mt-0.5">
                  {selectedStudent.technology} · Batch {selectedStudent.batch}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-slate-400 block">Readiness Score</span>
                <span className="font-mono text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {readiness.overall}/100
                </span>
              </div>
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-300 space-y-2 border-t border-slate-100 dark:border-slate-800 pt-3">
              <p>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Placement Status:
                </span>{' '}
                {selectedStudent.stage}
                {placement ? ` (${placement.company})` : ''}
              </p>
              {education && (
                <p>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Education:
                  </span>{' '}
                  {education}
                </p>
              )}
              {skillsText && (
                <p>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Skills:
                  </span>{' '}
                  {skillsText
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
              {projects && (
                <div>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 block mb-0.5">
                    Projects:
                  </span>
                  <p className="whitespace-pre-line">{projects}</p>
                </div>
              )}
              {certificationsText && (
                <p>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Certifications:
                  </span>{' '}
                  {certificationsText}
                </p>
              )}
              {achievements && (
                <p>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Achievements:
                  </span>{' '}
                  {achievements}
                </p>
              )}
            </div>
          </article>
        </div>
      </div>
    </div>
  );
};
