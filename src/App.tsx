/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Database, LogOut, Menu, Plus } from 'lucide-react';
import {
  AuditLogEntry,
  DEFAULT_READINESS_WEIGHTS,
  ImprovementItem,
  InterviewRecord,
  JobApplication,
  JobOpening,
  JobSearchActivity,
  MODULES,
  MarketUpdate,
  MockInterviewRecord,
  NotificationItem,
  PLACEMENT_STAGES,
  PlacementRecord,
  ReadinessWeights,
  ResumeAnalysisRecord,
  Student,
  UserRole,
  generateNextStudentId,
  getStageIndex,
} from './types/placement';
import {
  SEED_ACTIVITIES,
  SEED_APPLICATIONS,
  SEED_IMPROVEMENTS,
  SEED_INTERVIEWS,
  SEED_JOB_OPENINGS,
  SEED_MARKET_UPDATES,
  SEED_MOCK_INTERVIEWS,
  SEED_NOTIFICATIONS,
  SEED_PLACEMENTS,
  SEED_RESUME_ANALYSES,
  SEED_STUDENTS,
} from './data/seedData';
import {
  createStudentRecord,
  deleteStudentRecord,
  initPasswordlessSession,
  seedCollectionBatch,
  subscribeCollection,
  updateStudentRecord,
} from './services/firestoreService';
import { setAuthBearerToken, staffLoginApi } from './services/apiClient';
import { Sidebar } from './components/Sidebar';
import { RoleSelectHome } from './components/RoleSelectHome';
import { StatCards } from './components/StatCards';
import { StudentTable } from './components/StudentTable';
import { StudentFormModal } from './components/StudentFormModal';
import { StudentDetailModal } from './components/StudentDetailModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { StudentSelfView } from './components/StudentSelfView';
import { NotificationCenter } from './components/NotificationCenter';

const PublicPortfolioView = lazy(() =>
  import('./components/PublicPortfolioView').then((m) => ({
    default: m.PublicPortfolioView,
  }))
);
const ProfileReviewModule = lazy(() =>
  import('./components/modules/ProfileReviewModule').then((m) => ({
    default: m.ProfileReviewModule,
  }))
);
const ImprovementTrackerModule = lazy(() =>
  import('./components/modules/ImprovementTrackerModule').then((m) => ({
    default: m.ImprovementTrackerModule,
  }))
);
const CandidateRankingModule = lazy(() =>
  import('./components/modules/CandidateRankingModule').then((m) => ({
    default: m.CandidateRankingModule,
  }))
);
const JobSearchActivityModule = lazy(() =>
  import('./components/modules/JobSearchActivityModule').then((m) => ({
    default: m.JobSearchActivityModule,
  }))
);
const JobApplicationTrackerModule = lazy(() =>
  import('./components/modules/JobApplicationTrackerModule').then((m) => ({
    default: m.JobApplicationTrackerModule,
  }))
);
const InterviewTrackerModule = lazy(() =>
  import('./components/modules/InterviewTrackerModule').then((m) => ({
    default: m.InterviewTrackerModule,
  }))
);
const JobMarketUpdatesModule = lazy(() =>
  import('./components/modules/JobMarketUpdatesModule').then((m) => ({
    default: m.JobMarketUpdatesModule,
  }))
);
const PlacementTrackerModule = lazy(() =>
  import('./components/modules/PlacementTrackerModule').then((m) => ({
    default: m.PlacementTrackerModule,
  }))
);
const DashboardReportsModule = lazy(() =>
  import('./components/modules/DashboardReportsModule').then((m) => ({
    default: m.DashboardReportsModule,
  }))
);
const AiResumeAnalyzerModule = lazy(() =>
  import('./components/modules/AiResumeAnalyzerModule').then((m) => ({
    default: m.AiResumeAnalyzerModule,
  }))
);
const AiJobMatchingModule = lazy(() =>
  import('./components/modules/AiJobMatchingModule').then((m) => ({
    default: m.AiJobMatchingModule,
  }))
);
const AiMockInterviewModule = lazy(() =>
  import('./components/modules/AiMockInterviewModule').then((m) => ({
    default: m.AiMockInterviewModule,
  }))
);
const SkillGapAnalysisModule = lazy(() =>
  import('./components/modules/SkillGapAnalysisModule').then((m) => ({
    default: m.SkillGapAnalysisModule,
  }))
);
const AiCareerMentorModule = lazy(() =>
  import('./components/modules/AiCareerMentorModule').then((m) => ({
    default: m.AiCareerMentorModule,
  }))
);
const DigitalPortfolioModule = lazy(() =>
  import('./components/modules/DigitalPortfolioModule').then((m) => ({
    default: m.DigitalPortfolioModule,
  }))
);
const GovernanceSecurityModule = lazy(() =>
  import('./components/modules/GovernanceSecurityModule').then((m) => ({
    default: m.GovernanceSecurityModule,
  }))
);

const THEME_STORAGE_KEY = 'bug_spotter_theme_v1';
const SESSION_STORAGE_KEY = 'bug_spotter_session_v1';

interface SavedSession {
  role: UserRole;
  studentId: string;
}

function loadInitialTheme(): 'light' | 'dark' {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch {
    // Ignore localStorage restrictions
  }
  return 'light';
}

function loadInitialSession(): SavedSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedSession>;
    if (parsed.role === 'Admin' || parsed.role === 'Placement Executive') {
      return { role: parsed.role, studentId: '' };
    }
  } catch {
    // Ignore localStorage restrictions
  }
  return null;
}

function readPortfolioSlugFromUrl(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get('portfolio')?.trim();
    return slug ? slug : null;
  } catch {
    return null;
  }
}

export default function App() {
  const initialSession = useMemo(() => loadInitialSession(), []);

  const [theme, setTheme] = useState<'light' | 'dark'>(loadInitialTheme);
  const [publicPortfolioSlug, setPublicPortfolioSlug] = useState<string | null>(
    readPortfolioSlugFromUrl
  );

  const [role, setRole] = useState<UserRole>(initialSession?.role ?? 'Admin');
  const [hasEnteredRole, setHasEnteredRole] = useState<boolean>(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    initialSession?.studentId ?? ''
  );

  const [sessionReady, setSessionReady] = useState(false);
  const [sessionUid, setSessionUid] = useState('local-workspace');

  // Collections
  const [students, setStudents] = useState<Student[]>([]);
  const [improvements, setImprovements] = useState<ImprovementItem[]>([]);
  const [activities, setActivities] = useState<JobSearchActivity[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [interviews, setInterviews] = useState<InterviewRecord[]>([]);
  const [marketUpdates, setMarketUpdates] = useState<MarketUpdate[]>([]);
  const [placements, setPlacements] = useState<PlacementRecord[]>([]);
  const [jobOpenings, setJobOpenings] = useState<JobOpening[]>([]);
  const [resumeAnalyses, setResumeAnalyses] = useState<ResumeAnalysisRecord[]>([]);
  const [mockInterviews, setMockInterviews] = useState<MockInterviewRecord[]>([]);
  const [settingsDocs, setSettingsDocs] = useState<ReadinessWeights[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [seeding, setSeeding] = useState(false);

  // Navigation & UI state
  const [activeModuleId, setActiveModuleId] = useState<number>(1);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Module 1 filters & modals
  const [searchQuery, setSearchQuery] = useState('');
  const [technologyFilter, setTechnologyFilter] = useState('ALL');
  const [stageFilter, setStageFilter] = useState('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add');
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [viewingStudentId, setViewingStudentId] = useState<string | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);

  // Theme sync
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore localStorage restrictions
    }
  }, [theme]);

  // Persist lightweight staff role preference (never stores tokens or passwords)
  useEffect(() => {
    try {
      if (!hasEnteredRole || (role !== 'Admin' && role !== 'Placement Executive')) {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
      } else {
        window.localStorage.setItem(
          SESSION_STORAGE_KEY,
          JSON.stringify({ role, studentId: '' })
        );
      }
    } catch {
      // Ignore localStorage restrictions
    }
  }, [hasEnteredRole, role]);

  // Bootstrap Firestore session + restore server Bearer token if staff session had no passcode
  useEffect(() => {
    let active = true;
    initPasswordlessSession().then(async (res) => {
      if (!active) return;
      setSessionUid(res.uid);
      if (
        initialSession &&
        (initialSession.role === 'Admin' || initialSession.role === 'Placement Executive')
      ) {
        try {
          await staffLoginApi({ role: initialSession.role });
          if (active) {
            setRole(initialSession.role);
            setHasEnteredRole(true);
          }
        } catch {
          if (active) setHasEnteredRole(false);
        }
      }
      if (active) setSessionReady(true);
    });
    return () => {
      active = false;
    };
  }, [initialSession]);

  // Collection subscriptions
  useEffect(() => {
    if (!sessionReady) return;

    const unsubs = [
      subscribeCollection<Student>('students', (rows) =>
        setStudents([...rows].sort((a, b) => a.id.localeCompare(b.id)))
      ),
      subscribeCollection<ImprovementItem>('improvements', setImprovements),
      subscribeCollection<JobSearchActivity>('activities', setActivities),
      subscribeCollection<JobApplication>('applications', setApplications),
      subscribeCollection<InterviewRecord>('interviews', setInterviews),
      subscribeCollection<MarketUpdate>('marketUpdates', setMarketUpdates),
      subscribeCollection<PlacementRecord>('placements', setPlacements),
      subscribeCollection<JobOpening>('jobOpenings', setJobOpenings),
      subscribeCollection<ResumeAnalysisRecord>('resumeAnalyses', setResumeAnalyses),
      subscribeCollection<MockInterviewRecord>('mockInterviews', setMockInterviews),
      subscribeCollection<ReadinessWeights>('settings', setSettingsDocs),
      subscribeCollection<NotificationItem>('notifications', setNotifications),
      subscribeCollection<AuditLogEntry>('auditLogs', setAuditLogs),
    ];

    return () => {
      for (const unsub of unsubs) {
        unsub();
      }
    };
  }, [sessionReady]);

  const readinessWeights = useMemo(() => {
    return (
      settingsDocs.find((s) => s.id === 'readiness_weights') ??
      DEFAULT_READINESS_WEIGHTS
    );
  }, [settingsDocs]);

  const isStudentView = role === 'Student';
  const canAddOrEdit = role === 'Admin' || role === 'Placement Executive';

  const activeStudentProfile = useMemo(() => {
    if (!isStudentView || !selectedStudentId) return undefined;
    return students.find((s) => s.id === selectedStudentId);
  }, [isStudentView, students, selectedStudentId]);

  const scopedStudents = useMemo(() => {
    if (isStudentView) return activeStudentProfile ? [activeStudentProfile] : [];
    return students;
  }, [isStudentView, students, activeStudentProfile]);

  const scopedImprovements = useMemo(() => {
    if (!isStudentView) return improvements;
    if (!activeStudentProfile) return [];
    return improvements.filter((i) => i.studentId === activeStudentProfile.id);
  }, [isStudentView, improvements, activeStudentProfile]);

  const scopedActivities = useMemo(() => {
    if (!isStudentView) return activities;
    if (!activeStudentProfile) return [];
    return activities.filter((a) => a.studentId === activeStudentProfile.id);
  }, [isStudentView, activities, activeStudentProfile]);

  const scopedApplications = useMemo(() => {
    if (!isStudentView) return applications;
    if (!activeStudentProfile) return [];
    return applications.filter((a) => a.studentId === activeStudentProfile.id);
  }, [isStudentView, applications, activeStudentProfile]);

  const scopedInterviews = useMemo(() => {
    if (!isStudentView) return interviews;
    if (!activeStudentProfile) return [];
    return interviews.filter((i) => i.studentId === activeStudentProfile.id);
  }, [isStudentView, interviews, activeStudentProfile]);

  const scopedPlacements = useMemo(() => {
    if (!isStudentView) return placements;
    if (!activeStudentProfile) return [];
    return placements.filter((p) => p.studentId === activeStudentProfile.id);
  }, [isStudentView, placements, activeStudentProfile]);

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

  const nextStudentId = useMemo(() => generateNextStudentId(students), [students]);

  const handleLogout = () => {
    setAuthBearerToken(null);
    setFormOpen(false);
    setEditingStudent(null);
    setViewingStudentId(null);
    setDeletingStudent(null);
    setMobileMenuOpen(false);
    setActiveModuleId(1);
    setSelectedStudentId('');
    setHasEnteredRole(false);
  };

  const handleSaveStudent = async (saved: Student) => {
    if (formMode === 'add') {
      await createStudentRecord(saved, sessionUid);
    } else {
      await updateStudentRecord(saved);
    }
    setFormOpen(false);
    setEditingStudent(null);
  };

  const handleAdvanceStage = async (studentId: string, delta: 1 | -1) => {
    const target = students.find((s) => s.id === studentId);
    if (!target) return;
    const currentIndex = getStageIndex(target.stage);
    const nextIndex = Math.min(
      PLACEMENT_STAGES.length - 1,
      Math.max(0, currentIndex + delta)
    );
    await updateStudentRecord({
      ...target,
      stage: PLACEMENT_STAGES[nextIndex],
    });
  };

  const handleConfirmDelete = async (studentId: string) => {
    await deleteStudentRecord(studentId);
    if (viewingStudentId === studentId) {
      setViewingStudentId(null);
    }
    setDeletingStudent(null);
  };

  const handleSeedDemoData = async () => {
    setSeeding(true);
    try {
      await seedCollectionBatch(sessionUid, {
        students: SEED_STUDENTS,
        improvements: SEED_IMPROVEMENTS,
        activities: SEED_ACTIVITIES,
        applications: SEED_APPLICATIONS,
        interviews: SEED_INTERVIEWS,
        marketUpdates: SEED_MARKET_UPDATES,
        placements: SEED_PLACEMENTS,
        jobOpenings: SEED_JOB_OPENINGS,
        resumeAnalyses: SEED_RESUME_ANALYSES,
        mockInterviews: SEED_MOCK_INTERVIEWS,
        notifications: SEED_NOTIFICATIONS,
      });
    } finally {
      setSeeding(false);
    }
  };

  if (publicPortfolioSlug) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
            <div className="text-sm text-slate-500 dark:text-slate-400">
              Loading Public Portfolio...
            </div>
          </div>
        }
      >
        <PublicPortfolioView
          slug={publicPortfolioSlug}
          theme={theme}
          onToggleTheme={() => setTheme((p) => (p === 'dark' ? 'light' : 'dark'))}
          onReturnHome={() => {
            window.history.replaceState({}, '', '/');
            setPublicPortfolioSlug(null);
          }}
        />
      </Suspense>
    );
  }

  if (!sessionReady) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="text-sm text-slate-500 dark:text-slate-400">
          Loading Bug Spotter Placement Portal...
        </div>
      </div>
    );
  }

  if (!hasEnteredRole) {
    return (
      <RoleSelectHome
        students={students}
        onEnterRole={(chosenRole) => {
          setRole(chosenRole);
          setSelectedStudentId('');
          setActiveModuleId(1);
          setHasEnteredRole(true);
        }}
        onStudentLogin={(student) => {
          setRole('Student');
          setSelectedStudentId(student.id);
          setActiveModuleId(1);
          setHasEnteredRole(true);
        }}
        theme={theme}
        onToggleTheme={() => setTheme((p) => (p === 'dark' ? 'light' : 'dark'))}
      />
    );
  }

  const activeModule = MODULES.find((m) => m.id === activeModuleId) ?? MODULES[0];
  const actorName =
    role === 'Admin'
      ? 'Placement Admin'
      : role === 'Placement Executive'
      ? 'Placement Executive'
      : activeStudentProfile?.name ?? 'Student';

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        activeModuleId={activeModuleId}
        onSelectModule={setActiveModuleId}
        role={role}
        activeStudent={activeStudentProfile}
        onLogout={handleLogout}
        theme={theme}
        onToggleTheme={() => setTheme((p) => (p === 'dark' ? 'light' : 'dark'))}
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
                {role === 'Student' && activeStudentProfile
                  ? `${activeStudentProfile.name} (${activeStudentProfile.id})`
                  : role}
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
            {canAddOrEdit && students.length === 0 && (
              <button
                type="button"
                onClick={handleSeedDemoData}
                disabled={seeding}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Database className="w-3.5 h-3.5" />
                <span>{seeding ? 'Seeding...' : 'Seed Sample Data'}</span>
              </button>
            )}

            {activeModule.id === 1 && canAddOrEdit && (
              <button
                type="button"
                onClick={() => {
                  setFormMode('add');
                  setEditingStudent(null);
                  setFormOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <Plus className="w-4 h-4" />
                <span>Add Student</span>
              </button>
            )}

            <NotificationCenter
              role={role}
              currentUid={sessionUid}
              activeStudent={activeStudentProfile}
              notifications={notifications}
              interviews={interviews}
              jobOpenings={jobOpenings}
            />

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-6">
          {activeModule.id === 1 &&
            (isStudentView ? (
              <StudentSelfView student={activeStudentProfile} />
            ) : (
              <>
                <StatCards students={students} />

                {students.length === 0 && canAddOrEdit && (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                        Database Ready
                      </h2>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        No students recorded yet. Load the 8 sample students and demo records across all modules, or add your first student manually.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleSeedDemoData}
                      disabled={seeding}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white whitespace-nowrap shrink-0"
                    >
                      <Database className="w-4 h-4" />
                      <span>{seeding ? 'Loading...' : 'Load Sample Dataset'}</span>
                    </button>
                  </div>
                )}

                <StudentTable
                  students={filteredStudents}
                  totalCount={students.length}
                  role={role}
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
                  onEditStudent={(student) => {
                    setFormMode('edit');
                    setEditingStudent(student);
                    setFormOpen(true);
                  }}
                  onDeleteStudent={(student) => setDeletingStudent(student)}
                  onOpenAddModal={() => {
                    setFormMode('add');
                    setEditingStudent(null);
                    setFormOpen(true);
                  }}
                />
              </>
            ))}

          <Suspense
            fallback={
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                Loading {activeModule.name}...
              </div>
            }
          >
            {activeModule.id === 2 && (
              <ProfileReviewModule
                channel="resume"
                students={scopedStudents}
                role={role}
              />
            )}

            {activeModule.id === 3 && (
              <ProfileReviewModule
                channel="linkedin"
                students={scopedStudents}
                role={role}
              />
            )}

            {activeModule.id === 4 && (
              <ProfileReviewModule
                channel="naukri"
                students={scopedStudents}
                role={role}
              />
            )}

            {activeModule.id === 5 && (
              <ImprovementTrackerModule
                improvements={scopedImprovements}
                students={scopedStudents}
                role={role}
                currentUid={sessionUid}
                currentDisplayName={actorName}
              />
            )}

            {activeModule.id === 6 && (
              <CandidateRankingModule
                students={scopedStudents}
                activities={scopedActivities}
                applications={scopedApplications}
                mockInterviews={mockInterviews}
                readinessWeights={readinessWeights}
                role={role}
              />
            )}

            {activeModule.id === 7 && (
              <JobSearchActivityModule
                activities={scopedActivities}
                students={scopedStudents}
                role={role}
                currentUid={sessionUid}
              />
            )}

            {activeModule.id === 8 && (
              <JobApplicationTrackerModule
                applications={scopedApplications}
                students={scopedStudents}
                role={role}
                currentUid={sessionUid}
              />
            )}

            {activeModule.id === 9 && (
              <InterviewTrackerModule
                interviews={scopedInterviews}
                students={scopedStudents}
                role={role}
                currentUid={sessionUid}
              />
            )}

            {activeModule.id === 10 && (
              <JobMarketUpdatesModule
                updates={marketUpdates}
                role={role}
                currentUid={sessionUid}
              />
            )}

            {activeModule.id === 11 && (
              <PlacementTrackerModule
                placements={scopedPlacements}
                students={scopedStudents}
                role={role}
                currentUid={sessionUid}
              />
            )}

            {activeModule.id === 12 && (
              <DashboardReportsModule
                students={scopedStudents}
                improvements={scopedImprovements}
                activities={scopedActivities}
                applications={scopedApplications}
                interviews={scopedInterviews}
                placements={scopedPlacements}
                mockInterviews={mockInterviews}
                readinessWeights={readinessWeights}
                role={role}
              />
            )}

            {activeModule.id === 13 && (
              <AiResumeAnalyzerModule
                students={scopedStudents}
                resumeAnalyses={resumeAnalyses}
                role={role}
                currentUid={sessionUid}
              />
            )}

            {activeModule.id === 14 && (
              <AiJobMatchingModule
                students={scopedStudents}
                jobOpenings={jobOpenings}
                activities={scopedActivities}
                applications={scopedApplications}
                mockInterviews={mockInterviews}
                readinessWeights={readinessWeights}
                role={role}
                currentUid={sessionUid}
              />
            )}

            {activeModule.id === 15 && (
              <AiMockInterviewModule
                students={scopedStudents}
                mockInterviews={mockInterviews}
                role={role}
                currentUid={sessionUid}
              />
            )}

            {activeModule.id === 16 && (
              <SkillGapAnalysisModule students={scopedStudents} role={role} />
            )}

            {activeModule.id === 17 && (
              <AiCareerMentorModule
                students={scopedStudents}
                jobOpenings={jobOpenings}
                role={role}
              />
            )}

            {activeModule.id === 18 && (
              <DigitalPortfolioModule
                students={scopedStudents}
                activities={scopedActivities}
                applications={scopedApplications}
                mockInterviews={mockInterviews}
                placements={scopedPlacements}
                readinessWeights={readinessWeights}
                role={role}
                currentUid={sessionUid}
              />
            )}

            {activeModule.id === 19 && role === 'Admin' && (
              <GovernanceSecurityModule
                currentUid={sessionUid}
                actorName={actorName}
                readinessWeights={readinessWeights}
                auditLogs={auditLogs}
              />
            )}
          </Suspense>
        </main>
      </div>

      {/* Add / Edit Student Modal */}
      {canAddOrEdit && (
        <StudentFormModal
          isOpen={formOpen}
          mode={formMode}
          role={role}
          initialStudent={editingStudent}
          existingStudents={students}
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
      {role === 'Admin' && (
        <DeleteConfirmModal
          student={deletingStudent}
          onCancel={() => setDeletingStudent(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
