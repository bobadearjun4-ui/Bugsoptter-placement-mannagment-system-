/**
 * Firestore Security Rules Test Suite — Bug Spotter 3-Tier RBAC & Cross-Student Isolation
 * Covers all adversarial & role-boundary payloads specified in security_spec.md.
 *
 * Requires Java + Firestore Emulator + @firebase/rules-unit-testing to execute locally:
 *   npm install --save-dev @firebase/rules-unit-testing
 *   firebase emulators:exec --only firestore "npx tsx firestore.rules.test.ts"
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, getDocs, query, collection, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';

const BOOTSTRAPPED_ADMIN_EMAIL = 'bobadearjun4@gmail.com';

async function run(): Promise<void> {
  const env: RulesTestEnvironment = await initializeTestEnvironment({
    projectId: 'magnetic-space-vgt36-test',
    firestore: {
      rules: fs.readFileSync('firestore.rules', 'utf8'),
    },
  });

  try {
    // Seed baseline data using security-rule-bypassed context
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      const now = new Date();
      await setDoc(doc(db, 'users', 'uid-admin'), {
        uid: 'uid-admin',
        email: 'admin@institute.com',
        displayName: 'Institute Admin',
        role: 'Admin',
        createdAt: now,
        updatedAt: now,
      });
      await setDoc(doc(db, 'users', 'uid-exec-priya'), {
        uid: 'uid-exec-priya',
        email: 'priya@institute.com',
        displayName: 'Priya Nair',
        role: 'Placement Executive',
        executiveName: 'Priya Nair',
        createdAt: now,
        updatedAt: now,
      });
      await setDoc(doc(db, 'users', 'uid-student-1'), {
        uid: 'uid-student-1',
        email: 'aarav@student.com',
        displayName: 'Aarav Sharma',
        role: 'Student',
        linkedStudentId: 'BS1001',
        createdAt: now,
        updatedAt: now,
      });
      await setDoc(doc(db, 'students', 'BS1001'), {
        id: 'BS1001',
        name: 'Aarav Sharma',
        phone: '+91 9876543210',
        email: 'aarav@student.com',
        ownerEmail: 'aarav@student.com',
        technology: 'Java Full Stack',
        batch: 'BS-2026-B15',
        courseCompletionDate: '2026-01-15',
        assignedExecutive: 'Priya Nair',
        jobSearchStatus: 'Active',
        stage: 'Placement Pool',
        notes: 'Strong backend fundamentals',
        technicalScore: 84,
        communicationScore: 80,
        resumeStatus: 'Approved',
        resumeScore: 82,
        resumeUrl: '',
        resumeNotes: '',
        linkedinStatus: 'Approved',
        linkedinScore: 78,
        linkedinUrl: '',
        linkedinNotes: '',
        naukriStatus: 'Approved',
        naukriCompleteness: 80,
        naukriUrl: '',
        naukriNotes: '',
        createdBy: 'uid-admin',
        createdAt: now,
        updatedAt: now,
      });
      await setDoc(doc(db, 'students', 'BS1002'), {
        id: 'BS1002',
        name: 'Diya Patel',
        phone: '+91 9876543211',
        email: 'diya@student.com',
        ownerEmail: 'diya@student.com',
        technology: 'Python Data Engineering',
        batch: 'BS-2026-B15',
        courseCompletionDate: '2026-01-15',
        assignedExecutive: 'Vikram Deshmukh',
        jobSearchStatus: 'Active',
        stage: 'Interview Calls',
        notes: 'Good SQL skills',
        technicalScore: 86,
        communicationScore: 84,
        resumeStatus: 'Approved',
        resumeScore: 85,
        resumeUrl: '',
        resumeNotes: '',
        linkedinStatus: 'Approved',
        linkedinScore: 80,
        linkedinUrl: '',
        linkedinNotes: '',
        naukriStatus: 'Approved',
        naukriCompleteness: 82,
        naukriUrl: '',
        naukriNotes: '',
        createdBy: 'uid-admin',
        createdAt: now,
        updatedAt: now,
      });
      await setDoc(doc(db, 'applications', 'APP-1002'), {
        id: 'APP-1002',
        studentId: 'BS1002',
        studentName: 'Diya Patel',
        studentOwnerEmail: 'diya@student.com',
        company: 'Acme Corp',
        roleTitle: 'Data Engineer',
        location: 'Pune',
        packageLpa: 6.5,
        source: 'Institute Drive',
        appliedDate: '2026-02-01',
        status: 'Shortlisted',
        followUpDate: '2026-02-10',
        notes: 'Shortlisted',
        createdBy: 'uid-admin',
        createdAt: now,
        updatedAt: now,
      });
      await setDoc(doc(db, 'auditLogs', 'AUD-1'), {
        id: 'AUD-1',
        actorRole: 'Admin',
        actorId: 'admin@institute.com',
        action: 'SEED',
        targetType: 'System',
        targetId: 'init',
        details: 'Initial audit entry',
        timestampIso: now.toISOString(),
        createdBy: 'uid-admin',
        createdAt: now,
        updatedAt: now,
      });
      await setDoc(doc(db, 'publicPortfolios', 'kabir-verma-bs1003'), {
        id: 'kabir-verma-bs1003',
        studentId: 'BS1002',
        name: 'Diya Patel',
        technology: 'Python Data Engineering',
        batch: 'BS-2026-B15',
        education: 'B.Tech',
        skills: ['Python'],
        projects: 'ETL Pipeline',
        certifications: [],
        githubUrl: '',
        linkedinUrl: '',
        resumeUrl: '',
        achievements: '',
        placementStatus: 'Interview Calls',
        placedCompany: '',
        readinessScore: 84,
        isPublic: false,
        createdBy: 'uid-admin',
        createdAt: now,
        updatedAt: now,
      });
    });

    const anonCtx = env.unauthenticatedContext();
    const anonProviderCtx = env.authenticatedContext('uid-anon', {
      firebase: { sign_in_provider: 'anonymous' },
    });
    const unverifiedCtx = env.authenticatedContext('uid-unverified', {
      email: BOOTSTRAPPED_ADMIN_EMAIL,
      email_verified: false,
      firebase: { sign_in_provider: 'google.com' },
    });
    const intruderCtx = env.authenticatedContext('uid-intruder', {
      email: 'intruder@example.com',
      email_verified: true,
      firebase: { sign_in_provider: 'google.com' },
    });
    const bootstrappedAdminCtx = env.authenticatedContext('uid-boot-admin', {
      email: BOOTSTRAPPED_ADMIN_EMAIL,
      email_verified: true,
      firebase: { sign_in_provider: 'google.com' },
    });
    const adminCtx = env.authenticatedContext('uid-admin', {
      email: 'admin@institute.com',
      email_verified: true,
      firebase: { sign_in_provider: 'google.com' },
    });
    const execPriyaCtx = env.authenticatedContext('uid-exec-priya', {
      email: 'priya@institute.com',
      email_verified: true,
      firebase: { sign_in_provider: 'google.com' },
    });
    const student1Ctx = env.authenticatedContext('uid-student-1', {
      email: 'aarav@student.com',
      email_verified: true,
      firebase: { sign_in_provider: 'google.com' },
    });

    // 1. Unauthenticated read of /students/BS1001 denied
    await assertFails(getDoc(doc(anonCtx.firestore(), 'students', 'BS1001')));
    // 2. Anonymous auth read/list denied
    await assertFails(getDoc(doc(anonProviderCtx.firestore(), 'students', 'BS1001')));
    await assertFails(getDocs(collection(anonProviderCtx.firestore(), 'applications')));
    // 3. Unverified email spoofing bootstrapped Admin email denied
    await assertFails(getDoc(doc(unverifiedCtx.firestore(), 'students', 'BS1001')));
    // 4. Unprivileged self-escalation on /users/{uid} denied
    await assertFails(
      setDoc(doc(intruderCtx.firestore(), 'users', 'uid-intruder'), {
        uid: 'uid-intruder',
        email: 'intruder@example.com',
        displayName: 'Intruder',
        role: 'Admin',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    // 5. Legacy/disallowed role value ('Super Admin') rejected even by Admin; valid Admin role assignment succeeds
    await assertFails(
      setDoc(doc(adminCtx.firestore(), 'roleAssignments', 'new_a_inst_d_com'), {
        id: 'new_a_inst_d_com',
        email: 'new@inst.com',
        displayName: 'Legacy Role',
        role: 'Super Admin',
        createdBy: 'uid-admin',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    // Bootstrapped Admin CAN read /students/BS1002 & create Admin role assignment
    await assertSucceeds(getDoc(doc(bootstrappedAdminCtx.firestore(), 'students', 'BS1002')));
    await assertSucceeds(
      setDoc(doc(adminCtx.firestore(), 'roleAssignments', 'new_a_inst_d_com'), {
        id: 'new_a_inst_d_com',
        email: 'new@inst.com',
        displayName: 'New Admin',
        role: 'Admin',
        createdBy: 'uid-admin',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    // 6. Placement Executive Priya can read BS1001 (assigned) but NOT BS1002 (unassigned)
    await assertSucceeds(getDoc(doc(execPriyaCtx.firestore(), 'students', 'BS1001')));
    await assertFails(getDoc(doc(execPriyaCtx.firestore(), 'students', 'BS1002')));
    await assertFails(getDoc(doc(execPriyaCtx.firestore(), 'applications', 'APP-1002')));
    // 7. Executive cannot delete student or read auditLogs
    await assertFails(deleteDoc(doc(execPriyaCtx.firestore(), 'students', 'BS1001')));
    await assertFails(getDocs(collection(execPriyaCtx.firestore(), 'auditLogs')));
    // 8. Student BS1001 isolated from BS1002 & unfiltered lists
    await assertSucceeds(getDoc(doc(student1Ctx.firestore(), 'students', 'BS1001')));
    await assertFails(getDoc(doc(student1Ctx.firestore(), 'students', 'BS1002')));
    await assertFails(getDocs(collection(student1Ctx.firestore(), 'applications')));
    await assertSucceeds(
      getDocs(
        query(
          collection(student1Ctx.firestore(), 'applications'),
          where('studentId', '==', 'BS1001')
        )
      )
    );
    // 9. Student cannot alter staff fields (stage / technicalScore) on own profile
    await assertFails(
      updateDoc(doc(student1Ctx.firestore(), 'students', 'BS1001'), {
        stage: 'Joined',
        updatedAt: serverTimestamp(),
      })
    );
    // 10. Student can update own portfolio field (education)
    await assertSucceeds(
      updateDoc(doc(student1Ctx.firestore(), 'students', 'BS1001'), {
        education: 'B.E. Computer Science (8.6 CGPA)',
        updatedAt: serverTimestamp(),
      })
    );
    // 11. Writing loginPassword or ghost field fails
    await assertFails(
      updateDoc(doc(adminCtx.firestore(), 'students', 'BS1001'), {
        loginPassword: 'plaintext-leak',
        updatedAt: serverTimestamp(),
      })
    );
    // 12. Audit log modification/deletion denied even for Admin
    await assertFails(
      updateDoc(doc(bootstrappedAdminCtx.firestore(), 'auditLogs', 'AUD-1'), {
        action: 'TAMPERED',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(deleteDoc(doc(bootstrappedAdminCtx.firestore(), 'auditLogs', 'AUD-1')));
    // 13. Unauthenticated list or private portfolio get denied
    await assertFails(getDocs(collection(anonCtx.firestore(), 'publicPortfolios')));
    await assertFails(
      getDoc(doc(anonCtx.firestore(), 'publicPortfolios', 'kabir-verma-bs1003'))
    );

    assert.ok(true, 'All RBAC and cross-student isolation assertions passed.');
  } finally {
    await env.cleanup();
  }
}

void run();
