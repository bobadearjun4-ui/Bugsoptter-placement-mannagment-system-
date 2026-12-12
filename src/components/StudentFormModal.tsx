import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import {
  DEFAULT_EXECUTIVES,
  DEFAULT_TECHNOLOGIES,
  JobSearchStatus,
  PLACEMENT_STAGES,
  PlacementStage,
  Student,
} from '../types/placement';

interface StudentFormModalProps {
  isOpen: boolean;
  mode: 'add' | 'edit';
  initialStudent: Student | null;
  nextStudentId: string;
  onClose: () => void;
  onSubmit: (student: Student) => Promise<void> | void;
}

export const StudentFormModal: React.FC<StudentFormModalProps> = ({
  isOpen,
  mode,
  initialStudent,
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
    } else {
      setName('');
      setPhone('');
      setEmail('');
      setTechnology(DEFAULT_TECHNOLOGIES[0]);
      setBatch('BS-2026-B15');
      setCourseCompletionDate(new Date().toISOString().slice(0, 10));
      setAssignedExecutive(DEFAULT_EXECUTIVES[0]);
      setJobSearchStatus('Active');
      setStage('Course Completed');
      setNotes('');
    }
    setError('');
    setSaving(false);
  }, [isOpen, mode, initialStudent]);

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

    if (!trimmedName || !trimmedPhone || !trimmedEmail || !trimmedBatch || !courseCompletionDate) {
      setError('Please complete all required fields before saving.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        id: currentId,
        name: trimmedName,
        phone: trimmedPhone,
        email: trimmedEmail,
        ownerEmail: trimmedEmail,
        technology,
        batch: trimmedBatch,
        courseCompletionDate,
        assignedExecutive,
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
                Email (Google Sign-In Match) *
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
                value={assignedExecutive}
                onChange={(e) => setAssignedExecutive(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
          </div>

          <div>
            <label
              htmlFor="student-notes"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Notes
            </label>
            <textarea
              id="student-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Mock interview feedback, skills focus, or availability remarks..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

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
