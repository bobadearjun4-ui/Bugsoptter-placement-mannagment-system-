/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Database, LogOut, Menu, Plus } from 'lucide-react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { auth } from './firebase';
import {
  AuditLogEntry,
  DEFAULT_EXECUTIVES,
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
  PersistenceMode,
  TrustedFirebaseSession,
  createStudentRecord,
  deleteStudentRecord,
  initPasswordlessSession,
  resolveTrustedFirebaseSession,
  seedCollectionBatch,
  subscribeCollection,
  updateStudentRecord,
} from './services/firestoreService';
import {
  firebaseSessionApi,
  setAuthBearerToken,
  staffLoginApi,
} from './services/apiClient';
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
  role: 'Admin' | 'Placement Executive';
  studentId: string;
  executiveName?: string;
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
      return {
        role: parsed.role,
        studentId: '',
        executiveName:
          typeof parsed.executiveName === 'string' && parsed.executiveName.trim()
            ? parsed.executiveName.trim()
            : undefined,
      };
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
  const [activeExecutiveName, setActiveExecutiveName] = useState<string>(
    initialSession?.executiveName ?? DEFAULT_EXECUTIVES[0]
  );

  const [sessionReady, setSessionReady] = useState(false);
  const [sessionUid, setSessionUid] = useState('local-workspace');
  const [authProviderMode, setAuthProviderMode] = useState<PersistenceMode>('local');
  const [unprovisionedNotice, setUnprovisionedNotice] = useState<string>('');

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

  // Persist lightweight local staff role preference (never stores tokens or passwords)
  useEffect(() => {
    try {
      if (
        !hasEnteredRole ||
        authProviderMode === 'firestore' ||
        (role !== 'Admin' && role !== 'Placement Executive')
      ) {
        if (!hasEnteredRole || role === 'Student') {
          window.localStorage.removeItem(SESSION_STORAGE_KEY);
        }
      } else {
        window.localStorage.setItem(
          SESSION_STORAGE_KEY,
          JSON.stringify({
            role,
            studentId: '',
            executiveName: role === 'Placement Executive' ? activeExecutiveName : undefined,
          })
        );
      }
    } catch {
      // Ignore localStorage restrictions
    }
  }, [hasEnteredRole, role, activeExecutiveName, authProviderMode]);

  // Bootstrap reactive Firebase Auth listener + local fallback restore (no signInAnonymously)
  useEffect(() => {
    let active = true;

    const applyResolvedSession = async (
      res: TrustedFirebaseSession,
      fbUser: User | null,
      isInitial: boolean
    ) => {
      if (!active) return;
      setSessionUid(res.uid);
      setAuthProviderMode(res.mode);

      if (res.mode === 'firestore' && res.trustedRole && fbUser) {
        setUnprovisionedNotice('');
        try {
          const idToken = await fbUser.getIdToken();
          await firebaseSessionApi(idToken);
        } catch {
          // Non-fatal if Express session endpoint is unreachable; Firestore sync remains active
        }
        if (!active) return;
        setRole(res.trustedRole);
        if (res.trustedRole === 'Placement Executive') {
          setActiveExecutiveName(res.executiveName ?? '');
        }
        if (res.trustedRole === 'Student') {
          setSelectedStudentId(res.linkedStudentId ?? '');
        } else {
          setSelectedStudentId('');
        }
        setHasEnteredRole(true);
      } else if (res.unprovisioned) {
        setUnprovisionedNotice(
          `Verified account ${res.email ?? ''} has no assigned role in Firestore yet. Ask your Admin to provision it in Governance & Security, or use local demo access below.`
        );
      } else {
        setUnprovisionedNotice('');
        if (
          isInitial &&
          initialSession &&
          (initialSession.role === 'Admin' || initialSession.role === 'Placement Executive')
        ) {
          try {
            await staffLoginApi({
              role: initialSession.role,
              executiveName: initialSession.executiveName,
            });
            if (active) {
              setRole(initialSession.role);
              if (initialSession.executiveName) {
                setActiveExecutiveName(initialSession.executiveName);
              }
              setHasEnteredRole(true);
            }
          } catch {
            if (active) setHasEnteredRole(false);
          }
        }
      }

      if (active) setSessionReady(true);
    };

    initPasswordlessSession().then((res) => {
      void applyResolvedSession(res, auth.currentUser, true);
    });

    const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
      void (async () => {
        const res = await resolveTrustedFirebaseSession(fbUser);
        await applyResolvedSession(res, fbUser, false);
      })();
    });

    return () => {
      active = false;
      unsubAuth();
    };
  }, [initialSession]);

  // Step 1: Subscribe to scoped students directory
  useEffect(() => {
    if (!sessionReady) return;

    const unsubStudents = subscribeCollection<Student>(
      'students',
      (rows) => setStudents([...rows].sort((a, b) => a.id.localeCompare(b.id))),
      {
        role,
        executiveName: activeExecutiveName,
        studentId: selectedStudentId,
        uid: sessionUid,
      }
    );

    return () => {
      unsubStudents();
    };
  }, [sessionReady, authProviderMode, sessionUid, role, activeExecutiveName, selectedStudentId]);

  const assignedStudentIds = useMemo(
    () =>
      role === 'Placement Executive'
        ? students
            .filter((s) => !activeExecutiveName || s.assignedExecutive === activeExecutiveName)
            .map((s) => s.id)
        : [],
    [role, students, activeExecutiveName]
  );

  const assignedStudentIdsKey = useMemo(
    () => assignedStudentIds.join(','),
    [assignedStudentIds]
  );

  // Step 2: Subscribe to child & shared collections scoped to trusted role + assigned students
  useEffect(() => {
    if (!sessionReady) return;

    const scope = {
      role,
      executiveName: activeExecutiveName,
      studentId: selectedStudentId,
      assignedStudentIds: assignedStudentIdsKey ? assignedStudentIdsKey.split(',') : [],
      uid: sessionUid,
    };

    const unsubs = [
      subscribeCollection<ImprovementItem>('improvements', setImprovements, scope),
      subscribeCollection<JobSearchActivity>('activities', setActivities, scope),
      subscribeCollection<JobApplication>('applications', setApplications, scope),
      subscribeCollection<InterviewRecord>('interviews', setInterviews, scope),
      subscribeCollection<MarketUpdate>('marketUpdates', setMarketUpdates, scope),
      subscribeCollection<PlacementRecord>('placements', setPlacements, scope),
      subscribeCollection<JobOpening>('jobOpenings', setJobOpenings, scope),
      subscribeCollection<ResumeAnalysisRecord>('resumeAnalyses', setResumeAnalyses, scope),
      subscribeCollection<MockInterviewRecord>('mockInterviews', setMockInterviews, scope),
      subscribeCollection<ReadinessWeights>('settings', setSettingsDocs, scope),
      subscribeCollection<NotificationItem>('notifications', setNotifications, scope),
      subscribeCollection<AuditLogEntry>('auditLogs', setAuditLogs, scope),
    ];

    return () => {
      for (const unsub of unsubs) {
        unsub();
      }
    };
  }, [
    sessionReady,
    authProviderMode,
    sessionUid,
    role,
    activeExecutiveName,
    selectedStudentId,
    assignedStudentIdsKey,
  ]);

  const readinessWeights = useMemo(() => {
    return (
      settingsDocs.find((s) => s.id === 'readiness_weights') ??
      DEFAULT_READINESS_WEIGHTS
    );
  }, [settingsDocs]);

  const isStaffAdmin = role === 'Admin';
  const isExecutiveView = role === 'Placement Executive';
  const isStudentView = role === 'Student';
  const canAddOrEdit = isStaffAdmin || isExecutiveView;

  const activeStudentProfile = useMemo(() => {
    if (!isStudentView || !selectedStudentId) return undefined;
    return students.find((s) => s.id === selectedStudentId);
  }, [isStudentView, students, selectedStudentId]);

  const scopedStudents = useMemo(() => {
    if (isStudentView) return activeStudentProfile ? [activeStudentProfile] : [];
    if (isExecutiveView) {
      if (!activeExecutiveName) return [];
      return students.filter((s) => s.assignedExecutive === activeExecutiveName);
    }
    return students;
  }, [isStudentView, isExecutiveView, students, activeStudentProfile, activeExecutiveName]);

  const scopedStudentIdSet = useMemo(
    () => new Set(scopedStudents.map((s) => s.id)),
    [scopedStudents]
  );

  const shouldScopeByStudentSet = isStudentView || isExecutiveView;

  const scopedImprovements = useMemo(() => {
    if (!shouldScopeByStudentSet) return improvements;
    return improvements.filter((i) => scopedStudentIdSet.has(i.studentId));
  }, [shouldScopeByStudentSet, improvements, scopedStudentIdSet]);

  const scopedActivities = useMemo(() => {
    if (!shouldScopeByStudentSet) return activities;
    return activities.filter((a) => scopedStudentIdSet.has(a.studentId));
  }, [shouldScopeByStudentSet, activities, scopedStudentIdSet]);

  const scopedApplications = useMemo(() => {
    if (!shouldScopeByStudentSet) return applications;
    return applications.filter((a) => scopedStudentIdSet.has(a.studentId));
  }, [shouldScopeByStudentSet, applications, scopedStudentIdSet]);

  const scopedInterviews = useMemo(() => {
    if (!shouldScopeByStudentSet) return interviews;
    return interviews.filter((i) => scopedStudentIdSet.has(i.studentId));
  }, [shouldScopeByStudentSet, interviews, scopedStudentIdSet]);

  const scopedPlacements = useMemo(() => {
    if (!shouldScopeByStudentSet) return placements;
    return placements.filter((p) => scopedStudentIdSet.has(p.studentId));
  }, [shouldScopeByStudentSet, placements, scopedStudentIdSet]);

  const scopedResumeAnalyses = useMemo(() => {
    if (!shouldScopeByStudentSet) return resumeAnalyses;
    return resumeAnalyses.filter((r) => scopedStudentIdSet.has(r.studentId));
  }, [shouldScopeByStudentSet, resumeAnalyses, scopedStudentIdSet]);

  const scopedMockInterviews = useMemo(() => {
    if (!shouldScopeByStudentSet) return mockInterviews;
    return mockInterviews.filter((m) => scopedStudentIdSet.has(m.studentId));
  }, [shouldScopeByStudentSet, mockInterviews, scopedStudentIdSet]);

  const availableTechnologies = useMemo(() => {
    return Array.from(new Set(scopedStudents.map((s) => s.technology))).sort();
  }, [scopedStudents]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedStudents.filter((student) => {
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
  }, [scopedStudents, searchQuery, technologyFilter, stageFilter]);

  const viewingStudent = useMemo(
    () => scopedStudents.find((s) => s.id === viewingStudentId) ?? null,
    [scopedStudents, viewingStudentId]
  );

  const nextStudentId = useMemo(() => generateNextStudentId(students), [students]);

  const handleLogout = async () => {
    setAuthBearerToken(null);
    try {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    if (auth.currentUser) {
      try {
        await signOut(auth);
      } catch {
        // Ignore signOut error
      }
    }
    setAuthProviderMode('local');
    setSessionUid('local-workspace');
    setUnprovisionedNotice('');
    setFormOpen(false);
    setEditingStudent(null);
    setViewingStudentId(null);
    setDeletingStudent(null);
    setMobileMenuOpen(false);
    setActiveModuleId(1);
    setSelectedStudentId('');
    setActiveExecutiveName(DEFAULT_EXECUTIVES[0]);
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
    const target = scopedStudents.find((s) => s.id === studentId);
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
        unprovisionedNotice={unprovisionedNotice}
        onEnterRole={(chosenRole, _actorId, executiveName) => {
          setRole(chosenRole);
          setActiveExecutiveName(
            chosenRole === 'Placement Executive'
              ? executiveName ?? DEFAULT_EXECUTIVES[0]
              : ''
          );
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
      ? activeExecutiveName || 'Placement Executive'
      : activeStudentProfile?.name ?? 'Student';

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        activeModuleId={activeModuleId}
        onSelectModule={setActiveModuleId}
        role={role}
        activeExecutiveName={activeExecutiveName}
        activeStudent={activeStudentProfile}
        onLogout={() => {
          void handleLogout();
        }}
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
                  : role === 'Placement Executive' && activeExecutiveName
                  ? `${role} · ${activeExecutiveName}`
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
            {isStaffAdmin && students.length === 0 && (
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
              interviews={scopedInterviews}
              jobOpenings={jobOpenings}
            />

            <button
              type="button"
              onClick={() => {
                void handleLogout();
              }}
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
                <StatCards students={scopedStudents} />

                {scopedStudents.length === 0 && isStaffAdmin && (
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
                  totalCount={scopedStudents.length}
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
                mockInterviews={scopedMockInterviews}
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
                mockInterviews={scopedMockInterviews}
                readinessWeights={readinessWeights}
                role={role}
              />
            )}

            {activeModule.id === 13 && (
              <AiResumeAnalyzerModule
                students={scopedStudents}
                resumeAnalyses={scopedResumeAnalyses}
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
                mockInterviews={scopedMockInterviews}
                readinessWeights={readinessWeights}
                role={role}
                currentUid={sessionUid}
              />
            )}

            {activeModule.id === 15 && (
              <AiMockInterviewModule
                students={scopedStudents}
                mockInterviews={scopedMockInterviews}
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
                mockInterviews={scopedMockInterviews}
                placements={scopedPlacements}
                readinessWeights={readinessWeights}
                role={role}
                currentUid={sessionUid}
              />
            )}

            {activeModule.id === 19 && isStaffAdmin && (
              <GovernanceSecurityModule
                role={role}
                authMode={authProviderMode}
                currentUid={sessionUid}
                actorName={actorName}
                readinessWeights={readinessWeights}
                auditLogs={auditLogs}
                students={students}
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
          activeExecutiveName={activeExecutiveName}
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
      {isStaffAdmin && (
        <DeleteConfirmModal
          student={deletingStudent}
          onCancel={() => setDeletingStudent(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
