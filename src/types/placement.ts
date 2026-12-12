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
  linkedStudentId?: string;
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
  loginPassword?: string;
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

export interface ModuleItem {
  id: number;
  slug: string;
  name: string;
  implemented: boolean;
}

export const MODULES: ModuleItem[] = [
  { id: 1, slug: 'placement-pool', name: 'Student Placement Pool', implemented: true },
  { id: 2, slug: 'resume-review', name: 'Resume Review', implemented: true },
  { id: 3, slug: 'linkedin-review', name: 'LinkedIn Review', implemented: true },
  { id: 4, slug: 'naukri-review', name: 'Naukri Review', implemented: true },
  { id: 5, slug: 'improvement-tracker', name: 'Improvement Tracker', implemented: true },
  { id: 6, slug: 'candidate-ranking', name: 'Candidate Ranking', implemented: true },
  { id: 7, slug: 'job-search-activity', name: 'Job Search Activity', implemented: true },
  { id: 8, slug: 'job-application-tracker', name: 'Job Application Tracker', implemented: true },
  { id: 9, slug: 'interview-tracker', name: 'Interview Tracker', implemented: true },
  { id: 10, slug: 'job-market-updates', name: 'Job & Market Updates', implemented: true },
  { id: 11, slug: 'placement-tracker', name: 'Placement Tracker', implemented: true },
  { id: 12, slug: 'dashboard-reports', name: 'Dashboard & Reports', implemented: true },
];

export const DEFAULT_TECHNOLOGIES = [
  'Full Stack Java',
  'MERN Stack',
  'Python & Django',
  'Software Testing / QA',
  'Data Analytics',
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
