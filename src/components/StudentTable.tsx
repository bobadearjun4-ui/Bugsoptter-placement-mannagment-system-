import React from 'react';
import { Search, Eye, Pencil, Trash2, RotateCcw, Plus } from 'lucide-react';
import {
  PLACEMENT_STAGES,
  PlacementStage,
  Student,
  UserRole,
  getStageIndex,
} from '../types/placement';

interface StudentTableProps {
  students: Student[];
  totalCount: number;
  role: UserRole;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  technologyFilter: string;
  onTechnologyFilterChange: (val: string) => void;
  stageFilter: string;
  onStageFilterChange: (val: string) => void;
  availableTechnologies: string[];
  onClearFilters: () => void;
  onViewStudent: (student: Student) => void;
  onEditStudent: (student: Student) => void;
  onDeleteStudent: (student: Student) => void;
  onOpenAddModal: () => void;
}

export const StudentTable: React.FC<StudentTableProps> = ({
  students,
  totalCount,
  role,
  searchQuery,
  onSearchChange,
  technologyFilter,
  onTechnologyFilterChange,
  stageFilter,
  onStageFilterChange,
  availableTechnologies,
  onClearFilters,
  onViewStudent,
  onEditStudent,
  onDeleteStudent,
  onOpenAddModal,
}) => {
  const canEdit = role === 'Admin' || role === 'Placement Executive';
  const canDelete = role === 'Admin';
  const hasActiveFilters =
    searchQuery.trim() !== '' || technologyFilter !== 'ALL' || stageFilter !== 'ALL';

  return (
    <section
      aria-label="Student Placement Pool Directory"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
    >
      {/* Search & Filter Toolbar */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by name, ID, phone, or email..."
              aria-label="Search students by name, ID, phone, or email"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={technologyFilter}
            onChange={(e) => onTechnologyFilterChange(e.target.value)}
            aria-label="Filter by technology"
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="ALL">All Technologies</option>
            {availableTechnologies.map((tech) => (
              <option key={tech} value={tech}>
                {tech}
              </option>
            ))}
          </select>

          <select
            value={stageFilter}
            onChange={(e) => onStageFilterChange(e.target.value)}
            aria-label="Filter by workflow stage"
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="ALL">All Stages</option>
            {PLACEMENT_STAGES.map((stageName, idx) => (
              <option key={stageName} value={stageName}>
                {idx + 1}. {stageName}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
          Showing {students.length} of {totalCount} students
        </div>
      </div>

      {/* Table Content */}
      {students.length === 0 ? (
        <div className="px-6 py-14 text-center">
          <p className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            {totalCount === 0
              ? 'No students in the placement pool yet'
              : 'No matching students found'}
          </p>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {totalCount === 0
              ? 'Add your first student to start tracking the 11-stage placement workflow.'
              : 'Try adjusting your search terms or clearing the active technology and stage filters.'}
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onClearFilters}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Clear Filters
              </button>
            )}
            {totalCount === 0 && canEdit && (
              <button
                type="button"
                onClick={onOpenAddModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Add First Student</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 pl-5 pr-3 whitespace-nowrap">Student ID</th>
                <th className="py-3 px-3 whitespace-nowrap">Candidate</th>
                <th className="py-3 px-3 whitespace-nowrap">Technology & Batch</th>
                <th className="py-3 px-3 whitespace-nowrap">Workflow Stage</th>
                <th className="py-3 px-3 whitespace-nowrap">Executive</th>
                <th className="py-3 px-3 whitespace-nowrap">Job Status</th>
                <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {students.map((student) => {
                const stageIdx = getStageIndex(student.stage as PlacementStage);
                const progressPct = Math.round(
                  ((stageIdx + 1) / PLACEMENT_STAGES.length) * 100
                );
                return (
                  <tr
                    key={student.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                      <div className="font-mono text-xs font-medium tabular-nums text-indigo-600 dark:text-indigo-400">
                        {student.id}
                      </div>
                      {(role === 'Admin' || role === 'Placement Executive') && (
                        <div className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {student.loginPassword
                            ? `${student.loginId || student.id} / ${student.loginPassword}`
                            : 'No password set'}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-3 min-w-[200px]">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {student.name}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                        <span className="tabular-nums">{student.phone}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate max-w-[180px]">{student.email}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-3 min-w-[170px]">
                      <div className="text-slate-800 dark:text-slate-200">
                        {student.technology}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {student.batch} · {student.courseCompletionDate}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 min-w-[190px]">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                          {student.stage}
                        </span>
                        <span className="font-mono tabular-nums text-slate-400 dark:text-slate-500 shrink-0">
                          {stageIdx + 1}/11
                        </span>
                      </div>
                      <div className="mt-1.5 w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 dark:bg-indigo-500"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </td>

                    <td className="py-3.5 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {student.assignedExecutive}
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span
                        className={`text-xs font-medium ${
                          student.jobSearchStatus === 'Active'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {student.jobSearchStatus}
                      </span>
                    </td>

                    <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onViewStudent(student)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                          aria-label={`View ${student.name} progress`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View</span>
                        </button>

                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => onEditStudent(student)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                            aria-label={`Edit ${student.name}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                        )}

                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => onDeleteStudent(student)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors whitespace-nowrap"
                            aria-label={`Delete ${student.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
