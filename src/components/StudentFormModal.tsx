import React, { useState, useEffect } from 'react';
import { KeyRound, X } from 'lucide-react';
import {
  DEFAULT_EXECUTIVES,
  DEFAULT_TECHNOLOGIES,
  JobSearchStatus,
  PLACEMENT_STAGES,
  PlacementStage,
  Student,
  UserRole,
} from '../types/placement';
import { setStudentCredentialsApi } from '../services/apiClient';

interface StudentFormModalProps {
  isOpen: boolean;
  mode: 'add' | 'edit';
  role: UserRole;
  activeExecutiveName?: string;
  initialStudent: Student | null;
  existingStudents: Student[];
  nextStudentId: string;
  onClose: () => void;
  onSubmit: (student: Student) => Promise<void> | void;
}

export const StudentFormModal: React.FC<StudentFormModalProps> = ({
  isOpen,
  mode,
  role,
  activeExecutiveName,
  initialStudent,
  existingStudents,
  nextStudentId,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [technology, setTechnology] = useState(DEFAULT_TECHNOLOGIES[0]);
  const [batch, setBatch] = useState('');
  const [courseCompletionDate, setCourseCompletionDate] = useState('');
  const [assignedExecutive, setAssignedExecutive] = useState(DEFAULT_EXECUTIVES[0]);
  const [jobSearchStatus, setJobSearchStatus] = useState<JobSearchStatus>('Active');
  const [stage, setStage] = useState<PlacementStage>('Course Completed');
  const [notes, setNotes] = useState('');

  // Extended profile & credentials
  const [education, setEducation] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [projects, setProjects] = useState('');
  const [certificationsText, setCertificationsText] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [achievements, setAchievements] = useState('');
  const [codingAssessmentScore, setCodingAssessmentScore] = useState(75);
  const [portfolioPublic, setPortfolioPublic] = useState(false);

  const [loginId, setLoginId] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && initialStudent) {
      setName(initialStudent.name);
      setPhone(initialStudent.phone);
      setEmail(initialStudent.email);
      setTechnology(initialStudent.technology);
      setBatch(initialStudent.batch);
      setCourseCompletionDate(initialStudent.courseCompletionDate);
      setAssignedExecutive(initialStudent.assignedExecutive);
      setJobSearchStatus(initialStudent.jobSearchStatus);
      setStage(initialStudent.stage);
      setNotes(initialStudent.notes);
      setEducation(initialStudent.education ?? '');
      setSkillsText((initialStudent.skills ?? []).join(', '));
      setProjects(initialStudent.projects ?? '');
      setCertificationsText((initialStudent.certifications ?? []).join(', '));
      setGithubUrl(initialStudent.githubUrl ?? '');
      setAchievements(initialStudent.achievements ?? '');
      setCodingAssessmentScore(initialStudent.codingAssessmentScore ?? 75);
      setPortfolioPublic(Boolean(initialStudent.portfolioPublic));
      setLoginId(initialStudent.loginId || initialStudent.id);
      setNewPassword('');
    } else {
      setName('');
      setPhone('');
      setEmail('');
      setTechnology(DEFAULT_TECHNOLOGIES[0]);
      setBatch('BS-2026-B15');
      setCourseCompletionDate(new Date().toISOString().slice(0, 10));
      setAssignedExecutive(
        role === 'Placement Executive' && activeExecutiveName
          ? activeExecutiveName
          : DEFAULT_EXECUTIVES[0]
      );
      setJobSearchStatus('Active');
      setStage('Course Completed');
      setNotes('');
      setEducation('');
      setSkillsText('');
      setProjects('');
      setCertificationsText('');
      setGithubUrl('');
      setAchievements('');
      setCodingAssessmentScore(75);
      setPortfolioPublic(false);
      setLoginId(nextStudentId);
      setNewPassword('');
    }
    setError('');
    setSaving(false);
  }, [isOpen, mode, initialStudent, nextStudentId, role, activeExecutiveName]);

  if (!isOpen) return null;

  const currentId = mode === 'edit' && initialStudent ? initialStudent.id : nextStudentId;

  const techOptions = Array.from(
    new Set([technology, ...DEFAULT_TECHNOLOGIES].filter(Boolean))
  );
  const execOptions = Array.from(
    new Set([assignedExecutive, ...DEFAULT_EXECUTIVES].filter(Boolean))
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedBatch = batch.trim();

    if (!trimmedName || trimmedName.length < 2) {
      setError('Please enter a valid full name (at least 2 characters).');
      return;
    }

    if (!trimmedPhone || trimmedPhone.length < 6) {
      setError('Please enter a valid phone number (at least 6 digits).');
      return;
    }

    if (!trimmedBatch || trimmedBatch.length < 2 || !courseCompletionDate) {
      setError('Please complete batch and course completion date.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    // Duplicate student detection (email or phone)
    const normalizedDigits = trimmedPhone.replace(/\D/g, '');
    const duplicate = existingStudents.find((s) => {
      if (mode === 'edit' && s.id === currentId) return false;
      const sameEmail = s.email.trim().toLowerCase() === trimmedEmail;
      const otherDigits = s.phone.replace(/\D/g, '');
      const samePhone =
        normalizedDigits.length >= 8 &&
        otherDigits.length >= 8 &&
        normalizedDigits.slice(-10) === otherDigits.slice(-10);
      return sameEmail || samePhone;
    });

    if (duplicate) {
      setError(
        `Duplicate student detected: ${duplicate.name} (${duplicate.id}) already uses this email or phone number.`
      );
      return;
    }

    const trimmedPass = newPassword.trim();
    if (trimmedPass && trimmedPass.length < 4) {
      setError('Student password must be at least 4 characters long.');
      return;
    }

    const isStaffMember = role === 'Admin' || role === 'Placement Executive';

    const resolvedLoginId = isStaffMember
      ? loginId.trim() || currentId
      : initialStudent?.loginId || currentId;

    const resolvedExecutive =
      role === 'Placement Executive' && activeExecutiveName
        ? activeExecutiveName
        : assignedExecutive;

    setSaving(true);
    try {
      let hasCreds = Boolean(initialStudent?.hasCredentials);
      if (isStaffMember && trimmedPass) {
        await setStudentCredentialsApi({
          studentId: currentId,
          loginId: resolvedLoginId,
          password: trimmedPass,
        });
        hasCreds = true;
      }

      const parsedSkills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 30);
      const parsedCerts = certificationsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 20);

      const defaultSlug = `${trimmedName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')}-${currentId.toLowerCase()}`.slice(0, 64);

      await onSubmit({
        id: currentId,
        name: trimmedName,
        phone: trimmedPhone,
        email: trimmedEmail,
        ownerEmail: trimmedEmail,
        technology,
        batch: trimmedBatch,
        courseCompletionDate,
        assignedExecutive: resolvedExecutive,
        jobSearchStatus,
        stage,
        notes: notes.trim(),
        technicalScore: initialStudent?.technicalScore ?? 75,
        communicationScore: initialStudent?.communicationScore ?? 75,
        resumeStatus: initialStudent?.resumeStatus ?? 'Pending',
        resumeScore: initialStudent?.resumeScore ?? 60,
        resumeUrl: initialStudent?.resumeUrl ?? '',
        resumeNotes: initialStudent?.resumeNotes ?? '',
        linkedinStatus: initialStudent?.linkedinStatus ?? 'Pending',
        linkedinScore: initialStudent?.linkedinScore ?? 55,
        linkedinUrl: initialStudent?.linkedinUrl ?? '',
        linkedinNotes: initialStudent?.linkedinNotes ?? '',
        naukriStatus: initialStudent?.naukriStatus ?? 'Pending',
        naukriCompleteness: initialStudent?.naukriCompleteness ?? 50,
        naukriUrl: initialStudent?.naukriUrl ?? '',
        naukriNotes: initialStudent?.naukriNotes ?? '',
        loginId: resolvedLoginId,
        hasCredentials: hasCreds,
        education: education.trim(),
        skills: parsedSkills,
        projects: projects.trim(),
        certifications: parsedCerts,
        githubUrl: githubUrl.trim(),
        achievements: achievements.trim(),
        codingAssessmentScore: Math.min(100, Math.max(0, Number(codingAssessmentScore) || 0)),
        mockInterviewScore: initialStudent?.mockInterviewScore,
        atsScore: initialStudent?.atsScore,
        portfolioPublic,
        portfolioSlug: initialStudent?.portfolioSlug || defaultSlug,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save student.');
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-form-title"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2
              id="student-form-title"
              className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              {mode === 'edit' ? 'Edit Student Profile' : 'Add Student to Placement Pool'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Student ID <span className="font-mono tabular-nums">{currentId}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="px-4 py-3 text-sm rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="student-id"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Student ID (Auto)
              </label>
              <input
                id="student-id"
                type="text"
                value={currentId}
                readOnly
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-400 cursor-not-allowed"
              />
            </div>

            <div>
              <label
                htmlFor="student-name"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Full Name *
              </label>
              <input
                id="student-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="student-phone"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Phone *
              </label>
              <input
                id="student-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3 py-2 text-sm tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="student-email"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Email *
              </label>
              <input
                id="student-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@example.com"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="student-technology"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Technology *
              </label>
              <select
                id="student-technology"
                value={technology}
                onChange={(e) => setTechnology(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {techOptions.map((tech) => (
                  <option key={tech} value={tech}>
                    {tech}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="student-batch"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Batch *
              </label>
              <input
                id="student-batch"
                type="text"
                required
                value={batch}
                onChange={(e) => setBatch(e.target.value)}
                placeholder="BS-2026-B15"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="student-completion-date"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Course Completion Date *
              </label>
              <input
                id="student-completion-date"
                type="date"
                required
                value={courseCompletionDate}
                onChange={(e) => setCourseCompletionDate(e.target.value)}
                className="w-full px-3 py-2 text-sm tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="student-executive"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Assigned Executive *
              </label>
              <select
                id="student-executive"
                value={
                  role === 'Placement Executive' && activeExecutiveName
                    ? activeExecutiveName
                    : assignedExecutive
                }
                disabled={role === 'Placement Executive' && Boolean(activeExecutiveName)}
                onChange={(e) => setAssignedExecutive(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 disabled:opacity-70 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {execOptions.map((exec) => (
                  <option key={exec} value={exec}>
                    {exec}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Job Search Status
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                {(['Active', 'Inactive'] as const).map((statusOption) => (
                  <button
                    key={statusOption}
                    type="button"
                    onClick={() => setJobSearchStatus(statusOption)}
                    className={`py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                      jobSearchStatus === statusOption
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {statusOption}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="student-stage"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Workflow Stage
              </label>
              <select
                id="student-stage"
                value={stage}
                onChange={(e) => setStage(e.target.value as PlacementStage)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {PLACEMENT_STAGES.map((st, idx) => (
                  <option key={st} value={st}>
                    {idx + 1}. {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="student-education"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Education &amp; Degree
              </label>
              <input
                id="student-education"
                type="text"
                value={education}
                onChange={(e) => setEducation(e.target.value)}
                placeholder="e.g. B.E. Computer Engineering (8.2 CGPA)"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div>
              <label
                htmlFor="student-coding-score"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Coding Assessment Score (0-100)
              </label>
              <input
                id="student-coding-score"
                type="number"
                min={0}
                max={100}
                value={codingAssessmentScore}
                onChange={(e) => setCodingAssessmentScore(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="student-skills"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Technical Skills (comma-separated)
              </label>
              <input
                id="student-skills"
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="Java, Spring Boot, SQL, React, Docker"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div>
              <label
                htmlFor="student-github"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                GitHub URL
              </label>
              <input
                id="student-github"
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/username"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="student-certs"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Certifications (comma-separated)
              </label>
              <input
                id="student-certs"
                type="text"
                value={certificationsText}
                onChange={(e) => setCertificationsText(e.target.value)}
                placeholder="AWS Cloud Practitioner, ISTQB"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label
                htmlFor="student-achievements"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Achievements
              </label>
              <input
                id="student-achievements"
                type="text"
                value={achievements}
                onChange={(e) => setAchievements(e.target.value)}
                placeholder="Capstone topper, Hackathon winner..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="student-projects"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Key Projects
            </label>
            <textarea
              id="student-projects"
              rows={2}
              value={projects}
              onChange={(e) => setProjects(e.target.value)}
              placeholder="Project title, tech stack, and measurable impact..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div>
            <label
              htmlFor="student-notes"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Placement Notes
            </label>
            <textarea
              id="student-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Mock interview feedback, skills focus, or availability remarks..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {(role === 'Admin' || role === 'Placement Executive') && (
            <div className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/20 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                  <KeyRound className="w-4 h-4" />
                  <span>Hashed Student Credentials (Admin &amp; Executive)</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!loginId.trim()) setLoginId(currentId);
                    const suffix = Math.floor(100 + Math.random() * 900);
                    setNewPassword(`${currentId.toLowerCase()}#${suffix}`);
                  }}
                  className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Generate Password
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="student-login-id"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Student Login ID
                  </label>
                  <input
                    id="student-login-id"
                    type="text"
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    placeholder={currentId}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label
                    htmlFor="student-login-password"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    {initialStudent?.hasCredentials ? 'Reset Password (optional)' : 'Set Password'}
                  </label>
                  <input
                    id="student-login-password"
                    type="text"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={
                      initialStudent?.hasCredentials
                        ? 'Leave blank to keep existing password'
                        : 'Min 4 characters (hashed on server)'
                    }
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Passwords are salted and hashed with scrypt on the backend—never stored in plaintext in the database.
              </p>
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              {saving ? 'Saving...' : mode === 'edit' ? 'Save Changes' : 'Add Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
