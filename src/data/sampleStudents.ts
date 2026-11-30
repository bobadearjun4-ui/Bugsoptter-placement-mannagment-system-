import { AuthSession, Student, PLACEMENT_STAGES } from '../types/placement';

const STUDENTS_STORAGE_KEY = 'bug_spotter_students_v1';
const SESSION_STORAGE_KEY = 'bug_spotter_session_v1';
const THEME_STORAGE_KEY = 'bug_spotter_theme_v1';

export const SAMPLE_STUDENTS: Student[] = [
  {
    id: 'BS1001',
    name: 'Aarav Sharma',
    phone: '+91 98204 11234',
    email: 'aarav.sharma@example.com',
    technology: 'Full Stack Java',
    batch: 'BS-2026-J14',
    courseCompletionDate: '2026-09-15',
    assignedExecutive: 'Priya Nair',
    jobSearchStatus: 'Active',
    stage: 'Interview Calls',
    notes: 'Cleared 2 technical rounds at FinEdge Systems. Final managerial round scheduled next week.',
  },
  {
    id: 'BS1002',
    name: 'Meera Joshi',
    phone: '+91 98765 43210',
    email: 'meera.joshi@example.com',
    technology: 'Software Testing / QA',
    batch: 'BS-2026-Q09',
    courseCompletionDate: '2026-08-28',
    assignedExecutive: 'Vikram Deshmukh',
    jobSearchStatus: 'Active',
    stage: 'Placed',
    notes: 'Accepted offer as QA Automation Engineer (Selenium + Playwright). Joining formalities in progress.',
  },
  {
    id: 'BS1003',
    name: 'Kabir Verma',
    phone: '+91 97654 88901',
    email: 'kabir.verma@example.com',
    technology: 'MERN Stack',
    batch: 'BS-2026-M11',
    courseCompletionDate: '2026-10-12',
    assignedExecutive: 'Priya Nair',
    jobSearchStatus: 'Active',
    stage: 'Resume Review',
    notes: 'Strong capstone e-commerce project; updating resume bullet metrics for backend API throughput.',
  },
  {
    id: 'BS1004',
    name: 'Ananya Iyer',
    phone: '+91 98112 77345',
    email: 'ananya.iyer@example.com',
    technology: 'Data Analytics',
    batch: 'BS-2026-D07',
    courseCompletionDate: '2026-08-10',
    assignedExecutive: 'Sneha Kulkarni',
    jobSearchStatus: 'Active',
    stage: 'Joined',
    notes: 'Joined CloudMetric Analytics as Junior BI Analyst on 2026-11-04.',
  },
  {
    id: 'BS1005',
    name: 'Siddharth Rao',
    phone: '+91 99201 34567',
    email: 'siddharth.rao@example.com',
    technology: 'Python & Django',
    batch: 'BS-2026-P05',
    courseCompletionDate: '2026-10-25',
    assignedExecutive: 'Rohan Mehta',
    jobSearchStatus: 'Active',
    stage: 'Placement Pool',
    notes: 'Added to placement pool after mock interview clearance. Ready for profile audits.',
  },
  {
    id: 'BS1006',
    name: 'Neha Kulkarni',
    phone: '+91 98450 61298',
    email: 'neha.kulkarni@example.com',
    technology: 'React & Frontend',
    batch: 'BS-2026-R08',
    courseCompletionDate: '2026-09-30',
    assignedExecutive: 'Vikram Deshmukh',
    jobSearchStatus: 'Inactive',
    stage: 'LinkedIn Review',
    notes: 'Temporarily paused job applications due to university final semester exams until December 10.',
  },
  {
    id: 'BS1007',
    name: 'Ritik Malhotra',
    phone: '+91 97123 55412',
    email: 'ritik.malhotra@example.com',
    technology: 'DevOps & Cloud',
    batch: 'BS-2026-C04',
    courseCompletionDate: '2026-11-02',
    assignedExecutive: 'Sneha Kulkarni',
    jobSearchStatus: 'Active',
    stage: 'Course Completed',
    notes: 'Completed AWS + Docker capstone assessment with 94% score. Pending placement orientation.',
  },
  {
    id: 'BS1008',
    name: 'Divya Nair',
    phone: '+91 98902 19483',
    email: 'divya.nair@example.com',
    technology: 'Full Stack Java',
    batch: 'BS-2026-J14',
    courseCompletionDate: '2026-09-15',
    assignedExecutive: 'Rohan Mehta',
    jobSearchStatus: 'Active',
    stage: 'Job Applications',
    notes: 'Applying to Spring Boot microservices openings across Pune and Bengaluru.',
  },
];

function isValidStudent(item: unknown): item is Student {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.phone === 'string' &&
    typeof candidate.email === 'string' &&
    typeof candidate.technology === 'string' &&
    typeof candidate.batch === 'string' &&
    typeof candidate.courseCompletionDate === 'string' &&
    typeof candidate.assignedExecutive === 'string' &&
    (candidate.jobSearchStatus === 'Active' || candidate.jobSearchStatus === 'Inactive') &&
    typeof candidate.stage === 'string' &&
    (PLACEMENT_STAGES as readonly string[]).includes(candidate.stage)
  );
}

export function loadStudentsFromStorage(): Student[] {
  try {
    const raw = window.localStorage.getItem(STUDENTS_STORAGE_KEY);
    if (!raw) {
      saveStudentsToStorage(SAMPLE_STUDENTS);
      return SAMPLE_STUDENTS;
    }
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const valid = parsed.filter(isValidStudent);
      if (valid.length > 0 || parsed.length === 0) {
        return valid;
      }
    }
    return SAMPLE_STUDENTS;
  } catch {
    return SAMPLE_STUDENTS;
  }
}

export function saveStudentsToStorage(students: Student[]): boolean {
  try {
    window.localStorage.setItem(STUDENTS_STORAGE_KEY, JSON.stringify(students));
    return true;
  } catch {
    return false;
  }
}

export function loadSessionFromStorage(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (
      parsed &&
      (parsed.role === 'Admin' ||
        parsed.role === 'Placement Executive' ||
        parsed.role === 'Student') &&
      typeof parsed.displayName === 'string'
    ) {
      return parsed as AuthSession;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSessionToStorage(session: AuthSession | null): void {
  try {
    if (!session) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage quota or private-mode errors safely
  }
}

export function loadThemeFromStorage(): 'light' | 'dark' {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveThemeToStorage(theme: 'light' | 'dark'): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors safely
  }
}
