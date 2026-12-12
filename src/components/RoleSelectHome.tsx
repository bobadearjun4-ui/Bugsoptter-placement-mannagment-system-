import React, { useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { Student } from '../types/placement';

interface RoleSelectHomeProps {
  students: Student[];
  onEnterRole: (role: 'Admin' | 'Placement Executive') => void;
  onStudentLogin: (student: Student) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export const RoleSelectHome: React.FC<RoleSelectHomeProps> = ({
  students,
  onEnterRole,
  onStudentLogin,
  theme,
  onToggleTheme,
}) => {
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');

  const demoStudent = students.find(
    (s) =>
      (s.loginId?.toUpperCase() === 'BS1001' || s.id === 'BS1001') &&
      s.loginPassword === 'bs1001'
  );

  const handleStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedId = loginId.trim().toLowerCase();
    const enteredPassword = password.trim();

    if (students.length === 0) {
      setLoginError(
        'No student accounts exist yet. Enter as Admin first to add students or load sample data.'
      );
      return;
    }

    if (!normalizedId || !enteredPassword) {
      setLoginError('Please enter both your Student Login ID and Password.');
      return;
    }

    const matched = students.find(
      (s) =>
        s.loginId?.trim().toLowerCase() === normalizedId ||
        s.id.trim().toLowerCase() === normalizedId
    );

    if (!matched) {
      setLoginError('Student Login ID not found. Please check with your Admin or Placement Executive.');
      return;
    }

    const storedPassword = (matched.loginPassword ?? '').trim();
    if (!storedPassword) {
      setLoginError(
        'No password has been set for this student yet. Ask your Admin or Placement Executive to create your login password.'
      );
      return;
    }

    if (storedPassword !== enteredPassword) {
      setLoginError('Incorrect password. Please verify your credentials with your Admin or Placement Executive.');
      return;
    }

    setLoginError('');
    onStudentLogin(matched);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img
            src="/assets/aistudio/image_1ba7a908.png"
            alt="Bug Spotter logo"
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700 bg-slate-950 shrink-0"
          />
          <div>
            <span className="font-display text-base font-bold tracking-tight block">
              Bug Spotter
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 block">
              Placement Management System
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-5xl space-y-8">
          <div className="text-center max-w-2xl mx-auto">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Select Your Role to Continue
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400">
              Choose Admin or Placement Executive for team workspace access, or sign in as a Student using your assigned credentials.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Admin Card */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-6">
              <div>
                <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  Admin
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Full institute control across all 12 modules: assign placement executives, create student login IDs and passwords, and manage or delete records.
                </p>
              </div>

              <button
                type="button"
                onClick={() => onEnterRole('Admin')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
              >
                <span>Enter as Admin</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Placement Executive Card */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-6">
              <div>
                <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-4">
                  <Briefcase className="w-5 h-5" />
                </div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  Placement Executive
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Add and assign students, create student login IDs and passwords, conduct Resume/LinkedIn/Naukri audits, and schedule interviews.
                </p>
              </div>

              <button
                type="button"
                onClick={() => onEnterRole('Placement Executive')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 transition-colors"
              >
                <span>Enter as Executive</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Student Login Card */}
            <form
              onSubmit={handleStudentSubmit}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center mb-4">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  Student
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Log in with the Student ID and Password provided by your Admin or Placement Executive to view your personal placement profile.
                </p>

                <div className="mt-4 space-y-3">
                  <div>
                    <label
                      htmlFor="home-student-login-id"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Student Login ID
                    </label>
                    <input
                      id="home-student-login-id"
                      type="text"
                      autoComplete="username"
                      value={loginId}
                      onChange={(e) => {
                        setLoginId(e.target.value);
                        if (loginError) setLoginError('');
                      }}
                      placeholder="e.g. BS1001"
                      className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="home-student-password"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="home-student-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (loginError) setLoginError('');
                        }}
                        placeholder="Enter assigned password"
                        className="w-full pl-3 pr-9 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {loginError && (
                    <div
                      role="alert"
                      className="px-3 py-2 text-xs rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300"
                    >
                      {loginError}
                    </div>
                  )}

                  {demoStudent && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <KeyRound className="w-3 h-3 shrink-0" />
                      <span>
                        Demo login: <span className="font-mono">BS1001</span> /{' '}
                        <span className="font-mono">bs1001</span>
                      </span>
                    </p>
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100 transition-colors"
              >
                <span>Login to My Profile</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};
