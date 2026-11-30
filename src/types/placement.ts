export type UserRole = 'Admin' | 'Placement Executive' | 'Student';

export type JobSearchStatus = 'Active' | 'Inactive';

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

export interface Student {
  id: string;
  name: string;
  phone: string;
  email: string;
  technology: string;
  batch: string;
  courseCompletionDate: string;
  assignedExecutive: string;
  jobSearchStatus: JobSearchStatus;
  stage: PlacementStage;
  notes: string;
}

export interface ModuleItem {
  id: number;
  slug: string;
  name: string;
  implemented: boolean;
}

export const MODULES: ModuleItem[] = [
  { id: 1, slug: 'placement-pool', name: 'Student Placement Pool', implemented: true },
  { id: 2, slug: 'resume-review', name: 'Resume Review', implemented: false },
  { id: 3, slug: 'linkedin-review', name: 'LinkedIn Review', implemented: false },
  { id: 4, slug: 'naukri-review', name: 'Naukri Review', implemented: false },
  { id: 5, slug: 'improvement-tracker', name: 'Improvement Tracker', implemented: false },
  { id: 6, slug: 'candidate-ranking', name: 'Candidate Ranking', implemented: false },
  { id: 7, slug: 'job-search-activity', name: 'Job Search Activity', implemented: false },
  { id: 8, slug: 'job-application-tracker', name: 'Job Application Tracker', implemented: false },
  { id: 9, slug: 'interview-tracker', name: 'Interview Tracker', implemented: false },
  { id: 10, slug: 'job-market-updates', name: 'Job & Market Updates', implemented: false },
  { id: 11, slug: 'placement-tracker', name: 'Placement Tracker', implemented: false },
  { id: 12, slug: 'dashboard-reports', name: 'Dashboard & Reports', implemented: false },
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

export interface AuthSession {
  role: UserRole;
  displayName: string;
  studentId?: string;
}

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

export function getStageIndex(stage: PlacementStage): number {
  const index = PLACEMENT_STAGES.indexOf(stage);
  return index === -1 ? 0 : index;
}
