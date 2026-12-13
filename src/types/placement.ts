export type UserRole = 'Admin' | 'Placement Executive' | 'Student';

export type JobSearchStatus = 'Active' | 'Inactive';

export type ReviewStatus = 'Pending' | 'In Review' | 'Needs Revision' | 'Approved';

export const REVIEW_STATUSES: ReviewStatus[] = [
  'Pending',
  'In Review',
  'Needs Revision',
  'Approved',
];

export const PLACEMENT_STAGES = [
  'Course Completed',
  'Placement Pool',
  'Resume Review',
  'LinkedIn Review',
  'Naukri Review',
  'Improvement Suggestions',
  'Job Applications',
  'Interview Calls',
  'Offer Received',
  'Placed',
  'Joined',
] as const;

export type PlacementStage = (typeof PLACEMENT_STAGES)[number];

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  executiveName?: string;
  linkedStudentId?: string;
}

export interface RoleAssignment {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  executiveName?: string;
  linkedStudentId?: string;
  createdBy?: string;
}

export function emailToAssignmentId(email: string): string {
  return email
    .trim()
    .toLowerCase()
    .replace(/_/g, '_u_')
    .replace(/-/g, '_h_')
    .replace(/@/g, '_a_')
    .replace(/\./g, '_d_')
    .replace(/\+/g, '_p_')
    .replace(/[^a-z0-9_-]/g, '_x_')
    .slice(0, 128);
}

export interface Student {
  id: string;
  name: string;
  phone: string;
  email: string;
  ownerEmail: string;
  technology: string;
  batch: string;
  courseCompletionDate: string;
  assignedExecutive: string;
  jobSearchStatus: JobSearchStatus;
  stage: PlacementStage;
  notes: string;
  technicalScore: number;
  communicationScore: number;
  resumeStatus: ReviewStatus;
  resumeScore: number;
  resumeUrl: string;
  resumeNotes: string;
  linkedinStatus: ReviewStatus;
  linkedinScore: number;
  linkedinUrl: string;
  linkedinNotes: string;
  naukriStatus: ReviewStatus;
  naukriCompleteness: number;
  naukriUrl: string;
  naukriNotes: string;
  loginId?: string;
  hasCredentials?: boolean;
  // Extended career intelligence & digital portfolio fields
  education?: string;
  skills?: string[];
  projects?: string;
  certifications?: string[];
  githubUrl?: string;
  achievements?: string;
  codingAssessmentScore?: number;
  mockInterviewScore?: number;
  atsScore?: number;
  portfolioPublic?: boolean;
  portfolioSlug?: string;
  createdBy?: string;
}

export type ImprovementCategory =
  | 'Technical Skills'
  | 'Resume'
  | 'Communication'
  | 'Mock Interview'
  | 'LinkedIn / Naukri'
  | 'DSA / Coding';

export const IMPROVEMENT_CATEGORIES: ImprovementCategory[] = [
  'Technical Skills',
  'Resume',
  'Communication',
  'Mock Interview',
  'LinkedIn / Naukri',
  'DSA / Coding',
];

export type PriorityLevel = 'High' | 'Medium' | 'Low';
export type ImprovementStatus = 'Open' | 'In Progress' | 'Resolved';

export interface ImprovementItem {
  id: string;
  studentId: string;
  studentName: string;
  studentOwnerEmail: string;
  category: ImprovementCategory;
  priority: PriorityLevel;
  title: string;
  actionPlan: string;
  targetDate: string;
  status: ImprovementStatus;
  assignedBy: string;
  createdBy?: string;
}

export type ActivityPlatform =
  | 'Naukri'
  | 'LinkedIn'
  | 'Indeed'
  | 'Company Portal'
  | 'Referral';

export const ACTIVITY_PLATFORMS: ActivityPlatform[] = [
  'Naukri',
  'LinkedIn',
  'Indeed',
  'Company Portal',
  'Referral',
];

export interface JobSearchActivity {
  id: string;
  studentId: string;
  studentName: string;
  studentOwnerEmail: string;
  date: string;
  platform: ActivityPlatform;
  applicationsSent: number;
  outreachCount: number;
  assessmentsCompleted: number;
  hoursSpent: number;
  notes: string;
  createdBy?: string;
}

export type ApplicationSource =
  | 'Naukri'
  | 'LinkedIn'
  | 'Institute Drive'
  | 'Referral'
  | 'Company Portal';

export const APPLICATION_SOURCES: ApplicationSource[] = [
  'Naukri',
  'LinkedIn',
  'Institute Drive',
  'Referral',
  'Company Portal',
];

export type ApplicationStatus =
  | 'Applied'
  | 'Shortlisted'
  | 'Assessment'
  | 'Interviewing'
  | 'Rejected'
  | 'Offer';

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'Applied',
  'Shortlisted',
  'Assessment',
  'Interviewing',
  'Rejected',
  'Offer',
];

export interface JobApplication {
  id: string;
  studentId: string;
  studentName: string;
  studentOwnerEmail: string;
  company: string;
  roleTitle: string;
  location: string;
  packageLpa: number;
  source: ApplicationSource;
  appliedDate: string;
  status: ApplicationStatus;
  followUpDate: string;
  notes: string;
  createdBy?: string;
}

export type InterviewRound =
  | 'HR Screening'
  | 'Technical Round 1'
  | 'Technical Round 2'
  | 'Managerial'
  | 'Final HR';

export const INTERVIEW_ROUNDS: InterviewRound[] = [
  'HR Screening',
  'Technical Round 1',
  'Technical Round 2',
  'Managerial',
  'Final HR',
];

export type InterviewMode = 'Virtual' | 'In-Person' | 'Phone';
export type InterviewOutcome = 'Scheduled' | 'Cleared' | 'Rejected' | 'On Hold';

export const INTERVIEW_MODES: InterviewMode[] = ['Virtual', 'In-Person', 'Phone'];
export const INTERVIEW_OUTCOMES: InterviewOutcome[] = [
  'Scheduled',
  'Cleared',
  'Rejected',
  'On Hold',
];

export interface InterviewRecord {
  id: string;
  studentId: string;
  studentName: string;
  studentOwnerEmail: string;
  company: string;
  roleTitle: string;
  round: InterviewRound;
  interviewDate: string;
  interviewTime: string;
  mode: InterviewMode;
  outcome: InterviewOutcome;
  feedback: string;
  createdBy?: string;
}

export type MarketUpdateType =
  | 'Hiring Drive'
  | 'Walk-In'
  | 'Market Insight'
  | 'Skill Alert';

export const MARKET_UPDATE_TYPES: MarketUpdateType[] = [
  'Hiring Drive',
  'Walk-In',
  'Market Insight',
  'Skill Alert',
];

export interface MarketUpdate {
  id: string;
  title: string;
  company: string;
  updateType: MarketUpdateType;
  targetTechnology: string;
  location: string;
  packageRange: string;
  deadline: string;
  details: string;
  applyUrl: string;
  postedDate: string;
  isActive: boolean;
  createdBy?: string;
}

export type OfferStatus = 'Offer Received' | 'Offer Accepted' | 'Joined' | 'Declined';

export const OFFER_STATUSES: OfferStatus[] = [
  'Offer Received',
  'Offer Accepted',
  'Joined',
  'Declined',
];

export interface PlacementRecord {
  id: string;
  studentId: string;
  studentName: string;
  studentOwnerEmail: string;
  technology: string;
  company: string;
  roleOffered: string;
  packageLpa: number;
  workLocation: string;
  offerDate: string;
  expectedJoiningDate: string;
  actualJoiningDate: string;
  offerStatus: OfferStatus;
  notes: string;
  createdBy?: string;
}

export type JobOpeningStatus = 'Open' | 'Paused' | 'Closed';

export interface JobOpening {
  id: string;
  recruiterId?: string;
  companyName: string;
  title: string;
  location: string;
  packageLpa: number;
  minReadinessScore: number;
  eligibleTechnologies: string[];
  requiredSkills: string[];
  description: string;
  deadline: string;
  status: JobOpeningStatus;
  postedDate: string;
  createdBy?: string;
}

// AI Resume Analyzer
export interface ResumeAnalysisRecord {
  id: string;
  studentId: string;
  studentName: string;
  fileName: string;
  extractedTextPreview: string;
  atsScore: number;
  qualityScore: number;
  detectedTechnicalSkills: string[];
  detectedSoftSkills: string[];
  missingSkills: string[];
  grammarFormattingIssues: string[];
  recommendations: string[];
  jobComparisonSummary: string;
  analyzedAt: string;
  createdBy?: string;
}

// AI Mock Interview
export type MockInterviewTrack =
  | 'Python'
  | 'SQL'
  | 'Java'
  | 'Data Engineering'
  | 'Data Analyst'
  | 'HR Interview'
  | 'Communication Practice';

export const MOCK_INTERVIEW_TRACKS: MockInterviewTrack[] = [
  'Python',
  'SQL',
  'Java',
  'Data Engineering',
  'Data Analyst',
  'HR Interview',
  'Communication Practice',
];

export interface MockInterviewRecord {
  id: string;
  studentId: string;
  studentName: string;
  track: MockInterviewTrack;
  question: string;
  answer: string;
  technicalCorrectness: number;
  conceptUnderstanding: number;
  completeness: number;
  clarity: number;
  overallScore: number;
  feedback: string;
  correctExplanation: string;
  suggestedAnswer: string;
  createdAtIso: string;
  createdBy?: string;
}

// Configurable Readiness Score Formula
export interface ReadinessWeights {
  id: string;
  technical: number;
  communication: number;
  resume: number;
  linkedin: number;
  naukri: number;
  coding: number;
  mockInterview: number;
  activity: number;
  updatedBy?: string;
  createdBy?: string;
}

export const DEFAULT_READINESS_WEIGHTS: ReadinessWeights = {
  id: 'readiness_weights',
  technical: 20,
  communication: 15,
  resume: 15,
  linkedin: 10,
  naukri: 10,
  coding: 10,
  mockInterview: 10,
  activity: 10,
};

export interface ReadinessBreakdown {
  overall: number;
  categories: {
    key: keyof Omit<ReadinessWeights, 'id' | 'updatedBy' | 'createdBy'>;
    label: string;
    score: number;
    weight: number;
  }[];
  strengths: string[];
  weaknesses: string[];
  nextActions: string[];
}

// Public Digital Portfolio
export interface PublicPortfolio {
  id: string; // slug
  studentId: string;
  name: string;
  technology: string;
  batch: string;
  education: string;
  skills: string[];
  projects: string;
  certifications: string[];
  githubUrl: string;
  linkedinUrl: string;
  resumeUrl: string;
  achievements: string;
  placementStatus: PlacementStage;
  placedCompany: string;
  readinessScore: number;
  isPublic: boolean;
  createdBy?: string;
}

// Notifications
export type NotificationCategory =
  | 'New Job'
  | 'Interview'
  | 'Deadline'
  | 'Resume Review'
  | 'Improvement'
  | 'Offer'
  | 'Announcement';

export interface NotificationItem {
  id: string;
  targetRole: 'ALL' | UserRole;
  targetStudentId: string;
  category: NotificationCategory;
  title: string;
  message: string;
  isRead: boolean;
  createdAtIso: string;
  createdBy?: string;
}

// Security Audit Logs
export interface AuditLogEntry {
  id: string;
  actorRole: UserRole | 'System';
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  timestampIso: string;
  createdBy?: string;
}

export interface ModuleItem {
  id: number;
  slug: string;
  name: string;
  group: 'core' | 'ai' | 'governance';
  implemented: boolean;
}

export const MODULES: ModuleItem[] = [
  { id: 1, slug: 'placement-pool', name: 'Student Placement Pool', group: 'core', implemented: true },
  { id: 2, slug: 'resume-review', name: 'Resume Review', group: 'core', implemented: true },
  { id: 3, slug: 'linkedin-review', name: 'LinkedIn Review', group: 'core', implemented: true },
  { id: 4, slug: 'naukri-review', name: 'Naukri Review', group: 'core', implemented: true },
  { id: 5, slug: 'improvement-tracker', name: 'Improvement Tracker', group: 'core', implemented: true },
  { id: 6, slug: 'candidate-ranking', name: 'Readiness & Ranking', group: 'core', implemented: true },
  { id: 7, slug: 'job-search-activity', name: 'Job Search Activity', group: 'core', implemented: true },
  { id: 8, slug: 'job-application-tracker', name: 'Job Application Tracker', group: 'core', implemented: true },
  { id: 9, slug: 'interview-tracker', name: 'Interview Tracker', group: 'core', implemented: true },
  { id: 10, slug: 'job-market-updates', name: 'Job & Market Updates', group: 'core', implemented: true },
  { id: 11, slug: 'placement-tracker', name: 'Placement Tracker', group: 'core', implemented: true },
  { id: 12, slug: 'dashboard-reports', name: 'Analytics & Reports', group: 'core', implemented: true },
  { id: 13, slug: 'ai-resume-analyzer', name: 'AI Resume Analyzer', group: 'ai', implemented: true },
  { id: 14, slug: 'ai-job-matching', name: 'AI Job Matching', group: 'ai', implemented: true },
  { id: 15, slug: 'ai-mock-interview', name: 'AI Mock Interview', group: 'ai', implemented: true },
  { id: 16, slug: 'skill-gap-analysis', name: 'Skill Gap Analysis', group: 'ai', implemented: true },
  { id: 17, slug: 'ai-career-mentor', name: 'AI Career Mentor', group: 'ai', implemented: true },
  { id: 18, slug: 'digital-portfolio', name: 'Digital Portfolio', group: 'core', implemented: true },
  { id: 19, slug: 'governance-security', name: 'Rules, Readiness & Logs', group: 'governance', implemented: true },
];

export const DEFAULT_TECHNOLOGIES = [
  'Full Stack Java',
  'MERN Stack',
  'Python & Django',
  'Software Testing / QA',
  'Data Analytics',
  'Data Engineering',
  'React & Frontend',
  'DevOps & Cloud',
];

export const DEFAULT_EXECUTIVES = [
  'Priya Nair',
  'Vikram Deshmukh',
  'Sneha Kulkarni',
  'Rohan Mehta',
];

export const SCHEMA_LIMITS = {
  NAME_MAX: 120,
  PHONE_MAX: 30,
  EMAIL_MAX: 160,
  TECH_MAX: 80,
  BATCH_MAX: 40,
  DATE_MAX: 20,
  EXEC_MAX: 100,
  NOTES_MAX: 1500,
  SHORT_NOTES_MAX: 800,
  URL_MAX: 300,
  TITLE_MAX: 160,
  COMPANY_MAX: 120,
  LOCATION_MAX: 80,
  ACTION_PLAN_MAX: 1000,
  FEEDBACK_MAX: 1000,
  DETAILS_MAX: 1500,
} as const;

export function generateNextStudentId(students: Student[]): string {
  let maxNumber = 1000;
  for (const student of students) {
    const match = /^BS(\d+)$/i.exec(student.id.trim());
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed > maxNumber) {
        maxNumber = parsed;
      }
    }
  }
  return `BS${maxNumber + 1}`;
}

export function generateRecordId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${rand}`;
}

export function getStageIndex(stage: PlacementStage): number {
  const index = PLACEMENT_STAGES.indexOf(stage);
  return index === -1 ? 0 : index;
}

export function computeStudentReadiness(
  student: Student,
  activities: JobSearchActivity[],
  applications: JobApplication[],
  mockInterviews: MockInterviewRecord[],
  weights: ReadinessWeights = DEFAULT_READINESS_WEIGHTS
): ReadinessBreakdown {
  const studentLogs = activities.filter((a) => a.studentId === student.id);
  const sentCount = studentLogs.reduce((sum, l) => sum + l.applicationsSent, 0);
  const assessmentsCount = studentLogs.reduce((sum, l) => sum + l.assessmentsCompleted, 0);
  const studentApps = applications.filter((a) => a.studentId === student.id).length;

  const activityScore = Math.min(100, sentCount * 4 + studentApps * 18 + assessmentsCount * 8);
  const studentMocks = mockInterviews.filter((m) => m.studentId === student.id);
  const mockAvg =
    studentMocks.length > 0
      ? Math.round(
          studentMocks.reduce((s, m) => s + m.overallScore, 0) / studentMocks.length
        )
      : student.mockInterviewScore ?? Math.round((student.technicalScore + student.communicationScore) / 2);

  const codingScore =
    student.codingAssessmentScore ?? Math.min(100, Math.round(student.technicalScore * 0.92));

  const resumeComposite = student.atsScore
    ? Math.round((student.resumeScore + student.atsScore) / 2)
    : student.resumeScore;

  const totalWeight = Math.max(
    1,
    weights.technical +
      weights.communication +
      weights.resume +
      weights.linkedin +
      weights.naukri +
      weights.coding +
      weights.mockInterview +
      weights.activity
  );

  const categories: ReadinessBreakdown['categories'] = [
    { key: 'technical', label: 'Technical Skills', score: student.technicalScore, weight: weights.technical },
    { key: 'communication', label: 'Communication', score: student.communicationScore, weight: weights.communication },
    { key: 'resume', label: 'Resume Quality', score: resumeComposite, weight: weights.resume },
    { key: 'linkedin', label: 'LinkedIn Profile', score: student.linkedinScore, weight: weights.linkedin },
    { key: 'naukri', label: 'Naukri Profile', score: student.naukriCompleteness, weight: weights.naukri },
    { key: 'coding', label: 'Coding Assessment', score: codingScore, weight: weights.coding },
    { key: 'mockInterview', label: 'Mock Interview', score: mockAvg, weight: weights.mockInterview },
    { key: 'activity', label: 'Job Search Activity', score: activityScore, weight: weights.activity },
  ];

  const overall = Math.round(
    categories.reduce((acc, c) => acc + c.score * (c.weight / totalWeight), 0)
  );

  const sorted = [...categories].sort((a, b) => b.score - a.score);
  const strengths = sorted
    .filter((c) => c.score >= 75)
    .slice(0, 3)
    .map((c) => `${c.label} (${c.score}/100)`);
  const weaknesses = [...categories]
    .sort((a, b) => a.score - b.score)
    .filter((c) => c.score < 75)
    .slice(0, 3)
    .map((c) => `${c.label} (${c.score}/100)`);

  const nextActions: string[] = [];
  if (resumeComposite < 75) nextActions.push('Run AI Resume Analyzer and update quantified project bullets.');
  if (student.linkedinScore < 75) nextActions.push('Optimize LinkedIn headline, skills, and featured projects.');
  if (student.naukriCompleteness < 80) nextActions.push('Complete Naukri headline, skills, and daily profile update.');
  if (mockAvg < 75) nextActions.push('Practice 2 AI Mock Interviews in your primary role track.');
  if (activityScore < 60) nextActions.push('Log daily job applications and recruiter outreach in Activity Tracker.');
  if (nextActions.length === 0) {
    nextActions.push('Continue applying to high-match openings and reviewing company-specific interview rounds.');
  }

  return { overall, categories, strengths, weaknesses, nextActions };
}
