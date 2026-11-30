import React from 'react';
import { Check } from 'lucide-react';
import { PLACEMENT_STAGES, Student, getStageIndex } from '../types/placement';

interface StudentSelfViewProps {
  student: Student | undefined;
}

export const StudentSelfView: React.FC<StudentSelfViewProps> = ({ student }) => {
  if (!student) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          Student Profile Not Found
        </h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Your student record is currently unavailable. Switch roles or ask an administrator to add your profile.
        </p>
      </div>
    );
  }

  const currentStageIndex = getStageIndex(student.stage);
  const progressPercent = Math.round(
    ((currentStageIndex + 1) / PLACEMENT_STAGES.length) * 100
  );

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums font-medium text-indigo-600 dark:text-indigo-400">
                {student.id}
              </span>
              <span aria-hidden="true">·</span>
              <span>{student.technology}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{student.batch}</span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
              {student.name}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Read-only student placement profile
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs text-slate-500 dark:text-slate-400">Job Search Status</p>
            <p
              className={`mt-0.5 text-sm font-semibold ${
                student.jobSearchStatus === 'Active'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {student.jobSearchStatus}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 py-6 border-b border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Phone</p>
            <p className="mt-1 text-sm font-medium tabular-nums text-slate-900 dark:text-slate-100">
              {student.phone}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Email</p>
            <p className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100 break-all">
              {student.email}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Course Completion Date
            </p>
            <p className="mt-1 text-sm font-medium font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {student.courseCompletionDate}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Assigned Executive
            </p>
            <p className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
              {student.assignedExecutive}
            </p>
          </div>
        </div>

        <div className="pt-6">
          <div className="flex items-center justify-between gap-4 mb-3">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Placement Workflow Progress
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Current stage: {student.stage} ({currentStageIndex + 1} of{' '}
                {PLACEMENT_STAGES.length})
              </p>
            </div>
            <span className="font-mono text-sm font-medium tabular-nums text-indigo-600 dark:text-indigo-400">
              {progressPercent}%
            </span>
          </div>

          <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-6">
            <div
              className="h-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-200"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {PLACEMENT_STAGES.map((stageName, index) => {
              const isCompleted = index < currentStageIndex;
              const isCurrent = index === currentStageIndex;
              return (
                <li
                  key={stageName}
                  className={`flex items-center gap-3 px-3.5 py-3 rounded-lg border text-sm ${
                    isCurrent
                      ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 text-slate-900 dark:text-slate-100 font-medium'
                      : isCompleted
                      ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 text-slate-800 dark:text-slate-200'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/50 text-slate-400 dark:text-slate-500'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-mono tabular-nums shrink-0 ${
                      isCurrent
                        ? 'bg-indigo-600 text-white'
                        : isCompleted
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      String(index + 1).padStart(2, '0')
                    )}
                  </span>
                  <span className="truncate">{stageName}</span>
                </li>
              );
            })}
          </ol>

          <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Placement Executive Notes
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {student.notes || 'No remarks recorded yet.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
