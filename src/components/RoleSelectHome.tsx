import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { Student } from '../types/placement';
import {
  fetchServerAuthStatus,
  staffLoginApi,
  studentLoginApi,
} from '../services/apiClient';

interface RoleSelectHomeProps {
  students: Student[];
  onEnterRole: (role: 'Admin' | 'Placement Executive', actorId?: string) => void;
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
  const [adminPasscodeRequired, setAdminPasscodeRequired] = useState(false);
  const [adminPasscode, setAdminPasscode] = useState('');
  const [adminError, setAdminError] = useState('');
  const [adminLoading, setAdminLoading] = useState(false);

  const [execLoading, setExecLoading] = useState(false);
  const [execError, setExecError] = useState('');

  // Student Login
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [studentLoading, setStudentLoading] = useState(false);

  useEffect(() => {
    fetchServerAuthStatus()
      .then((res) => setAdminPasscodeRequired(res.adminPasscodeRequired))
      .catch(() => setAdminPasscodeRequired(false));
  }, []);

  const demoStudent = students.find(
    (s) => s.loginId?.toUpperCase() === 'BS1001' || s.id === 'BS1001'
  );

  const handleAdminEnter = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAdminError('');
    setAdminLoading(true);
    try {
      const res = await staffLoginApi({
        role: 'Admin',
        passcode: adminPasscode.trim() || undefined,
      });
      onEnterRole('Admin', res.actorId);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to enter Admin console.');
    } finally {
      setAdminLoading(false);
    }
  };

  const handleGoogleAdmin = async () => {
    setAdminError('');
    setAdminLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const res = await staffLoginApi({
        role: 'Admin',
        passcode: adminPasscode.trim() || undefined,
        googleEmail: cred.user.email ?? undefined,
      });
      onEnterRole('Admin', res.actorId);
    } catch (err) {
      setAdminError(
        err instanceof Error
          ? err.message
          : 'Google sign-in failed. You can enter with Admin passcode instead.'
      );
    } finally {
      setAdminLoading(false);
    }
  };

  const handleExecEnter = async () => {
    setExecError('');
    setExecLoading(true);
    try {
      const res = await staffLoginApi({ role: 'Placement Executive' });
      onEnterRole('Placement Executive', res.actorId);
    } catch (err) {
      setExecError(err instanceof Error ? err.message : 'Unable to sign in as Executive.');
    } finally {
      setExecLoading(false);
    }
  };

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const enteredId = loginId.trim();
    const enteredPassword = password.trim();

    if (students.length === 0) {
      setLoginError(
        'No student accounts exist yet. Enter as Admin first to add students or load sample data.'
      );
      return;
    }

    if (!enteredId || !enteredPassword) {
      setLoginError('Please enter both your Student Login ID and Password.');
      return;
    }

    setStudentLoading(true);
    setLoginError('');
    try {
      const authRes = await studentLoginApi({
        loginId: enteredId,
        password: enteredPassword,
      });

      const matched = students.find(
        (s) =>
          s.id === authRes.studentId ||
          s.loginId?.trim().toLowerCase() === enteredId.toLowerCase()
      );

      if (!matched) {
        setLoginError('Student profile not found in the active placement pool.');
        return;
      }

      onStudentLogin(matched);
    } catch (err) {
      setLoginError(
        err instanceof Error
          ? err.message
          : 'Invalid Student Login ID or Password. Please verify with your Admin or Placement Executive.'
      );
    } finally {
      setStudentLoading(false);
    }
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
              AI-Powered Smart Placement &amp; Career Intelligence System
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
              Choose Admin or Placement Executive for institute operations, or sign in as a Student using your assigned Login ID and Password.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* 1. Admin Card */}
            <form
              onSubmit={handleAdminEnter}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  Admin
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Full access across all placement modules: manage students, configure readiness weights, inspect audit logs, assign executives, and manage records.
                </p>

                {adminPasscodeRequired && (
                  <div className="mt-4">
                    <label
                      htmlFor="admin-passcode-input"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Admin Passcode
                    </label>
                    <div className="relative">
                      <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="admin-passcode-input"
                        type="password"
                        value={adminPasscode}
                        onChange={(e) => {
                          setAdminPasscode(e.target.value);
                          setAdminError('');
                        }}
                        placeholder="Enter admin passcode"
                        className="w-full pl-8 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                  </div>
                )}

                {adminError && (
                  <div
                    role="alert"
                    className="mt-3 px-3 py-2 text-xs rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300"
                  >
                    {adminError}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <button
                  type="submit"
                  disabled={adminLoading}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white transition-colors"
                >
                  <span>{adminLoading ? 'Signing in...' : 'Enter as Admin'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleGoogleAdmin}
                  disabled={adminLoading}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <span>Sign in with Google (Admin)</span>
                </button>
              </div>
            </form>

            {/* 2. Placement Executive Card */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-5">
              <div>
                <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-4">
                  <Briefcase className="w-5 h-5" />
                </div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  Placement Executive
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Add and assign students, issue hashed student credentials, conduct Resume/LinkedIn/Naukri audits, run AI prep tools, and track interviews.
                </p>

                {execError && (
                  <div
                    role="alert"
                    className="mt-3 px-3 py-2 text-xs rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300"
                  >
                    {execError}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleExecEnter}
                disabled={execLoading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white disabled:opacity-60 text-white dark:text-slate-900 transition-colors"
              >
                <span>{execLoading ? 'Signing in...' : 'Enter as Executive'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* 3. Student Login Card */}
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
                  Sign in securely to view your profile, AI Resume Analyzer, AI Mock Interviews, Skill Gap roadmap, AI Career Mentor, and public portfolio.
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
                disabled={studentLoading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 text-slate-900 dark:text-slate-100 transition-colors"
              >
                <span>{studentLoading ? 'Verifying...' : 'Login to My Profile'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};
