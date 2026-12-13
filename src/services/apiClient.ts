import type {
  JobOpening,
  MockInterviewTrack,
  Student,
  UserRole,
} from '../types/placement';

// Held strictly in JS memory (never written to localStorage or sessionStorage)
let authBearerToken: string | null = null;

export function setAuthBearerToken(token: string | null): void {
  authBearerToken = token;
}

export function getAuthBearerToken(): string | null {
  return authBearerToken;
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (authBearerToken) {
    headers.set('Authorization', `Bearer ${authBearerToken}`);
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof payload?.error === 'string'
        ? payload.error
        : `Request failed with status ${response.status}`
    );
  }
  return payload as T;
}

export async function fetchServerAuthStatus(): Promise<{
  adminPasscodeRequired: boolean;
  geminiConfigured: boolean;
}> {
  return apiRequest('/api/auth/status');
}

export async function staffLoginApi(params: {
  role: 'Admin' | 'Placement Executive';
  passcode?: string;
  firebaseIdToken?: string;
  executiveName?: string;
}): Promise<{
  token: string;
  role: UserRole;
  actorId: string;
  executiveName?: string;
}> {
  const res = await apiRequest<{
    token: string;
    role: UserRole;
    actorId: string;
    executiveName?: string;
  }>('/api/auth/staff-login', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  setAuthBearerToken(res.token);
  return res;
}

export async function firebaseSessionApi(firebaseIdToken: string): Promise<{
  token: string;
  role: UserRole;
  actorId: string;
  executiveName?: string;
  linkedStudentId?: string;
}> {
  const res = await apiRequest<{
    token: string;
    role: UserRole;
    actorId: string;
    executiveName?: string;
    linkedStudentId?: string;
  }>('/api/auth/firebase-session', {
    method: 'POST',
    body: JSON.stringify({ firebaseIdToken }),
  });
  setAuthBearerToken(res.token);
  return res;
}

export async function updateAdminPasscodeApi(passcode: string): Promise<{
  ok: boolean;
  adminPasscodeRequired: boolean;
}> {
  return apiRequest('/api/auth/admin-passcode', {
    method: 'POST',
    body: JSON.stringify({ passcode }),
  });
}

export async function setStudentCredentialsApi(params: {
  studentId: string;
  loginId: string;
  password: string;
}): Promise<{ ok: boolean; studentId: string; loginId: string }> {
  return apiRequest('/api/auth/student-credentials', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function studentLoginApi(params: {
  loginId: string;
  password: string;
}): Promise<{ token: string; role: 'Student'; studentId: string; loginId: string }> {
  const res = await apiRequest<{
    token: string;
    role: 'Student';
    studentId: string;
    loginId: string;
  }>('/api/auth/student-login', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  setAuthBearerToken(res.token);
  return res;
}

export async function logServerAuditApi(params: {
  action: string;
  targetType: string;
  targetId: string;
  details: string;
}): Promise<void> {
  if (!authBearerToken) return;
  try {
    await apiRequest('/api/audit-logs', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  } catch {
    // Non-blocking audit call
  }
}

export interface ResumeAnalyzeResponse {
  extractedTextPreview: string;
  atsScore: number;
  qualityScore: number;
  detectedTechnicalSkills: string[];
  detectedSoftSkills: string[];
  missingSkills: string[];
  grammarFormattingIssues: string[];
  recommendations: string[];
  jobComparisonSummary: string;
}

export async function analyzeResumeApi(params: {
  studentId: string;
  studentName: string;
  studentTechnology: string;
  fileName: string;
  pdfBase64?: string;
  resumeText?: string;
  targetJobDescription?: string;
}): Promise<ResumeAnalyzeResponse> {
  return apiRequest('/api/ai/resume-analyze', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export interface JobMatchItem {
  jobId: string;
  matchScore: number;
  eligibilityStatus: string;
  matchingSkills: string[];
  missingSkills: string[];
  reasons: string[];
  preparationSteps: string[];
}

export async function matchJobsApi(params: {
  student: Student & { readinessScore?: number };
  jobs: JobOpening[];
}): Promise<{ matches: JobMatchItem[] }> {
  return apiRequest('/api/ai/job-match', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function generateMockQuestionApi(params: {
  track: MockInterviewTrack;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  previousQuestions: string[];
}): Promise<{ question: string; focusAreas: string[]; difficulty: string }> {
  return apiRequest('/api/ai/mock-interview/question', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export interface MockEvalResponse {
  technicalCorrectness: number;
  conceptUnderstanding: number;
  completeness: number;
  clarity: number;
  overallScore: number;
  feedback: string;
  correctExplanation: string;
  suggestedAnswer: string;
}

export async function evaluateMockAnswerApi(params: {
  studentId: string;
  track: MockInterviewTrack;
  question: string;
  answer: string;
}): Promise<MockEvalResponse> {
  return apiRequest('/api/ai/mock-interview/evaluate', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export interface SkillGapResponse {
  summary: string;
  skillsComparison: {
    skill: string;
    currentLevel: number;
    requiredLevel: number;
    gap: number;
    priority: string;
    learningResource: string;
    practiceTask: string;
  }[];
  roadmap30Days: string[];
  roadmap60Days: string[];
}

export async function analyzeSkillGapApi(params: {
  student: Student;
  targetRole: string;
}): Promise<SkillGapResponse> {
  return apiRequest('/api/ai/skill-gap', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function chatCareerMentorApi(params: {
  student: Student;
  message: string;
  history: { role: 'user' | 'assistant'; text: string }[];
  openJobs: { title: string; companyName: string; requiredSkills: string[]; packageLpa: number }[];
}): Promise<{ reply: string }> {
  return apiRequest('/api/ai/career-mentor', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}
