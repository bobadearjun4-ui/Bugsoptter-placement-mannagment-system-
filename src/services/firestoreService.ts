import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  limit,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  ImprovementItem,
  InterviewRecord,
  JobApplication,
  JobSearchActivity,
  MarketUpdate,
  PlacementRecord,
  SCHEMA_LIMITS,
  Student,
} from '../types/placement';
import {
  SEED_ACTIVITIES,
  SEED_APPLICATIONS,
  SEED_IMPROVEMENTS,
  SEED_INTERVIEWS,
  SEED_MARKET_UPDATES,
  SEED_PLACEMENTS,
  SEED_STUDENTS,
} from '../data/seedData';

export type PersistenceMode = 'firestore' | 'local';

type CollectionKey =
  | 'students'
  | 'improvements'
  | 'activities'
  | 'applications'
  | 'interviews'
  | 'marketUpdates'
  | 'placements';

interface LocalDatabaseState {
  students: Student[];
  improvements: ImprovementItem[];
  activities: JobSearchActivity[];
  applications: JobApplication[];
  interviews: InterviewRecord[];
  marketUpdates: MarketUpdate[];
  placements: PlacementRecord[];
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
};

function createInitialLocalState(): LocalDatabaseState {
  return {
    students: [...SEED_STUDENTS],
    improvements: [...SEED_IMPROVEMENTS],
    activities: [...SEED_ACTIVITIES],
    applications: [...SEED_APPLICATIONS],
    interviews: [...SEED_INTERVIEWS],
    marketUpdates: [...SEED_MARKET_UPDATES],
    placements: [...SEED_PLACEMENTS],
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
              return {
                ...st,
                loginId: st.loginId ?? seedMatch?.loginId ?? st.id,
                loginPassword: st.loginPassword ?? seedMatch?.loginPassword ?? '',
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

export async function initPasswordlessSession(): Promise<{
  mode: PersistenceMode;
  uid: string;
}> {
  try {
    const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
    activeMode = 'firestore';
    return { mode: 'firestore', uid: user.uid };
  } catch {
    activeMode = 'local';
    readLocalDb();
    return { mode: 'local', uid: 'local-workspace' };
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

export function subscribeCollection<T extends { id: string }>(
  collectionName: CollectionKey,
  onData: (items: T[]) => void
): () => void {
  if (activeMode === 'local') {
    const current = readLocalDb()[collectionName] as unknown as T[];
    onData([...current]);
    localListeners[collectionName].add(onData as (items: any[]) => void);
    return () => {
      localListeners[collectionName].delete(onData as (items: any[]) => void);
    };
  }

  const colRef = collection(db, collectionName);
  const q = query(colRef, limit(200));

  return onSnapshot(
    q,
    (snapshot) => {
      const records = snapshot.docs.map((d) => d.data() as T);
      onData(records);
    },
    () => {
      activeMode = 'local';
      const current = readLocalDb()[collectionName] as unknown as T[];
      onData([...current]);
      localListeners[collectionName].add(onData as (items: any[]) => void);
    }
  );
}

function sanitizeStudentPayload(student: Student): Student {
  const cleanEmail = clampString(student.email, SCHEMA_LIMITS.EMAIL_MAX).toLowerCase();
  return {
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
    loginPassword: clampString(student.loginPassword, 64),
  };
}

export async function createStudentRecord(student: Student, uid: string): Promise<void> {
  const clean = sanitizeStudentPayload(student);
  if (activeMode === 'local') {
    const dbState = readLocalDb();
    dbState.students = [...dbState.students.filter((s) => s.id !== clean.id), { ...clean, createdBy: uid }];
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
    studentOwnerEmail: clampString(item.studentOwnerEmail, SCHEMA_LIMITS.EMAIL_MAX).toLowerCase(),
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
  }
): Promise<void> {
  if (activeMode === 'local') {
    const nextState: LocalDatabaseState = {
      students: payload.students.map((s) => ({ ...sanitizeStudentPayload(s), createdBy: uid })),
      improvements: payload.improvements.map((i) => ({ ...i, createdBy: uid })),
      activities: payload.activities.map((a) => ({ ...a, createdBy: uid })),
      applications: payload.applications.map((a) => ({ ...a, createdBy: uid })),
      interviews: payload.interviews.map((i) => ({ ...i, createdBy: uid })),
      marketUpdates: payload.marketUpdates.map((m) => ({ ...m, createdBy: uid })),
      placements: payload.placements.map((p) => ({ ...p, createdBy: uid })),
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

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
  }
}
