import React, { useState } from 'react';
import { ShieldCheck, Briefcase, GraduationCap, Sun, Moon, ArrowRight } from 'lucide-react';
import { AuthSession, Student, UserRole } from '../types/placement';

interface DemoLoginViewProps {
  students: Student[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onLogin: (session: AuthSession) => void;
}

export const DemoLoginView: React.FC<DemoLoginViewProps> = ({
  students,
  theme,
  onToggleTheme,
  onLogin,
}) => {
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    students[0]?.id ?? 'BS1001'
  );

  const handleRoleSelect = (role: UserRole) => {
    if (role === 'Admin') {
      onLogin({
        role: 'Admin',
        displayName: 'Rajesh Kulkarni',
      });
      return;
    }
    if (role === 'Placement Executive') {
      onLogin({
        role: 'Placement Executive',
        displayName: 'Priya Nair',
      });
      return;
    }
    const targetStudent =
      students.find((s) => s.id === selectedStudentId) ?? students[0];
    onLogin({
      role: 'Student',
      displayName: targetStudent ? targetStudent.name : 'Student Demo',
      studentId: targetStudent?.id ?? 'BS1001',
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex flex-col">
      <header className="w-full border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 shrink-0">
            <img
              src="/assets/aistudio/image_1ba7a908.png"
              alt="Bug Spotter logo"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 bg-slate-950 shrink-0"
            />
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
              Bug Spotter
            </span>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-4xl">
          <div className="mb-10 max-w-2xl">
            <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400 mb-2">
              Software Training Institute · Placement Portal
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 [text-wrap:balance]">
              Bug Spotter Placement Management System
            </h1>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Select a demo role below to enter Module 1 (Student Placement Pool). No password is required.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
            {/* Admin Role */}
            <div className="flex flex-col justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <div>
                <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Admin
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Rajesh Kulkarni · Institute Director
                </p>
                <p className="mt-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Full system permissions: add, edit, advance workflow stages, and delete student records.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleRoleSelect('Admin')}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
              >
                <span>Enter as Admin</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Placement Executive Role */}
            <div className="flex flex-col justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <div>
                <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center mb-4">
                  <Briefcase className="w-5 h-5" />
                </div>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Placement Executive
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Priya Nair · Placement Officer
                </p>
                <p className="mt-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Add and edit candidate profiles, manage job search status, and advance or rewind placement stages.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleRoleSelect('Placement Executive')}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <span>Enter as Executive</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Student Role */}
            <div className="flex flex-col justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <div>
                <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center mb-4">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Student
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Read-only candidate portal
                </p>
                <p className="mt-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  View only your own placement profile and 11-stage progress tracker.
                </p>

                {students.length > 0 && (
                  <div className="mt-4">
                    <label
                      htmlFor="demo-student-select"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                    >
                      Demo Student Profile
                    </label>
                    <select
                      id="demo-student-select"
                      value={selectedStudentId}
                      onChange={(e) => setSelectedStudentId(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {students.map((student) => (
                        <option key={student.id} value={student.id}>
                          {student.id} · {student.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleRoleSelect('Student')}
                disabled={students.length === 0}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-900 dark:text-slate-100 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <span>Enter as Student</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
