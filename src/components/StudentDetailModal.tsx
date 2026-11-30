import React from 'react';
import { X, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  PLACEMENT_STAGES,
  Student,
  getStageIndex,
} from '../types/placement';

interface StudentDetailModalProps {
  student: Student | null;
  canManageStages: boolean;
  onClose: () => void;
  onPreviousStage: (studentId: string) => void;
  onNextStage: (studentId: string) => void;
}

export const StudentDetailModal: React.FC<StudentDetailModalProps> = ({
  student,
  canManageStages,
  onClose,
  onPreviousStage,
  onNextStage,
}) => {
  if (!student) return null;

  const currentStageIndex = getStageIndex(student.stage);
  const isFirstStage = currentStageIndex === 0;
  const isLastStage = currentStageIndex === PLACEMENT_STAGES.length - 1;
  const progressPercent = Math.round(
    ((currentStageIndex + 1) / PLACEMENT_STAGES.length) * 100
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-detail-title"
    >
      <div className="w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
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
            <h2
              id="student-detail-title"
              className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-slate-100"
            >
              {student.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close profile popup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-6">
          {/* Student Metadata Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 pb-6 border-b border-slate-200 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Phone</p>
              <p className="mt-0.5 text-sm font-medium tabular-nums text-slate-900 dark:text-slate-100">
                {student.phone}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Email</p>
              <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100 break-all">
                {student.email}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Course Completion Date
              </p>
              <p className="mt-0.5 text-sm font-medium font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {student.courseCompletionDate}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Assigned Executive
              </p>
              <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                {student.assignedExecutive}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Job Search Status
              </p>
              <p
                className={`mt-0.5 text-sm font-medium ${
                  student.jobSearchStatus === 'Active'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                {student.jobSearchStatus}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Current Stage
              </p>
              <p className="mt-0.5 text-sm font-medium text-indigo-600 dark:text-indigo-400">
                {currentStageIndex + 1} / {PLACEMENT_STAGES.length} · {student.stage}
              </p>
            </div>
          </div>

          {/* 11-Stage Progress Tracker */}
          <div>
            <div className="flex items-center justify-between gap-4 mb-3">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                11-Stage Placement Workflow Progress
              </h3>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {progressPercent}% complete
              </span>
            </div>

            <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-5">
              <div
                className="h-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-200"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PLACEMENT_STAGES.map((stageName, index) => {
                const isCompleted = index < currentStageIndex;
                const isCurrent = index === currentStageIndex;
                return (
                  <li
                    key={stageName}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg border text-sm ${
                      isCurrent
                        ? 'border-indigo-500 dark:border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 text-slate-900 dark:text-slate-100 font-medium'
                        : isCompleted
                        ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 text-slate-800 dark:text-slate-200'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-slate-400 dark:text-slate-500'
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
                    {isCurrent && (
                      <span className="ml-auto text-xs text-indigo-600 dark:text-indigo-400 shrink-0">
                        Current
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Notes */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Executive Notes
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {student.notes || 'No notes recorded yet.'}
            </p>
          </div>
        </div>

        {/* Footer with Previous / Next stage actions */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex flex-wrap items-center justify-between gap-3">
          {canManageStages ? (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onPreviousStage(student.id)}
                disabled={isFirstStage}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous stage</span>
              </button>
              <button
                type="button"
                onClick={() => onNextStage(student.id)}
                disabled={isLastStage}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors whitespace-nowrap"
              >
                <span>Next stage</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Read-only view
            </p>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap ml-auto"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
