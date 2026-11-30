/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { Menu, Plus, RotateCcw } from 'lucide-react';
import {
  AuthSession,
  MODULES,
  PLACEMENT_STAGES,
  Student,
  generateNextStudentId,
  getStageIndex,
} from './types/placement';
import {
  SAMPLE_STUDENTS,
  loadSessionFromStorage,
  loadStudentsFromStorage,
  loadThemeFromStorage,
  saveSessionToStorage,
  saveStudentsToStorage,
  saveThemeToStorage,
} from './data/sampleStudents';
import { DemoLoginView } from './components/DemoLoginView';
import { Sidebar } from './components/Sidebar';
import { StatCards } from './components/StatCards';
import { StudentTable } from './components/StudentTable';
import { StudentFormModal } from './components/StudentFormModal';
import { StudentDetailModal } from './components/StudentDetailModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { StudentSelfView } from './components/StudentSelfView';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadThemeFromStorage());
  const [students, setStudents] = useState<Student[]>(() => loadStudentsFromStorage());
  const [session, setSession] = useState<AuthSession | null>(() =>
    loadSessionFromStorage()
  );

  const [activeModuleId, setActiveModuleId] = useState<number>(1);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Filters & search state for Module 1
  const [searchQuery, setSearchQuery] = useState('');
  const [technologyFilter, setTechnologyFilter] = useState('ALL');
  const [stageFilter, setStageFilter] = useState('ALL');

  // Modals state
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add');
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [viewingStudentId, setViewingStudentId] = useState<string | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemeToStorage(theme);
  }, [theme]);

  // Persist students to localStorage (try/catch handled inside helper)
  useEffect(() => {
    saveStudentsToStorage(students);
  }, [students]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleLogin = (newSession: AuthSession) => {
    setSession(newSession);
    saveSessionToStorage(newSession);
    setActiveModuleId(1);
  };

  const handleSwitchRole = () => {
    setSession(null);
    saveSessionToStorage(null);
    setViewingStudentId(null);
    setFormOpen(false);
    setDeletingStudent(null);
  };

  const availableTechnologies = useMemo(() => {
    return Array.from(new Set(students.map((s) => s.technology))).sort();
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((student) => {
      if (technologyFilter !== 'ALL' && student.technology !== technologyFilter) {
        return false;
      }
      if (stageFilter !== 'ALL' && student.stage !== stageFilter) {
        return false;
      }
      if (!q) return true;
      return (
        student.name.toLowerCase().includes(q) ||
        student.id.toLowerCase().includes(q) ||
        student.phone.toLowerCase().includes(q) ||
        student.email.toLowerCase().includes(q)
      );
    });
  }, [students, searchQuery, technologyFilter, stageFilter]);

  const viewingStudent = useMemo(
    () => students.find((s) => s.id === viewingStudentId) ?? null,
    [students, viewingStudentId]
  );

  const nextStudentId = useMemo(
    () => generateNextStudentId(students),
    [students]
  );

  const handleOpenAddModal = () => {
    setFormMode('add');
    setEditingStudent(null);
    setFormOpen(true);
  };

  const handleOpenEditModal = (student: Student) => {
    setFormMode('edit');
    setEditingStudent(student);
    setFormOpen(true);
  };

  const handleSaveStudent = (saved: Student) => {
    if (formMode === 'add') {
      setStudents((prev) => [saved, ...prev]);
    } else {
      setStudents((prev) =>
        prev.map((item) => (item.id === saved.id ? saved : item))
      );
    }
    setFormOpen(false);
    setEditingStudent(null);
  };

  const handleAdvanceStage = (studentId: string, delta: 1 | -1) => {
    setStudents((prev) =>
      prev.map((student) => {
        if (student.id !== studentId) return student;
        const currentIndex = getStageIndex(student.stage);
        const nextIndex = Math.min(
          PLACEMENT_STAGES.length - 1,
          Math.max(0, currentIndex + delta)
        );
        return {
          ...student,
          stage: PLACEMENT_STAGES[nextIndex],
        };
      })
    );
  };

  const handleConfirmDelete = (studentId: string) => {
    setStudents((prev) => prev.filter((s) => s.id !== studentId));
    if (viewingStudentId === studentId) {
      setViewingStudentId(null);
    }
    setDeletingStudent(null);
  };

  const handleResetDemoData = () => {
    setStudents(SAMPLE_STUDENTS);
    setSearchQuery('');
    setTechnologyFilter('ALL');
    setStageFilter('ALL');
  };

  if (!session) {
    return (
      <DemoLoginView
        students={students}
        theme={theme}
        onToggleTheme={toggleTheme}
        onLogin={handleLogin}
      />
    );
  }

  const activeModule =
    MODULES.find((m) => m.id === activeModuleId) ?? MODULES[0];
  const isStudentRole = session.role === 'Student';
  const canAddOrEdit =
    session.role === 'Admin' || session.role === 'Placement Executive';
  const currentStudentProfile = isStudentRole
    ? students.find((s) => s.id === session.studentId) ?? students[0]
    : undefined;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        activeModuleId={activeModuleId}
        onSelectModule={setActiveModuleId}
        session={session}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSwitchRole={handleSwitchRole}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 dark:text-slate-500 hidden sm:inline whitespace-nowrap">
                Placement Portal
              </span>
              <span
                className="text-slate-300 dark:text-slate-700 hidden sm:inline"
                aria-hidden="true"
              >
                /
              </span>
              <h1 className="font-display font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activeModule.name}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {activeModule.id === 1 && session.role === 'Admin' && (
              <button
                type="button"
                onClick={handleResetDemoData}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Demo Data</span>
              </button>
            )}

            {activeModule.id === 1 && canAddOrEdit && (
              <button
                type="button"
                onClick={handleOpenAddModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <Plus className="w-4 h-4" />
                <span>Add Student</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-6">
          {activeModule.id === 1 ? (
            isStudentRole ? (
              <StudentSelfView student={currentStudentProfile} />
            ) : (
              <>
                <StatCards students={students} />

                <StudentTable
                  students={filteredStudents}
                  totalCount={students.length}
                  role={session.role}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  technologyFilter={technologyFilter}
                  onTechnologyFilterChange={setTechnologyFilter}
                  stageFilter={stageFilter}
                  onStageFilterChange={setStageFilter}
                  availableTechnologies={availableTechnologies}
                  onClearFilters={() => {
                    setSearchQuery('');
                    setTechnologyFilter('ALL');
                    setStageFilter('ALL');
                  }}
                  onViewStudent={(student) => setViewingStudentId(student.id)}
                  onEditStudent={handleOpenEditModal}
                  onDeleteStudent={(student) => setDeletingStudent(student)}
                  onOpenAddModal={handleOpenAddModal}
                />
              </>
            )
          ) : (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center max-w-xl mx-auto mt-10">
              <p className="font-mono text-xs tabular-nums text-indigo-600 dark:text-indigo-400">
                Module {String(activeModule.id).padStart(2, '0')}
              </p>
              <h2 className="mt-2 font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                {activeModule.name}
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                This module will be built next
              </p>
              <button
                type="button"
                onClick={() => setActiveModuleId(1)}
                className="mt-6 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap"
              >
                Back to Student Placement Pool
              </button>
            </div>
          )}
        </main>
      </div>

      {/* Add / Edit Student Modal */}
      {canAddOrEdit && (
        <StudentFormModal
          isOpen={formOpen}
          mode={formMode}
          initialStudent={editingStudent}
          nextStudentId={nextStudentId}
          onClose={() => {
            setFormOpen(false);
            setEditingStudent(null);
          }}
          onSubmit={handleSaveStudent}
        />
      )}

      {/* View 11-Stage Progress Modal */}
      <StudentDetailModal
        student={viewingStudent}
        canManageStages={canAddOrEdit}
        onClose={() => setViewingStudentId(null)}
        onPreviousStage={(id) => handleAdvanceStage(id, -1)}
        onNextStage={(id) => handleAdvanceStage(id, 1)}
      />

      {/* Delete Confirmation Modal (Admin Only) */}
      {session.role === 'Admin' && (
        <DeleteConfirmModal
          student={deletingStudent}
          onCancel={() => setDeletingStudent(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
