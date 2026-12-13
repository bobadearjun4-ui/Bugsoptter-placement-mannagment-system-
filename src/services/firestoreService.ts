import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  AuditLogEntry,
  DEFAULT_READINESS_WEIGHTS,
  ImprovementItem,
  InterviewRecord,
  JobApplication,
  JobOpening,
  JobSearchActivity,
  MarketUpdate,
  MockInterviewRecord,
  NotificationItem,
  PlacementRecord,
  PublicPortfolio,
  ReadinessWeights,
  ResumeAnalysisRecord,
  RoleAssignment,
  SCHEMA_LIMITS,
  Student,
  UserAccount,
  UserRole,
  emailToAssignmentId,
} from '../types/placement';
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
} from '../data/seedData';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'bobadearjun4@gmail.com';

export type PersistenceMode = 'firestore' | 'local';

export type CollectionKey =
  | 'students'
  | 'improvements'
  | 'activities'
  | 'applications'
  | 'interviews'
  | 'marketUpdates'
  | 'placements'
  | 'jobOpenings'
  | 'resumeAnalyses'
  | 'mockInterviews'
  | 'settings'
  | 'publicPortfolios'
  | 'notifications'
  | 'auditLogs';

interface LocalDatabaseState {
  students: Student[];
  improvements: ImprovementItem[];
  activities: JobSearchActivity[];
  applications: JobApplication[];
  interviews: InterviewRecord[];
  marketUpdates: MarketUpdate[];
  placements: PlacementRecord[];
  jobOpenings: JobOpening[];
  resumeAnalyses: ResumeAnalysisRecord[];
  mockInterviews: MockInterviewRecord[];
  settings: ReadinessWeights[];
  publicPortfolios: PublicPortfolio[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
}

const LOCAL_DB_STORAGE_KEY = 'bug_spotter_db_v2';

let activeMode: PersistenceMode = 'firestore';
const localListeners: Record<CollectionKey, Set<(items: any[]) => void>> = {
  students: new Set(),
  improvements: new Set(),
  activities: new Set(),
  applications: new Set(),
  interviews: new Set(),
  marketUpdates: new Set(),
  placements: new Set(),
  jobOpenings: new Set(),
  resumeAnalyses: new Set(),
  mockInterviews: new Set(),
  settings: new Set(),
  publicPortfolios: new Set(),
  notifications: new Set(),
  auditLogs: new Set(),
};

function buildInitialPortfolios(): PublicPortfolio[] {
  return SEED_STUDENTS.filter((s) => s.portfolioPublic && s.portfolioSlug).map((s) => ({
    id: s.portfolioSlug!,
    studentId: s.id,
    name: s.name,
    technology: s.technology,
    batch: s.batch,
    education: s.education ?? '',
    skills: s.skills ?? [],
    projects: s.projects ?? '',
    certifications: s.certifications ?? [],
    githubUrl: s.githubUrl ?? '',
    linkedinUrl: s.linkedinUrl ?? '',
    resumeUrl: s.resumeUrl ?? '',
    achievements: s.achievements ?? '',
    placementStatus: s.stage,
    placedCompany: '',
    readinessScore: Math.round((s.technicalScore + s.communicationScore + s.resumeScore) / 3),
    isPublic: true,
  }));
}

function createInitialLocalState(): LocalDatabaseState {
  return {
    students: [...SEED_STUDENTS],
    improvements: [...SEED_IMPROVEMENTS],
    activities: [...SEED_ACTIVITIES],
    applications: [...SEED_APPLICATIONS],
    interviews: [...SEED_INTERVIEWS],
    marketUpdates: [...SEED_MARKET_UPDATES],
    placements: [...SEED_PLACEMENTS],
    jobOpenings: [...SEED_JOB_OPENINGS],
    resumeAnalyses: [...SEED_RESUME_ANALYSES],
    mockInterviews: [...SEED_MOCK_INTERVIEWS],
    settings: [{ ...DEFAULT_READINESS_WEIGHTS }],
    publicPortfolios: buildInitialPortfolios(),
    notifications: [...SEED_NOTIFICATIONS],
    auditLogs: [],
  };
}

function readLocalDb(): LocalDatabaseState {
  try {
    const raw = window.localStorage.getItem(LOCAL_DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalDatabaseState>;
      return {
        students: Array.isArray(parsed.students)
          ? parsed.students.map((st) => {
              const seedMatch = SEED_STUDENTS.find((seed) => seed.id === st.id);
              const { loginPassword: _legacyPass, ...rest } = st as Student & {
                loginPassword?: string;
              };
              return {
                ...rest,
                loginId: st.loginId ?? seedMatch?.loginId ?? st.id,
                hasCredentials: st.hasCredentials ?? seedMatch?.hasCredentials ?? Boolean(st.loginId),
                education: st.education ?? seedMatch?.education ?? '',
                skills: Array.isArray(st.skills) ? st.skills : seedMatch?.skills ?? [],
                projects: st.projects ?? seedMatch?.projects ?? '',
                certifications: Array.isArray(st.certifications)
                  ? st.certifications
                  : seedMatch?.certifications ?? [],
                githubUrl: st.githubUrl ?? seedMatch?.githubUrl ?? '',
                achievements: st.achievements ?? seedMatch?.achievements ?? '',
                codingAssessmentScore:
                  st.codingAssessmentScore ?? seedMatch?.codingAssessmentScore,
                mockInterviewScore: st.mockInterviewScore ?? seedMatch?.mockInterviewScore,
                atsScore: st.atsScore ?? seedMatch?.atsScore,
                portfolioPublic: st.portfolioPublic ?? seedMatch?.portfolioPublic ?? false,
                portfolioSlug:
                  st.portfolioSlug ?? seedMatch?.portfolioSlug ?? st.id.toLowerCase(),
              };
            })
          : [...SEED_STUDENTS],
        improvements: Array.isArray(parsed.improvements)
          ? parsed.improvements
          : [...SEED_IMPROVEMENTS],
        activities: Array.isArray(parsed.activities)
          ? parsed.activities
          : [...SEED_ACTIVITIES],
        applications: Array.isArray(parsed.applications)
          ? parsed.applications
          : [...SEED_APPLICATIONS],
        interviews: Array.isArray(parsed.interviews)
          ? parsed.interviews
          : [...SEED_INTERVIEWS],
        marketUpdates: Array.isArray(parsed.marketUpdates)
          ? parsed.marketUpdates
          : [...SEED_MARKET_UPDATES],
        placements: Array.isArray(parsed.placements)
          ? parsed.placements
          : [...SEED_PLACEMENTS],
        jobOpenings: Array.isArray(parsed.jobOpenings)
          ? parsed.jobOpenings
          : [...SEED_JOB_OPENINGS],
        resumeAnalyses: Array.isArray(parsed.resumeAnalyses)
          ? parsed.resumeAnalyses
          : [...SEED_RESUME_ANALYSES],
        mockInterviews: Array.isArray(parsed.mockInterviews)
          ? parsed.mockInterviews
          : [...SEED_MOCK_INTERVIEWS],
        settings:
          Array.isArray(parsed.settings) && parsed.settings.length > 0
            ? parsed.settings
            : [{ ...DEFAULT_READINESS_WEIGHTS }],
        publicPortfolios: Array.isArray(parsed.publicPortfolios)
          ? parsed.publicPortfolios
          : buildInitialPortfolios(),
        notifications: Array.isArray(parsed.notifications)
          ? parsed.notifications
          : [...SEED_NOTIFICATIONS],
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      };
    }
    const initial = createInitialLocalState();
    window.localStorage.setItem(LOCAL_DB_STORAGE_KEY, JSON.stringify(initial));
    return initial;
  } catch {
    return createInitialLocalState();
  }
}

function writeLocalDb(nextState: LocalDatabaseState): void {
  try {
    window.localStorage.setItem(LOCAL_DB_STORAGE_KEY, JSON.stringify(nextState));
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

function notifyLocalCollection(key: CollectionKey, state: LocalDatabaseState): void {
  const list = state[key];
  localListeners[key].forEach((cb) => cb([...list]));
}

export interface TrustedFirebaseSession {
  mode: PersistenceMode;
  uid: string;
  trustedRole: UserRole | null;
  executiveName?: string;
  linkedStudentId?: string;
  email?: string;
  unprovisioned?: boolean;
}

export interface SubscriptionScope {
  role: UserRole;
  executiveName?: string;
  studentId?: string;
  assignedStudentIds?: string[];
  uid?: string;
}

export async function resolveTrustedFirebaseSession(
  user: User | null
): Promise<TrustedFirebaseSession> {
  if (!user || user.isAnonymous || !user.emailVerified) {
    activeMode = 'local';
    readLocalDb();
    return { mode: 'local', uid: 'local-workspace', trustedRole: null };
  }

  const email = (user.email ?? '').trim().toLowerCase();
  const isBootstrappedAdmin = email === BOOTSTRAPPED_ADMIN_EMAIL;

  try {
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      const data = userSnap.data() as Omit<UserAccount, 'role'> & { role: string };
      const rawRole: string = data.role;
      const normalizedRole: UserRole =
        isBootstrappedAdmin || rawRole === 'Super Admin'
          ? 'Admin'
          : (rawRole as UserRole);
      if (data.role !== normalizedRole) {
        await updateDoc(userRef, {
          role: normalizedRole,
          updatedAt: serverTimestamp(),
        });
      }
      activeMode = 'firestore';
      return {
        mode: 'firestore',
        uid: user.uid,
        trustedRole: normalizedRole,
        executiveName: data.executiveName,
        linkedStudentId: data.linkedStudentId,
        email,
      };
    }

    if (isBootstrappedAdmin) {
      await setDoc(userRef, {
        uid: user.uid,
        email,
        displayName: clampString(user.displayName || 'Admin', 120) || 'Admin',
        role: 'Admin',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      activeMode = 'firestore';
      return {
        mode: 'firestore',
        uid: user.uid,
        trustedRole: 'Admin',
        email,
      };
    }

    if (email) {
      const assignId = emailToAssignmentId(email);
      const assignSnap = await getDoc(doc(db, 'roleAssignments', assignId));
      if (assignSnap.exists()) {
        const assign = assignSnap.data() as Omit<RoleAssignment, 'role'> & { role: string };
        const rawAssignRole: string = assign.role;
        const normalizedAssignRole: UserRole =
          rawAssignRole === 'Super Admin' ? 'Admin' : (rawAssignRole as UserRole);
        const userDocPayload: Record<string, unknown> = {
          uid: user.uid,
          email,
          displayName:
            clampString(assign.displayName || user.displayName || email, 120) || email,
          role: normalizedAssignRole,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (assign.executiveName) {
          userDocPayload.executiveName = clampString(assign.executiveName, 100);
        }
        if (assign.linkedStudentId) {
          userDocPayload.linkedStudentId = clampString(assign.linkedStudentId, 32);
        }
        await setDoc(userRef, userDocPayload);
        activeMode = 'firestore';
        return {
          mode: 'firestore',
          uid: user.uid,
          trustedRole: normalizedAssignRole,
          executiveName: assign.executiveName,
          linkedStudentId: assign.linkedStudentId,
          email,
        };
      }
    }

    // Verified Google user has no provisioned role in Firestore: keep local fallback cleanly
    activeMode = 'local';
    readLocalDb();
    return {
      mode: 'local',
      uid: 'local-workspace',
      trustedRole: null,
      email,
      unprovisioned: true,
    };
  } catch {
    activeMode = 'local';
    readLocalDb();
    return {
      mode: 'local',
      uid: 'local-workspace',
      trustedRole: null,
      email,
    };
  }
}

export async function initPasswordlessSession(): Promise<TrustedFirebaseSession> {
  try {
    await auth.authStateReady();
    return await resolveTrustedFirebaseSession(auth.currentUser);
  } catch {
    activeMode = 'local';
    readLocalDb();
    return { mode: 'local', uid: 'local-workspace', trustedRole: null };
  }
}

export function getPersistenceMode(): PersistenceMode {
  return activeMode;
}

function clampString(value: string | undefined, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

function clampNumber(value: number | undefined, min: number, max: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, num));
}

function clampStringList(items: string[] | undefined, maxItems: number, maxLen = 60): string[] {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => clampString(String(item), maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

const STUDENT_SCOPED_COLLECTIONS = new Set<CollectionKey>([
  'improvements',
  'activities',
  'applications',
  'interviews',
  'placements',
  'resumeAnalyses',
  'mockInterviews',
  'publicPortfolios',
]);

export function subscribeCollection<T extends { id: string }>(
  collectionName: CollectionKey,
  onData: (items: T[]) => void,
  scope?: SubscriptionScope
): () => void {
  if (activeMode === 'local') {
    const current = readLocalDb()[collectionName] as unknown as T[];
    onData([...current]);
    localListeners[collectionName].add(onData as (items: any[]) => void);
    return () => {
      localListeners[collectionName].delete(onData as (items: any[]) => void);
    };
  }

  const handleSnapshotError = (error: unknown) => {
    const code = (error as { code?: string } | null)?.code;
    if (code === 'permission-denied') {
      console.warn(`Firestore permission denied for ${collectionName}.`);
      onData([]);
      return;
    }
    activeMode = 'local';
    const current = readLocalDb()[collectionName] as unknown as T[];
    onData([...current]);
    localListeners[collectionName].add(onData as (items: any[]) => void);
  };

  const colRef = collection(db, collectionName);
  const role = scope?.role ?? 'Admin';

  if (collectionName === 'auditLogs' && role !== 'Admin') {
    onData([]);
    return () => {};
  }

  if (role === 'Student') {
    const studentId = scope?.studentId?.trim() ?? '';
    if (collectionName === 'students') {
      if (!studentId) {
        onData([]);
        return () => {};
      }
      return onSnapshot(
        doc(db, 'students', studentId),
        (snap) => {
          onData(snap.exists() ? [snap.data() as T] : []);
        },
        handleSnapshotError
      );
    }

    if (STUDENT_SCOPED_COLLECTIONS.has(collectionName)) {
      if (!studentId) {
        onData([]);
        return () => {};
      }
      const q = query(colRef, where('studentId', '==', studentId), limit(100));
      return onSnapshot(
        q,
        (snapshot) => onData(snapshot.docs.map((d) => d.data() as T)),
        handleSnapshotError
      );
    }

    if (collectionName === 'notifications') {
      const bucket = new Map<string, Map<string, T>>();
      const emit = () => {
        const merged = new Map<string, T>();
        bucket.forEach((inner) => inner.forEach((val, id) => merged.set(id, val)));
        onData(Array.from(merged.values()));
      };
      const unsubs: Array<() => void> = [];
      const attach = (key: string, q: ReturnType<typeof query>) => {
        bucket.set(key, new Map());
        unsubs.push(
          onSnapshot(
            q,
            (snapshot) => {
              const nextMap = new Map<string, T>();
              snapshot.docs.forEach((d) => {
                const row = d.data() as T;
                nextMap.set(row.id, row);
              });
              bucket.set(key, nextMap);
              emit();
            },
            handleSnapshotError
          )
        );
      };
      attach('all', query(colRef, where('targetRole', '==', 'ALL'), limit(100)));
      if (studentId) {
        attach('self', query(colRef, where('targetStudentId', '==', studentId), limit(100)));
      }
      return () => unsubs.forEach((u) => u());
    }
  }

  if (role === 'Placement Executive') {
    if (collectionName === 'students') {
      const execName = scope?.executiveName?.trim() ?? '';
      if (!execName) {
        onData([]);
        return () => {};
      }
      const q = query(colRef, where('assignedExecutive', '==', execName), limit(200));
      return onSnapshot(
        q,
        (snapshot) => onData(snapshot.docs.map((d) => d.data() as T)),
        handleSnapshotError
      );
    }

    if (STUDENT_SCOPED_COLLECTIONS.has(collectionName)) {
      const ids = Array.from(new Set(scope?.assignedStudentIds ?? [])).filter(Boolean).slice(0, 40);
      if (ids.length === 0) {
        onData([]);
        return () => {};
      }
      const perStudent = new Map<string, Map<string, T>>();
      const emit = () => {
        const merged = new Map<string, T>();
        perStudent.forEach((inner) => inner.forEach((val, id) => merged.set(id, val)));
        onData(Array.from(merged.values()));
      };
      const unsubs = ids.map((sid) => {
        perStudent.set(sid, new Map());
        const q = query(colRef, where('studentId', '==', sid), limit(100));
        return onSnapshot(
          q,
          (snapshot) => {
            const nextMap = new Map<string, T>();
            snapshot.docs.forEach((d) => {
              const row = d.data() as T;
              nextMap.set(row.id, row);
            });
            perStudent.set(sid, nextMap);
            emit();
          },
          handleSnapshotError
        );
      });
      return () => unsubs.forEach((u) => u());
    }

    if (collectionName === 'notifications') {
      const bucket = new Map<string, Map<string, T>>();
      const emit = () => {
        const merged = new Map<string, T>();
        bucket.forEach((inner) => inner.forEach((val, id) => merged.set(id, val)));
        onData(Array.from(merged.values()));
      };
      const unsubs: Array<() => void> = [];
      const attach = (key: string, q: ReturnType<typeof query>) => {
        bucket.set(key, new Map());
        unsubs.push(
          onSnapshot(
            q,
            (snapshot) => {
              const nextMap = new Map<string, T>();
              snapshot.docs.forEach((d) => {
                const row = d.data() as T;
                nextMap.set(row.id, row);
              });
              bucket.set(key, nextMap);
              emit();
            },
            handleSnapshotError
          )
        );
      };
      attach('all', query(colRef, where('targetRole', '==', 'ALL'), limit(100)));
      attach('exec', query(colRef, where('targetRole', '==', 'Placement Executive'), limit(100)));
      if (scope?.uid) {
        attach('mine', query(colRef, where('createdBy', '==', scope.uid), limit(100)));
      }
      return () => unsubs.forEach((u) => u());
    }
  }

  const q = query(colRef, limit(200));

  return onSnapshot(
    q,
    (snapshot) => {
      const records = snapshot.docs.map((d) => d.data() as T);
      onData(records);
    },
    handleSnapshotError
  );
}

function sanitizeStudentPayload(student: Student): Student {
  const cleanEmail = clampString(student.email, SCHEMA_LIMITS.EMAIL_MAX).toLowerCase();
  const payload: Student = {
    id: clampString(student.id, 32),
    name: clampString(student.name, SCHEMA_LIMITS.NAME_MAX),
    phone: clampString(student.phone, SCHEMA_LIMITS.PHONE_MAX),
    email: cleanEmail,
    ownerEmail: clampString(
      student.ownerEmail || cleanEmail,
      SCHEMA_LIMITS.EMAIL_MAX
    ).toLowerCase(),
    technology: clampString(student.technology, SCHEMA_LIMITS.TECH_MAX),
    batch: clampString(student.batch, SCHEMA_LIMITS.BATCH_MAX),
    courseCompletionDate: clampString(student.courseCompletionDate, SCHEMA_LIMITS.DATE_MAX),
    assignedExecutive: clampString(student.assignedExecutive, SCHEMA_LIMITS.EXEC_MAX),
    jobSearchStatus: student.jobSearchStatus,
    stage: student.stage,
    notes: clampString(student.notes, SCHEMA_LIMITS.NOTES_MAX),
    technicalScore: clampNumber(student.technicalScore, 0, 100),
    communicationScore: clampNumber(student.communicationScore, 0, 100),
    resumeStatus: student.resumeStatus,
    resumeScore: clampNumber(student.resumeScore, 0, 100),
    resumeUrl: clampString(student.resumeUrl, SCHEMA_LIMITS.URL_MAX),
    resumeNotes: clampString(student.resumeNotes, SCHEMA_LIMITS.SHORT_NOTES_MAX),
    linkedinStatus: student.linkedinStatus,
    linkedinScore: clampNumber(student.linkedinScore, 0, 100),
    linkedinUrl: clampString(student.linkedinUrl, SCHEMA_LIMITS.URL_MAX),
    linkedinNotes: clampString(student.linkedinNotes, SCHEMA_LIMITS.SHORT_NOTES_MAX),
    naukriStatus: student.naukriStatus,
    naukriCompleteness: clampNumber(student.naukriCompleteness, 0, 100),
    naukriUrl: clampString(student.naukriUrl, SCHEMA_LIMITS.URL_MAX),
    naukriNotes: clampString(student.naukriNotes, SCHEMA_LIMITS.SHORT_NOTES_MAX),
    loginId: clampString(student.loginId || student.id, 64),
    hasCredentials: Boolean(student.hasCredentials),
    education: clampString(student.education, 200),
    skills: clampStringList(student.skills, 30, 50),
    projects: clampString(student.projects, 1500),
    certifications: clampStringList(student.certifications, 20, 80),
    githubUrl: clampString(student.githubUrl, SCHEMA_LIMITS.URL_MAX),
    achievements: clampString(student.achievements, 1000),
    portfolioPublic: Boolean(student.portfolioPublic),
    portfolioSlug: clampString(
      student.portfolioSlug || student.id.toLowerCase().replace(/[^a-z0-9_-]/g, '-'),
      64
    ),
  };

  if (typeof student.codingAssessmentScore === 'number') {
    payload.codingAssessmentScore = clampNumber(student.codingAssessmentScore, 0, 100);
  }
  if (typeof student.mockInterviewScore === 'number') {
    payload.mockInterviewScore = clampNumber(student.mockInterviewScore, 0, 100);
  }
  if (typeof student.atsScore === 'number') {
    payload.atsScore = clampNumber(student.atsScore, 0, 100);
  }

  return payload;
}

export async function createStudentRecord(student: Student, uid: string): Promise<void> {
  const clean = sanitizeStudentPayload(student);
  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.students = [
      ...dbState.students.filter((s) => s.id !== clean.id),
      { ...clean, createdBy: uid },
    ];
    writeLocalDb(dbState);
    notifyLocalCollection('students', dbState);
    return;
  }

  const path = `students/${clean.id}`;
  try {
    await setDoc(doc(db, 'students', clean.id), {
      ...clean,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateStudentRecord(student: Student): Promise<void> {
  const clean = sanitizeStudentPayload(student);
  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.students = dbState.students.map((s) =>
      s.id === clean.id ? { ...s, ...clean } : s
    );
    writeLocalDb(dbState);
    notifyLocalCollection('students', dbState);
    return;
  }

  const path = `students/${clean.id}`;
  try {
    const { id: _id, ...mutableFields } = clean;
    await updateDoc(doc(db, 'students', clean.id), {
      ...mutableFields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateStudentSelfFields(
  studentId: string,
  fields: Partial<
    Pick<
      Student,
      | 'education'
      | 'skills'
      | 'projects'
      | 'certifications'
      | 'githubUrl'
      | 'achievements'
      | 'atsScore'
      | 'resumeScore'
      | 'mockInterviewScore'
      | 'resumeNotes'
      | 'portfolioPublic'
      | 'portfolioSlug'
    >
  >
): Promise<void> {
  const cleanPatch: Record<string, unknown> = {};
  if (fields.education !== undefined) cleanPatch.education = clampString(fields.education, 200);
  if (fields.skills !== undefined) cleanPatch.skills = clampStringList(fields.skills, 30, 50);
  if (fields.projects !== undefined) cleanPatch.projects = clampString(fields.projects, 1500);
  if (fields.certifications !== undefined) {
    cleanPatch.certifications = clampStringList(fields.certifications, 20, 80);
  }
  if (fields.githubUrl !== undefined) {
    cleanPatch.githubUrl = clampString(fields.githubUrl, SCHEMA_LIMITS.URL_MAX);
  }
  if (fields.achievements !== undefined) {
    cleanPatch.achievements = clampString(fields.achievements, 1000);
  }
  if (typeof fields.atsScore === 'number') {
    cleanPatch.atsScore = clampNumber(fields.atsScore, 0, 100);
  }
  if (typeof fields.resumeScore === 'number') {
    cleanPatch.resumeScore = clampNumber(fields.resumeScore, 0, 100);
  }
  if (typeof fields.mockInterviewScore === 'number') {
    cleanPatch.mockInterviewScore = clampNumber(fields.mockInterviewScore, 0, 100);
  }
  if (fields.resumeNotes !== undefined) {
    cleanPatch.resumeNotes = clampString(fields.resumeNotes, SCHEMA_LIMITS.SHORT_NOTES_MAX);
  }
  if (typeof fields.portfolioPublic === 'boolean') {
    cleanPatch.portfolioPublic = fields.portfolioPublic;
  }
  if (fields.portfolioSlug !== undefined) {
    cleanPatch.portfolioSlug = clampString(
      fields.portfolioSlug.replace(/[^a-zA-Z0-9_-]/g, '-'),
      64
    );
  }

  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.students = dbState.students.map((s) =>
      s.id === studentId ? { ...s, ...(cleanPatch as Partial<Student>) } : s
    );
    writeLocalDb(dbState);
    notifyLocalCollection('students', dbState);
    return;
  }

  const path = `students/${studentId}`;
  try {
    await updateDoc(doc(db, 'students', studentId), {
      ...cleanPatch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStudentRecord(studentId: string): Promise<void> {
  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.students = dbState.students.filter((s) => s.id !== studentId);
    writeLocalDb(dbState);
    notifyLocalCollection('students', dbState);
    return;
  }

  const path = `students/${studentId}`;
  try {
    await deleteDoc(doc(db, 'students', studentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createImprovementRecord(
  item: ImprovementItem,
  uid: string
): Promise<void> {
  const clean: ImprovementItem = {
    id: clampString(item.id, 64),
    studentId: clampString(item.studentId, 32),
    studentName: clampString(item.studentName, SCHEMA_LIMITS.NAME_MAX),
    studentOwnerEmail: clampString(
      item.studentOwnerEmail,
      SCHEMA_LIMITS.EMAIL_MAX
    ).toLowerCase(),
    category: item.category,
    priority: item.priority,
    title: clampString(item.title, SCHEMA_LIMITS.TITLE_MAX),
    actionPlan: clampString(item.actionPlan, SCHEMA_LIMITS.ACTION_PLAN_MAX),
    targetDate: clampString(item.targetDate, SCHEMA_LIMITS.DATE_MAX),
    status: item.status,
    assignedBy: clampString(item.assignedBy, SCHEMA_LIMITS.EXEC_MAX),
  };

  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.improvements = [...dbState.improvements, { ...clean, createdBy: uid }];
    writeLocalDb(dbState);
    notifyLocalCollection('improvements', dbState);
    return;
  }

  const path = `improvements/${clean.id}`;
  try {
    await setDoc(doc(db, 'improvements', clean.id), {
      ...clean,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateImprovementRecord(item: ImprovementItem): Promise<void> {
  const cleanFields = {
    category: item.category,
    priority: item.priority,
    title: clampString(item.title, SCHEMA_LIMITS.TITLE_MAX),
    actionPlan: clampString(item.actionPlan, SCHEMA_LIMITS.ACTION_PLAN_MAX),
    targetDate: clampString(item.targetDate, SCHEMA_LIMITS.DATE_MAX),
    status: item.status,
    assignedBy: clampString(item.assignedBy, SCHEMA_LIMITS.EXEC_MAX),
  };

  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.improvements = dbState.improvements.map((i) =>
      i.id === item.id ? { ...i, ...cleanFields } : i
    );
    writeLocalDb(dbState);
    notifyLocalCollection('improvements', dbState);
    return;
  }

  const path = `improvements/${item.id}`;
  try {
    await updateDoc(doc(db, 'improvements', item.id), {
      ...cleanFields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCollectionDoc(
  collectionName: CollectionKey,
  docId: string
): Promise<void> {
  if (activeMode === 'local') {
    const dbState = readLocalDb();
    (dbState[collectionName] as Array<{ id: string }>) = (
      dbState[collectionName] as Array<{ id: string }>
    ).filter((d) => d.id !== docId);
    writeLocalDb(dbState);
    notifyLocalCollection(collectionName, dbState);
    return;
  }

  const path = `${collectionName}/${docId}`;
  try {
    await deleteDoc(doc(db, collectionName, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createActivityRecord(
  activity: JobSearchActivity,
  uid: string
): Promise<void> {
  const clean: JobSearchActivity = {
    id: clampString(activity.id, 64),
    studentId: clampString(activity.studentId, 32),
    studentName: clampString(activity.studentName, SCHEMA_LIMITS.NAME_MAX),
    studentOwnerEmail: clampString(
      activity.studentOwnerEmail,
      SCHEMA_LIMITS.EMAIL_MAX
    ).toLowerCase(),
    date: clampString(activity.date, SCHEMA_LIMITS.DATE_MAX),
    platform: activity.platform,
    applicationsSent: clampNumber(activity.applicationsSent, 0, 200),
    outreachCount: clampNumber(activity.outreachCount, 0, 200),
    assessmentsCompleted: clampNumber(activity.assessmentsCompleted, 0, 50),
    hoursSpent: clampNumber(activity.hoursSpent, 0, 24),
    notes: clampString(activity.notes, SCHEMA_LIMITS.SHORT_NOTES_MAX),
  };

  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.activities = [...dbState.activities, { ...clean, createdBy: uid }];
    writeLocalDb(dbState);
    notifyLocalCollection('activities', dbState);
    return;
  }

  const path = `activities/${clean.id}`;
  try {
    await setDoc(doc(db, 'activities', clean.id), {
      ...clean,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateActivityRecord(activity: JobSearchActivity): Promise<void> {
  const cleanFields = {
    date: clampString(activity.date, SCHEMA_LIMITS.DATE_MAX),
    platform: activity.platform,
    applicationsSent: clampNumber(activity.applicationsSent, 0, 200),
    outreachCount: clampNumber(activity.outreachCount, 0, 200),
    assessmentsCompleted: clampNumber(activity.assessmentsCompleted, 0, 50),
    hoursSpent: clampNumber(activity.hoursSpent, 0, 24),
    notes: clampString(activity.notes, SCHEMA_LIMITS.SHORT_NOTES_MAX),
  };

  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.activities = dbState.activities.map((a) =>
      a.id === activity.id ? { ...a, ...cleanFields } : a
    );
    writeLocalDb(dbState);
    notifyLocalCollection('activities', dbState);
    return;
  }

  const path = `activities/${activity.id}`;
  try {
    await updateDoc(doc(db, 'activities', activity.id), {
      ...cleanFields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createApplicationRecord(
  appRecord: JobApplication,
  uid: string
): Promise<void> {
  const clean: JobApplication = {
    id: clampString(appRecord.id, 64),
    studentId: clampString(appRecord.studentId, 32),
    studentName: clampString(appRecord.studentName, SCHEMA_LIMITS.NAME_MAX),
    studentOwnerEmail: clampString(
      appRecord.studentOwnerEmail,
      SCHEMA_LIMITS.EMAIL_MAX
    ).toLowerCase(),
    company: clampString(appRecord.company, SCHEMA_LIMITS.COMPANY_MAX),
    roleTitle: clampString(appRecord.roleTitle, SCHEMA_LIMITS.COMPANY_MAX),
    location: clampString(appRecord.location, SCHEMA_LIMITS.LOCATION_MAX),
    packageLpa: clampNumber(appRecord.packageLpa, 0, 200),
    source: appRecord.source,
    appliedDate: clampString(appRecord.appliedDate, SCHEMA_LIMITS.DATE_MAX),
    status: appRecord.status,
    followUpDate: clampString(appRecord.followUpDate, SCHEMA_LIMITS.DATE_MAX),
    notes: clampString(appRecord.notes, SCHEMA_LIMITS.SHORT_NOTES_MAX),
  };

  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.applications = [...dbState.applications, { ...clean, createdBy: uid }];
    writeLocalDb(dbState);
    notifyLocalCollection('applications', dbState);
    return;
  }

  const path = `applications/${clean.id}`;
  try {
    await setDoc(doc(db, 'applications', clean.id), {
      ...clean,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateApplicationRecord(appRecord: JobApplication): Promise<void> {
  const cleanFields = {
    company: clampString(appRecord.company, SCHEMA_LIMITS.COMPANY_MAX),
    roleTitle: clampString(appRecord.roleTitle, SCHEMA_LIMITS.COMPANY_MAX),
    location: clampString(appRecord.location, SCHEMA_LIMITS.LOCATION_MAX),
    packageLpa: clampNumber(appRecord.packageLpa, 0, 200),
    source: appRecord.source,
    appliedDate: clampString(appRecord.appliedDate, SCHEMA_LIMITS.DATE_MAX),
    status: appRecord.status,
    followUpDate: clampString(appRecord.followUpDate, SCHEMA_LIMITS.DATE_MAX),
    notes: clampString(appRecord.notes, SCHEMA_LIMITS.SHORT_NOTES_MAX),
  };

  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.applications = dbState.applications.map((a) =>
      a.id === appRecord.id ? { ...a, ...cleanFields } : a
    );
    writeLocalDb(dbState);
    notifyLocalCollection('applications', dbState);
    return;
  }

  const path = `applications/${appRecord.id}`;
  try {
    await updateDoc(doc(db, 'applications', appRecord.id), {
      ...cleanFields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createInterviewRecord(
  interview: InterviewRecord,
  uid: string
): Promise<void> {
  const clean: InterviewRecord = {
    id: clampString(interview.id, 64),
    studentId: clampString(interview.studentId, 32),
    studentName: clampString(interview.studentName, SCHEMA_LIMITS.NAME_MAX),
    studentOwnerEmail: clampString(
      interview.studentOwnerEmail,
      SCHEMA_LIMITS.EMAIL_MAX
    ).toLowerCase(),
    company: clampString(interview.company, SCHEMA_LIMITS.COMPANY_MAX),
    roleTitle: clampString(interview.roleTitle, SCHEMA_LIMITS.COMPANY_MAX),
    round: interview.round,
    interviewDate: clampString(interview.interviewDate, SCHEMA_LIMITS.DATE_MAX),
    interviewTime: clampString(interview.interviewTime, SCHEMA_LIMITS.DATE_MAX),
    mode: interview.mode,
    outcome: interview.outcome,
    feedback: clampString(interview.feedback, SCHEMA_LIMITS.FEEDBACK_MAX),
  };

  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.interviews = [...dbState.interviews, { ...clean, createdBy: uid }];
    writeLocalDb(dbState);
    notifyLocalCollection('interviews', dbState);
    return;
  }

  const path = `interviews/${clean.id}`;
  try {
    await setDoc(doc(db, 'interviews', clean.id), {
      ...clean,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateInterviewRecord(interview: InterviewRecord): Promise<void> {
  const cleanFields = {
    company: clampString(interview.company, SCHEMA_LIMITS.COMPANY_MAX),
    roleTitle: clampString(interview.roleTitle, SCHEMA_LIMITS.COMPANY_MAX),
    round: interview.round,
    interviewDate: clampString(interview.interviewDate, SCHEMA_LIMITS.DATE_MAX),
    interviewTime: clampString(interview.interviewTime, SCHEMA_LIMITS.DATE_MAX),
    mode: interview.mode,
    outcome: interview.outcome,
    feedback: clampString(interview.feedback, SCHEMA_LIMITS.FEEDBACK_MAX),
  };

  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.interviews = dbState.interviews.map((i) =>
      i.id === interview.id ? { ...i, ...cleanFields } : i
    );
    writeLocalDb(dbState);
    notifyLocalCollection('interviews', dbState);
    return;
  }

  const path = `interviews/${interview.id}`;
  try {
    await updateDoc(doc(db, 'interviews', interview.id), {
      ...cleanFields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createMarketUpdateRecord(
  item: MarketUpdate,
  uid: string
): Promise<void> {
  const clean: MarketUpdate = {
    id: clampString(item.id, 64),
    title: clampString(item.title, SCHEMA_LIMITS.TITLE_MAX),
    company: clampString(item.company, SCHEMA_LIMITS.COMPANY_MAX),
    updateType: item.updateType,
    targetTechnology: clampString(item.targetTechnology, SCHEMA_LIMITS.TECH_MAX),
    location: clampString(item.location, SCHEMA_LIMITS.LOCATION_MAX),
    packageRange: clampString(item.packageRange, 60),
    deadline: clampString(item.deadline, SCHEMA_LIMITS.DATE_MAX),
    details: clampString(item.details, SCHEMA_LIMITS.DETAILS_MAX),
    applyUrl: clampString(item.applyUrl, SCHEMA_LIMITS.URL_MAX),
    postedDate: clampString(item.postedDate, SCHEMA_LIMITS.DATE_MAX),
    isActive: Boolean(item.isActive),
  };

  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.marketUpdates = [...dbState.marketUpdates, { ...clean, createdBy: uid }];
    writeLocalDb(dbState);
    notifyLocalCollection('marketUpdates', dbState);
    return;
  }

  const path = `marketUpdates/${clean.id}`;
  try {
    await setDoc(doc(db, 'marketUpdates', clean.id), {
      ...clean,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMarketUpdateRecord(item: MarketUpdate): Promise<void> {
  const cleanFields = {
    title: clampString(item.title, SCHEMA_LIMITS.TITLE_MAX),
    company: clampString(item.company, SCHEMA_LIMITS.COMPANY_MAX),
    updateType: item.updateType,
    targetTechnology: clampString(item.targetTechnology, SCHEMA_LIMITS.TECH_MAX),
    location: clampString(item.location, SCHEMA_LIMITS.LOCATION_MAX),
    packageRange: clampString(item.packageRange, 60),
    deadline: clampString(item.deadline, SCHEMA_LIMITS.DATE_MAX),
    details: clampString(item.details, SCHEMA_LIMITS.DETAILS_MAX),
    applyUrl: clampString(item.applyUrl, SCHEMA_LIMITS.URL_MAX),
    postedDate: clampString(item.postedDate, SCHEMA_LIMITS.DATE_MAX),
    isActive: Boolean(item.isActive),
  };

  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.marketUpdates = dbState.marketUpdates.map((m) =>
      m.id === item.id ? { ...m, ...cleanFields } : m
    );
    writeLocalDb(dbState);
    notifyLocalCollection('marketUpdates', dbState);
    return;
  }

  const path = `marketUpdates/${item.id}`;
  try {
    await updateDoc(doc(db, 'marketUpdates', item.id), {
      ...cleanFields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createPlacementRecord(
  record: PlacementRecord,
  uid: string
): Promise<void> {
  const clean: PlacementRecord = {
    id: clampString(record.id, 64),
    studentId: clampString(record.studentId, 32),
    studentName: clampString(record.studentName, SCHEMA_LIMITS.NAME_MAX),
    studentOwnerEmail: clampString(
      record.studentOwnerEmail,
      SCHEMA_LIMITS.EMAIL_MAX
    ).toLowerCase(),
    technology: clampString(record.technology, SCHEMA_LIMITS.TECH_MAX),
    company: clampString(record.company, SCHEMA_LIMITS.COMPANY_MAX),
    roleOffered: clampString(record.roleOffered, SCHEMA_LIMITS.COMPANY_MAX),
    packageLpa: clampNumber(record.packageLpa, 0, 200),
    workLocation: clampString(record.workLocation, SCHEMA_LIMITS.LOCATION_MAX),
    offerDate: clampString(record.offerDate, SCHEMA_LIMITS.DATE_MAX),
    expectedJoiningDate: clampString(record.expectedJoiningDate, SCHEMA_LIMITS.DATE_MAX),
    actualJoiningDate: clampString(record.actualJoiningDate, SCHEMA_LIMITS.DATE_MAX),
    offerStatus: record.offerStatus,
    notes: clampString(record.notes, SCHEMA_LIMITS.SHORT_NOTES_MAX),
  };

  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.placements = [...dbState.placements, { ...clean, createdBy: uid }];
    writeLocalDb(dbState);
    notifyLocalCollection('placements', dbState);
    return;
  }

  const path = `placements/${clean.id}`;
  try {
    await setDoc(doc(db, 'placements', clean.id), {
      ...clean,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePlacementRecord(record: PlacementRecord): Promise<void> {
  const cleanFields = {
    company: clampString(record.company, SCHEMA_LIMITS.COMPANY_MAX),
    roleOffered: clampString(record.roleOffered, SCHEMA_LIMITS.COMPANY_MAX),
    packageLpa: clampNumber(record.packageLpa, 0, 200),
    workLocation: clampString(record.workLocation, SCHEMA_LIMITS.LOCATION_MAX),
    offerDate: clampString(record.offerDate, SCHEMA_LIMITS.DATE_MAX),
    expectedJoiningDate: clampString(record.expectedJoiningDate, SCHEMA_LIMITS.DATE_MAX),
    actualJoiningDate: clampString(record.actualJoiningDate, SCHEMA_LIMITS.DATE_MAX),
    offerStatus: record.offerStatus,
    notes: clampString(record.notes, SCHEMA_LIMITS.SHORT_NOTES_MAX),
  };

  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.placements = dbState.placements.map((p) =>
      p.id === record.id ? { ...p, ...cleanFields } : p
    );
    writeLocalDb(dbState);
    notifyLocalCollection('placements', dbState);
    return;
  }

  const path = `placements/${record.id}`;
  try {
    await updateDoc(doc(db, 'placements', record.id), {
      ...cleanFields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ==================== JOB OPENINGS ====================

export async function createJobOpeningRecord(
  job: JobOpening,
  uid: string
): Promise<void> {
  const clean: JobOpening = {
    id: clampString(job.id, 64),
    companyName: clampString(job.companyName, 120),
    title: clampString(job.title, 160),
    location: clampString(job.location, 80),
    packageLpa: clampNumber(job.packageLpa, 0, 200),
    minReadinessScore: clampNumber(job.minReadinessScore, 0, 100),
    eligibleTechnologies: clampStringList(job.eligibleTechnologies, 15, 80),
    requiredSkills: clampStringList(job.requiredSkills, 25, 60),
    description: clampString(job.description, 1500),
    deadline: clampString(job.deadline, 20),
    status: job.status,
    postedDate: clampString(job.postedDate, 20),
  };

  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.jobOpenings = [
      ...dbState.jobOpenings.filter((j) => j.id !== clean.id),
      { ...clean, createdBy: uid },
    ];
    writeLocalDb(dbState);
    notifyLocalCollection('jobOpenings', dbState);
    return;
  }

  const path = `jobOpenings/${clean.id}`;
  try {
    await setDoc(doc(db, 'jobOpenings', clean.id), {
      ...clean,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateJobOpeningRecord(job: JobOpening): Promise<void> {
  const cleanFields = {
    companyName: clampString(job.companyName, 120),
    title: clampString(job.title, 160),
    location: clampString(job.location, 80),
    packageLpa: clampNumber(job.packageLpa, 0, 200),
    minReadinessScore: clampNumber(job.minReadinessScore, 0, 100),
    eligibleTechnologies: clampStringList(job.eligibleTechnologies, 15, 80),
    requiredSkills: clampStringList(job.requiredSkills, 25, 60),
    description: clampString(job.description, 1500),
    deadline: clampString(job.deadline, 20),
    status: job.status,
  };

  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.jobOpenings = dbState.jobOpenings.map((j) =>
      j.id === job.id ? { ...j, ...cleanFields } : j
    );
    writeLocalDb(dbState);
    notifyLocalCollection('jobOpenings', dbState);
    return;
  }

  const path = `jobOpenings/${job.id}`;
  try {
    await updateDoc(doc(db, 'jobOpenings', job.id), {
      ...cleanFields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ==================== AI RECORDS (RESUME & MOCK INTERVIEW) ====================

export async function createResumeAnalysisRecord(
  record: ResumeAnalysisRecord,
  uid: string
): Promise<void> {
  const clean: ResumeAnalysisRecord = {
    id: clampString(record.id, 64),
    studentId: clampString(record.studentId, 32),
    studentName: clampString(record.studentName, 120),
    fileName: clampString(record.fileName, 160),
    extractedTextPreview: clampString(record.extractedTextPreview, 1500),
    atsScore: clampNumber(record.atsScore, 0, 100),
    qualityScore: clampNumber(record.qualityScore, 0, 100),
    detectedTechnicalSkills: clampStringList(record.detectedTechnicalSkills, 30, 60),
    detectedSoftSkills: clampStringList(record.detectedSoftSkills, 20, 60),
    missingSkills: clampStringList(record.missingSkills, 30, 60),
    grammarFormattingIssues: clampStringList(record.grammarFormattingIssues, 20, 240),
    recommendations: clampStringList(record.recommendations, 20, 300),
    jobComparisonSummary: clampString(record.jobComparisonSummary, 1000),
    analyzedAt: clampString(record.analyzedAt, 40),
  };

  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.resumeAnalyses = [{ ...clean, createdBy: uid }, ...dbState.resumeAnalyses];
    writeLocalDb(dbState);
    notifyLocalCollection('resumeAnalyses', dbState);
    return;
  }

  const path = `resumeAnalyses/${clean.id}`;
  try {
    await setDoc(doc(db, 'resumeAnalyses', clean.id), {
      ...clean,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createMockInterviewRecord(
  record: MockInterviewRecord,
  uid: string
): Promise<void> {
  const clean: MockInterviewRecord = {
    id: clampString(record.id, 64),
    studentId: clampString(record.studentId, 32),
    studentName: clampString(record.studentName, 120),
    track: record.track,
    question: clampString(record.question, 600),
    answer: clampString(record.answer, 2000),
    technicalCorrectness: clampNumber(record.technicalCorrectness, 0, 100),
    conceptUnderstanding: clampNumber(record.conceptUnderstanding, 0, 100),
    completeness: clampNumber(record.completeness, 0, 100),
    clarity: clampNumber(record.clarity, 0, 100),
    overallScore: clampNumber(record.overallScore, 0, 100),
    feedback: clampString(record.feedback, 1500),
    correctExplanation: clampString(record.correctExplanation, 1500),
    suggestedAnswer: clampString(record.suggestedAnswer, 1500),
    createdAtIso: clampString(record.createdAtIso, 40),
  };

  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.mockInterviews = [{ ...clean, createdBy: uid }, ...dbState.mockInterviews];
    writeLocalDb(dbState);
    notifyLocalCollection('mockInterviews', dbState);
    return;
  }

  const path = `mockInterviews/${clean.id}`;
  try {
    await setDoc(doc(db, 'mockInterviews', clean.id), {
      ...clean,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ==================== SETTINGS, PORTFOLIOS, NOTIFICATIONS, AUDIT ====================

export async function saveReadinessWeights(
  weights: ReadinessWeights,
  uid: string
): Promise<void> {
  const clean: ReadinessWeights = {
    id: 'readiness_weights',
    technical: clampNumber(weights.technical, 0, 100),
    communication: clampNumber(weights.communication, 0, 100),
    resume: clampNumber(weights.resume, 0, 100),
    linkedin: clampNumber(weights.linkedin, 0, 100),
    naukri: clampNumber(weights.naukri, 0, 100),
    coding: clampNumber(weights.coding, 0, 100),
    mockInterview: clampNumber(weights.mockInterview, 0, 100),
    activity: clampNumber(weights.activity, 0, 100),
    updatedBy: clampString(weights.updatedBy || 'Admin', 120),
  };

  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.settings = [clean];
    writeLocalDb(dbState);
    notifyLocalCollection('settings', dbState);
    return;
  }

  const path = 'settings/readiness_weights';
  try {
    const snap = await getDoc(doc(db, 'settings', 'readiness_weights'));
    if (snap.exists()) {
      await updateDoc(doc(db, 'settings', 'readiness_weights'), {
        technical: clean.technical,
        communication: clean.communication,
        resume: clean.resume,
        linkedin: clean.linkedin,
        naukri: clean.naukri,
        coding: clean.coding,
        mockInterview: clean.mockInterview,
        activity: clean.activity,
        updatedBy: clean.updatedBy ?? 'Admin',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'settings', 'readiness_weights'), {
        ...clean,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncPublicPortfolio(
  portfolio: PublicPortfolio,
  uid: string
): Promise<void> {
  const slug = clampString(portfolio.id, 64).replace(/[^a-zA-Z0-9_-]/g, '-');
  const clean: PublicPortfolio = {
    id: slug,
    studentId: clampString(portfolio.studentId, 32),
    name: clampString(portfolio.name, 120),
    technology: clampString(portfolio.technology, 80),
    batch: clampString(portfolio.batch, 40),
    education: clampString(portfolio.education, 200),
    skills: clampStringList(portfolio.skills, 30, 50),
    projects: clampString(portfolio.projects, 1500),
    certifications: clampStringList(portfolio.certifications, 20, 80),
    githubUrl: clampString(portfolio.githubUrl, 300),
    linkedinUrl: clampString(portfolio.linkedinUrl, 300),
    resumeUrl: clampString(portfolio.resumeUrl, 300),
    achievements: clampString(portfolio.achievements, 1000),
    placementStatus: portfolio.placementStatus,
    placedCompany: clampString(portfolio.placedCompany, 120),
    readinessScore: clampNumber(portfolio.readinessScore, 0, 100),
    isPublic: Boolean(portfolio.isPublic),
  };

  if (activeMode === 'local') {
    const dbState = readLocalDb();
    const exists = dbState.publicPortfolios.some((p) => p.id === clean.id);
    dbState.publicPortfolios = exists
      ? dbState.publicPortfolios.map((p) => (p.id === clean.id ? { ...p, ...clean } : p))
      : [...dbState.publicPortfolios, { ...clean, createdBy: uid }];
    writeLocalDb(dbState);
    notifyLocalCollection('publicPortfolios', dbState);
    return;
  }

  const path = `publicPortfolios/${clean.id}`;
  try {
    const snap = await getDoc(doc(db, 'publicPortfolios', clean.id));
    if (snap.exists()) {
      const { id: _id, studentId: _sid, ...mutable } = clean;
      await updateDoc(doc(db, 'publicPortfolios', clean.id), {
        ...mutable,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'publicPortfolios', clean.id), {
        ...clean,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getPublicPortfolioBySlug(slug: string): Promise<PublicPortfolio | null> {
  const cleanSlug = clampString(slug, 64);
  if (!cleanSlug || !/^[a-zA-Z0-9_-]+$/.test(cleanSlug)) return null;

  try {
    const snap = await getDoc(doc(db, 'publicPortfolios', cleanSlug));
    if (snap.exists()) {
      const data = snap.data() as PublicPortfolio;
      return data.isPublic ? data : null;
    }
  } catch {
    // Fall back to local storage lookup if Firestore read fails
  }

  const local = readLocalDb().publicPortfolios.find(
    (p) => p.id === cleanSlug && p.isPublic
  );
  return local ?? null;
}

export async function createNotificationRecord(
  item: NotificationItem,
  uid: string
): Promise<void> {
  const clean: NotificationItem = {
    id: clampString(item.id, 64),
    targetRole: item.targetRole,
    targetStudentId: clampString(item.targetStudentId, 32),
    category: item.category,
    title: clampString(item.title, 160),
    message: clampString(item.message, 800),
    isRead: Boolean(item.isRead),
    createdAtIso: clampString(item.createdAtIso || new Date().toISOString(), 40),
  };

  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.notifications = [{ ...clean, createdBy: uid }, ...dbState.notifications];
    writeLocalDb(dbState);
    notifyLocalCollection('notifications', dbState);
    return;
  }

  const path = `notifications/${clean.id}`;
  try {
    await setDoc(doc(db, 'notifications', clean.id), {
      ...clean,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking notification error
  }
}

export async function markNotificationRead(id: string, isRead = true): Promise<void> {
  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.notifications = dbState.notifications.map((n) =>
      n.id === id ? { ...n, isRead } : n
    );
    writeLocalDb(dbState);
    notifyLocalCollection('notifications', dbState);
    return;
  }

  try {
    await updateDoc(doc(db, 'notifications', id), {
      isRead,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Ignore permission or missing doc errors
  }
}

export async function markAllNotificationsRead(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  if (activeMode === 'local') {
    const idSet = new Set(ids);
    const dbState = readLocalDb();
    dbState.notifications = dbState.notifications.map((n) =>
      idSet.has(n.id) ? { ...n, isRead: true } : n
    );
    writeLocalDb(dbState);
    notifyLocalCollection('notifications', dbState);
    return;
  }

  try {
    const batch = writeBatch(db);
    for (const id of ids.slice(0, 50)) {
      batch.update(doc(db, 'notifications', id), {
        isRead: true,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch {
    // Ignore batch notification errors
  }
}

export async function createAuditLogEntry(
  entry: AuditLogEntry,
  uid: string
): Promise<void> {
  const clean: AuditLogEntry = {
    id: clampString(entry.id, 64),
    actorRole: entry.actorRole,
    actorId: clampString(entry.actorId, 120),
    action: clampString(entry.action, 120),
    targetType: clampString(entry.targetType, 60),
    targetId: clampString(entry.targetId, 64),
    details: clampString(entry.details, 800),
    timestampIso: clampString(entry.timestampIso || new Date().toISOString(), 40),
  };

  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.auditLogs = [{ ...clean, createdBy: uid }, ...dbState.auditLogs].slice(0, 200);
    writeLocalDb(dbState);
    notifyLocalCollection('auditLogs', dbState);
    return;
  }

  try {
    await setDoc(doc(db, 'auditLogs', clean.id), {
      ...clean,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking audit log write
  }
}

export async function seedCollectionBatch(
  uid: string,
  payload: {
    students: Student[];
    improvements: ImprovementItem[];
    activities: JobSearchActivity[];
    applications: JobApplication[];
    interviews: InterviewRecord[];
    marketUpdates: MarketUpdate[];
    placements: PlacementRecord[];
    jobOpenings?: JobOpening[];
    resumeAnalyses?: ResumeAnalysisRecord[];
    mockInterviews?: MockInterviewRecord[];
    notifications?: NotificationItem[];
  }
): Promise<void> {
  const jobOpenings = payload.jobOpenings ?? SEED_JOB_OPENINGS;
  const resumeAnalyses = payload.resumeAnalyses ?? SEED_RESUME_ANALYSES;
  const mockInterviews = payload.mockInterviews ?? SEED_MOCK_INTERVIEWS;
  const notifications = payload.notifications ?? SEED_NOTIFICATIONS;
  const portfolios = buildInitialPortfolios();

  if (activeMode === 'local') {
    const nextState: LocalDatabaseState = {
      students: payload.students.map((s) => ({ ...sanitizeStudentPayload(s), createdBy: uid })),
      improvements: payload.improvements.map((i) => ({ ...i, createdBy: uid })),
      activities: payload.activities.map((a) => ({ ...a, createdBy: uid })),
      applications: payload.applications.map((a) => ({ ...a, createdBy: uid })),
      interviews: payload.interviews.map((i) => ({ ...i, createdBy: uid })),
      marketUpdates: payload.marketUpdates.map((m) => ({ ...m, createdBy: uid })),
      placements: payload.placements.map((p) => ({ ...p, createdBy: uid })),
      jobOpenings: jobOpenings.map((j) => ({ ...j, createdBy: uid })),
      resumeAnalyses: resumeAnalyses.map((r) => ({ ...r, createdBy: uid })),
      mockInterviews: mockInterviews.map((m) => ({ ...m, createdBy: uid })),
      settings: [{ ...DEFAULT_READINESS_WEIGHTS, createdBy: uid }],
      publicPortfolios: portfolios.map((p) => ({ ...p, createdBy: uid })),
      notifications: notifications.map((n) => ({ ...n, createdBy: uid })),
      auditLogs: [],
    };
    writeLocalDb(nextState);
    (Object.keys(localListeners) as CollectionKey[]).forEach((key) => {
      notifyLocalCollection(key, nextState);
    });
    return;
  }

  try {
    const batch = writeBatch(db);

    for (const s of payload.students) {
      const clean = sanitizeStudentPayload(s);
      batch.set(doc(db, 'students', clean.id), {
        ...clean,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const item of payload.improvements) {
      batch.set(doc(db, 'improvements', item.id), {
        ...item,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const act of payload.activities) {
      batch.set(doc(db, 'activities', act.id), {
        ...act,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const app of payload.applications) {
      batch.set(doc(db, 'applications', app.id), {
        ...app,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const iv of payload.interviews) {
      batch.set(doc(db, 'interviews', iv.id), {
        ...iv,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const mu of payload.marketUpdates) {
      batch.set(doc(db, 'marketUpdates', mu.id), {
        ...mu,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const pl of payload.placements) {
      batch.set(doc(db, 'placements', pl.id), {
        ...pl,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const job of jobOpenings) {
      batch.set(doc(db, 'jobOpenings', job.id), {
        ...job,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const res of resumeAnalyses) {
      batch.set(doc(db, 'resumeAnalyses', res.id), {
        ...res,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const mock of mockInterviews) {
      batch.set(doc(db, 'mockInterviews', mock.id), {
        ...mock,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'settings', 'readiness_weights'), {
      ...DEFAULT_READINESS_WEIGHTS,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const pf of portfolios) {
      batch.set(doc(db, 'publicPortfolios', pf.id), {
        ...pf,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const nt of notifications) {
      batch.set(doc(db, 'notifications', nt.id), {
        ...nt,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
  }
}

// ==================== RBAC DIRECTORY (ADMIN) ====================

export function subscribeRoleAssignments(
  onData: (items: RoleAssignment[]) => void
): () => void {
  if (activeMode === 'local') {
    onData([]);
    return () => {};
  }
  const q = query(collection(db, 'roleAssignments'), limit(150));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => d.data() as RoleAssignment)),
    () => onData([])
  );
}

export function subscribeUsersDirectory(
  onData: (items: UserAccount[]) => void
): () => void {
  if (activeMode === 'local') {
    onData([]);
    return () => {};
  }
  const q = query(collection(db, 'users'), limit(150));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => d.data() as UserAccount)),
    () => onData([])
  );
}

export async function saveRoleAssignment(
  assignment: Omit<RoleAssignment, 'id'>,
  uid: string
): Promise<void> {
  const email = clampString(assignment.email, 160).toLowerCase();
  const id = emailToAssignmentId(email);
  const payload: Record<string, unknown> = {
    id,
    email,
    displayName: clampString(assignment.displayName || email, 120) || email,
    role: assignment.role,
    createdBy: uid,
    updatedAt: serverTimestamp(),
  };
  if (assignment.role === 'Placement Executive' && assignment.executiveName) {
    payload.executiveName = clampString(assignment.executiveName, 100);
  }
  if (assignment.role === 'Student' && assignment.linkedStudentId) {
    payload.linkedStudentId = clampString(assignment.linkedStudentId, 32);
  }

  if (activeMode === 'local') {
    throw new Error('Sign in with Google (Admin) to manage live Firestore RBAC accounts.');
  }

  const path = `roleAssignments/${id}`;
  try {
    const existingSnap = await getDoc(doc(db, 'roleAssignments', id));
    if (existingSnap.exists()) {
      const updatePayload: Record<string, unknown> = {
        displayName: payload.displayName,
        role: payload.role,
        updatedAt: serverTimestamp(),
      };
      if (payload.executiveName !== undefined) updatePayload.executiveName = payload.executiveName;
      if (payload.linkedStudentId !== undefined) updatePayload.linkedStudentId = payload.linkedStudentId;
      await updateDoc(doc(db, 'roleAssignments', id), updatePayload);
    } else {
      await setDoc(doc(db, 'roleAssignments', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteRoleAssignment(id: string): Promise<void> {
  if (activeMode === 'local') return;
  const path = `roleAssignments/${id}`;
  try {
    await deleteDoc(doc(db, 'roleAssignments', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateUserAccountRole(account: UserAccount): Promise<void> {
  if (activeMode === 'local') return;
  const path = `users/${account.uid}`;
  try {
    const patch: Record<string, unknown> = {
      displayName: clampString(account.displayName, 120),
      role: account.role,
      updatedAt: serverTimestamp(),
    };
    if (account.executiveName !== undefined) {
      patch.executiveName = clampString(account.executiveName, 100);
    }
    if (account.linkedStudentId !== undefined) {
      patch.linkedStudentId = clampString(account.linkedStudentId, 32);
    }
    await updateDoc(doc(db, 'users', account.uid), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
