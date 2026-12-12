import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const STORE_PATH = path.resolve(__dirname, '.bugspotter_server_store.json');
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const MODEL_ID = 'gemini-4-hydrogen';

type RoleType = 'Admin' | 'Placement Executive' | 'Student';

interface StudentCredentialRecord {
  studentId: string;
  loginId: string;
  passwordHash: string;
  updatedAt: string;
}

interface ServerAuditRecord {
  id: string;
  actorRole: string;
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  timestampIso: string;
}

interface ServerStore {
  adminPasscodeHash: string | null;
  studentCredentials: Record<string, StudentCredentialRecord>;
  auditLogs: ServerAuditRecord[];
}

interface SessionClaims {
  sid: string;
  role: RoleType;
  actorId: string;
  displayName: string;
  studentId?: string;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  session?: SessionClaims;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function createInitialStore(): ServerStore {
  const demoIds = [
    ['BS1001', 'bs1001'],
    ['BS1002', 'bs1002'],
    ['BS1003', 'bs1003'],
    ['BS1004', 'bs1004'],
    ['BS1005', 'bs1005'],
    ['BS1006', 'bs1006'],
    ['BS1007', 'bs1007'],
    ['BS1008', 'bs1008'],
  ] as const;

  const studentCredentials: Record<string, StudentCredentialRecord> = {};
  for (const [id, pass] of demoIds) {
    studentCredentials[id] = {
      studentId: id,
      loginId: id,
      passwordHash: hashPassword(pass),
      updatedAt: new Date().toISOString(),
    };
  }

  return {
    adminPasscodeHash: null,
    studentCredentials,
    auditLogs: [],
  };
}

function loadStore(): ServerStore {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<ServerStore>;
      return {
        adminPasscodeHash:
          typeof parsed.adminPasscodeHash === 'string' ? parsed.adminPasscodeHash : null,
        studentCredentials: parsed.studentCredentials ?? createInitialStore().studentCredentials,
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      };
    }
  } catch {
    // Fall back to fresh store
  }
  const initial = createInitialStore();
  saveStore(initial);
  return initial;
}

function saveStore(store: ServerStore): void {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), { mode: 0o600 });
  } catch (err) {
    console.error('Failed to persist server store:', err);
  }
}

const store: ServerStore = loadStore();

function appendAuditLog(entry: Omit<ServerAuditRecord, 'id' | 'timestampIso'>): void {
  const record: ServerAuditRecord = {
    id: `AUD-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
    timestampIso: new Date().toISOString(),
    ...entry,
  };
  store.auditLogs.unshift(record);
  if (store.auditLogs.length > 250) {
    store.auditLogs = store.auditLogs.slice(0, 250);
  }
  saveStore(store);
}

function signSessionToken(claims: Omit<SessionClaims, 'sid' | 'exp'>): string {
  const payload: SessionClaims = {
    ...claims,
    sid: crypto.randomBytes(12).toString('hex'),
    exp: Date.now() + 1000 * 60 * 60 * 24,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): SessionClaims | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionClaims;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

// Simple sliding-window rate limiter
const rateBuckets = new Map<string, number[]>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) {
    rateBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return true;
}

function requireAuth(allowedRoles?: RoleType[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required. Please sign in again.' });
      return;
    }
    const token = header.slice('Bearer '.length).trim();
    const claims = verifySessionToken(token);
    if (!claims) {
      res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
      return;
    }
    if (allowedRoles && !allowedRoles.includes(claims.role)) {
      res.status(403).json({ error: 'Access denied for your role.' });
      return;
    }
    req.session = claims;
    next();
  };
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatAiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API access denied. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'AI rate limit reached. Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: raw || 'AI processing failed.',
  };
}

function safeStr(val: unknown, maxLen: number): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '8mb' }));

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// ==================== AUTH & SECURITY ROUTES ====================

app.get('/api/auth/status', (_req, res) => {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim() ?? '';
  res.json({
    adminPasscodeRequired: Boolean(envPasscode || store.adminPasscodeHash),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
  });
});

app.post('/api/auth/staff-login', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`staff:${ip}`, 25, 5 * 60 * 1000)) {
    res.status(429).json({ error: 'Too many sign-in attempts. Please wait a few minutes.' });
    return;
  }

  const role = req.body?.role;
  const passcode = safeStr(req.body?.passcode, 128);
  const googleEmail = safeStr(req.body?.googleEmail, 160).toLowerCase();

  if (role !== 'Admin' && role !== 'Placement Executive') {
    res.status(400).json({ error: 'Invalid staff role.' });
    return;
  }

  if (role === 'Admin') {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim() ?? '';
    const isBootstrappedGoogleAdmin = googleEmail === 'bobadearjun4@gmail.com';
    if (!isBootstrappedGoogleAdmin) {
      if (envPasscode) {
        const expectedBuf = Buffer.from(envPasscode, 'utf8');
        const actualBuf = Buffer.from(passcode, 'utf8');
        if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
          appendAuditLog({
            actorRole: 'System',
            actorId: ip,
            action: 'ADMIN_LOGIN_DENIED',
            targetType: 'Auth',
            targetId: 'Admin',
            details: 'Invalid Admin passcode attempt.',
          });
          res.status(401).json({ error: 'Invalid Admin passcode.' });
          return;
        }
      } else if (store.adminPasscodeHash) {
        if (!passcode || !verifyPassword(passcode, store.adminPasscodeHash)) {
          appendAuditLog({
            actorRole: 'System',
            actorId: ip,
            action: 'ADMIN_LOGIN_DENIED',
            targetType: 'Auth',
            targetId: 'Admin',
            details: 'Invalid claimed Admin passcode attempt.',
          });
          res.status(401).json({ error: 'Invalid Admin passcode.' });
          return;
        }
      }
    }
  }

  const actorId = googleEmail || (role === 'Admin' ? 'admin-console' : 'placement-executive');
  const token = signSessionToken({
    role,
    actorId,
    displayName: role,
  });

  appendAuditLog({
    actorRole: role,
    actorId,
    action: 'STAFF_LOGIN',
    targetType: 'Session',
    targetId: role,
    details: `${role} signed in successfully.`,
  });

  res.json({ token, role, actorId });
});

app.post('/api/auth/admin-passcode', requireAuth(['Admin']), (req: AuthenticatedRequest, res) => {
  const newPasscode = safeStr(req.body?.passcode, 64);
  if (newPasscode && newPasscode.length < 4) {
    res.status(400).json({ error: 'Admin passcode must be at least 4 characters.' });
    return;
  }
  store.adminPasscodeHash = newPasscode ? hashPassword(newPasscode) : null;
  saveStore(store);

  appendAuditLog({
    actorRole: 'Admin',
    actorId: req.session?.actorId ?? 'admin',
    action: newPasscode ? 'ADMIN_PASSCODE_UPDATED' : 'ADMIN_PASSCODE_CLEARED',
    targetType: 'Security',
    targetId: 'admin_passcode',
    details: newPasscode
      ? 'Admin passcode protection enabled (hashed via scrypt).'
      : 'Admin passcode requirement cleared.',
  });

  res.json({ ok: true, adminPasscodeRequired: Boolean(process.env.ADMIN_PASSCODE?.trim() || store.adminPasscodeHash) });
});

app.post(
  '/api/auth/student-credentials',
  requireAuth(['Admin', 'Placement Executive']),
  (req: AuthenticatedRequest, res) => {
    const studentId = safeStr(req.body?.studentId, 32);
    const loginId = safeStr(req.body?.loginId || studentId, 64);
    const password = safeStr(req.body?.password, 64);

    if (!/^[a-zA-Z0-9_\-]+$/.test(studentId) || !loginId) {
      res.status(400).json({ error: 'Valid Student ID and Login ID are required.' });
      return;
    }
    if (password.length < 4) {
      res.status(400).json({ error: 'Student password must be at least 4 characters.' });
      return;
    }

    store.studentCredentials[studentId] = {
      studentId,
      loginId,
      passwordHash: hashPassword(password),
      updatedAt: new Date().toISOString(),
    };
    saveStore(store);

    appendAuditLog({
      actorRole: req.session?.role ?? 'Admin',
      actorId: req.session?.actorId ?? 'staff',
      action: 'STUDENT_CREDENTIALS_SET',
      targetType: 'Student',
      targetId: studentId,
      details: `Updated hashed credentials for Login ID ${loginId}.`,
    });

    res.json({ ok: true, studentId, loginId });
  }
);

app.post('/api/auth/student-login', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`student-login:${ip}`, 15, 5 * 60 * 1000)) {
    res.status(429).json({ error: 'Too many student login attempts. Please wait a few minutes.' });
    return;
  }

  const loginId = safeStr(req.body?.loginId, 64).toLowerCase();
  const password = safeStr(req.body?.password, 64);

  if (!loginId || !password) {
    res.status(400).json({ error: 'Please enter both your Student Login ID and Password.' });
    return;
  }

  const matched = Object.values(store.studentCredentials).find(
    (c) =>
      c.loginId.trim().toLowerCase() === loginId ||
      c.studentId.trim().toLowerCase() === loginId
  );

  if (!matched || !verifyPassword(password, matched.passwordHash)) {
    appendAuditLog({
      actorRole: 'System',
      actorId: loginId,
      action: 'STUDENT_LOGIN_FAILED',
      targetType: 'Student',
      targetId: loginId,
      details: 'Invalid Student Login ID or password attempt.',
    });
    res.status(401).json({
      error: 'Invalid Student Login ID or Password. Please verify with your Admin or Placement Executive.',
    });
    return;
  }

  const token = signSessionToken({
    role: 'Student',
    actorId: matched.studentId,
    displayName: matched.loginId,
    studentId: matched.studentId,
  });

  appendAuditLog({
    actorRole: 'Student',
    actorId: matched.studentId,
    action: 'STUDENT_LOGIN_SUCCESS',
    targetType: 'Student',
    targetId: matched.studentId,
    details: `Student ${matched.studentId} logged in securely.`,
  });

  res.json({
    token,
    role: 'Student',
    studentId: matched.studentId,
    loginId: matched.loginId,
  });
});

app.post(
  '/api/audit-logs',
  requireAuth(['Admin', 'Placement Executive', 'Student']),
  (req: AuthenticatedRequest, res) => {
    const action = safeStr(req.body?.action, 120);
    const targetType = safeStr(req.body?.targetType, 60);
    const targetId = safeStr(req.body?.targetId, 64);
    const details = safeStr(req.body?.details, 800);
    if (!action) {
      res.status(400).json({ error: 'Action is required.' });
      return;
    }
    appendAuditLog({
      actorRole: req.session?.role ?? 'System',
      actorId: req.session?.actorId ?? 'unknown',
      action,
      targetType,
      targetId,
      details,
    });
    res.status(201).json({ ok: true });
  }
);

app.get('/api/audit-logs', requireAuth(['Admin']), (_req, res) => {
  res.json({ logs: store.auditLogs.slice(0, 150) });
});

// ==================== AI INTELLIGENCE ROUTES (RATE-LIMITED) ====================

function aiRateLimit(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const actor = req.session?.actorId || req.ip || 'anon';
  if (!checkRateLimit(`ai:${actor}`, 20, 60 * 1000)) {
    res.status(429).json({
      error: 'AI API rate limit reached (20 requests/minute). Please wait briefly and try again.',
    });
    return;
  }
  next();
}

// 1. AI Resume Analyzer (supports PDF upload & text)
app.post(
  '/api/ai/resume-analyze',
  requireAuth(['Admin', 'Placement Executive', 'Student']),
  aiRateLimit,
  async (req: AuthenticatedRequest, res: Response) => {
    const studentId = safeStr(req.body?.studentId, 32);
    if (req.session?.role === 'Student' && req.session.studentId !== studentId) {
      res.status(403).json({ error: 'Students may only analyze their own resume.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Add your key in Settings > Secrets to use AI Resume Analyzer.',
      });
      return;
    }

    const fileName = safeStr(req.body?.fileName, 160) || 'resume.pdf';
    const pdfBase64 = typeof req.body?.pdfBase64 === 'string' ? req.body.pdfBase64.trim() : '';
    const resumeText = safeStr(req.body?.resumeText, 20000);
    const targetJobDescription = safeStr(req.body?.targetJobDescription, 6000);
    const studentTech = safeStr(req.body?.studentTechnology, 80);

    if (!pdfBase64 && resumeText.length < 30) {
      res.status(400).json({
        error: 'Please upload a valid PDF resume or paste at least 30 characters of resume text.',
      });
      return;
    }

    const parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> = [];

    if (pdfBase64) {
      const cleanedB64 = pdfBase64.replace(/^data:application\/pdf;base64,/, '');
      const buf = Buffer.from(cleanedB64, 'base64');
      if (buf.length === 0 || buf.length > 5 * 1024 * 1024) {
        res.status(400).json({ error: 'PDF file must be non-empty and under 5 MB.' });
        return;
      }
      if (!buf.subarray(0, 5).equals(Buffer.from('%PDF-'))) {
        res.status(400).json({ error: 'Invalid file format. Only authentic PDF documents are allowed.' });
        return;
      }
      parts.push({
        inlineData: {
          mimeType: 'application/pdf',
          data: cleanedB64,
        },
      });
    }

    const promptText = `Analyze this candidate resume for Bug Spotter Placement Institute.
Target student track: ${studentTech || 'Software Engineering'}
${resumeText ? `Resume Text Provided:\n${resumeText}\n` : ''}
${targetJobDescription ? `Target Job Description to Compare Against:\n${targetJobDescription}\n` : 'No specific JD provided; evaluate against standard industry hiring expectations for the candidate track.'}

Extract key text preview (max 900 chars), detect technical skills and soft skills, estimate ATS compatibility score (0-100) and resume quality score (0-100) fairly, identify missing skills, detect grammar/formatting issues, summarize JD comparison, and give actionable improvements. Never claim ATS score guarantees selection.`;

    parts.push({ text: promptText });

    try {
      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              extractedTextPreview: { type: Type.STRING },
              atsScore: { type: Type.NUMBER },
              qualityScore: { type: Type.NUMBER },
              detectedTechnicalSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              detectedSoftSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              grammarFormattingIssues: { type: Type.ARRAY, items: { type: Type.STRING } },
              recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
              jobComparisonSummary: { type: Type.STRING },
            },
            required: [
              'extractedTextPreview',
              'atsScore',
              'qualityScore',
              'detectedTechnicalSkills',
              'detectedSoftSkills',
              'missingSkills',
              'grammarFormattingIssues',
              'recommendations',
              'jobComparisonSummary',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      appendAuditLog({
        actorRole: req.session?.role ?? 'System',
        actorId: req.session?.actorId ?? 'unknown',
        action: 'AI_RESUME_ANALYZED',
        targetType: 'Student',
        targetId: studentId || fileName,
        details: `Analyzed ${fileName} (ATS ${Math.round(parsed.atsScore ?? 0)}/100).`,
      });
      res.json(parsed);
    } catch (error) {
      const { status, message } = formatAiError(error);
      res.status(status).json({ error: message });
    }
  }
);

// 2. AI Job Matching Engine
app.post(
  '/api/ai/job-match',
  requireAuth(['Admin', 'Placement Executive', 'Student']),
  aiRateLimit,
  async (req: AuthenticatedRequest, res: Response) => {
    const student = req.body?.student;
    const jobs = Array.isArray(req.body?.jobs) ? req.body.jobs.slice(0, 12) : [];

    if (!student || typeof student.id !== 'string') {
      res.status(400).json({ error: 'Valid student profile is required.' });
      return;
    }
    if (req.session?.role === 'Student' && req.session.studentId !== student.id) {
      res.status(403).json({ error: 'Students may only run job matching for their own profile.' });
      return;
    }
    if (jobs.length === 0) {
      res.status(400).json({ error: 'No open jobs available to match against.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Add your key in Settings > Secrets to run AI Job Matching.',
      });
      return;
    }

    const sanitizedStudent = {
      id: student.id,
      technology: student.technology,
      education: student.education || '',
      skills: Array.isArray(student.skills) ? student.skills : [],
      projects: student.projects || '',
      certifications: Array.isArray(student.certifications) ? student.certifications : [],
      resumeNotes: student.resumeNotes || '',
      readinessScore: student.readinessScore ?? student.technicalScore ?? 70,
    };

    try {
      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: `Evaluate how well this candidate matches each job opening. Be transparent and constructive. Never recommend automatic rejection—human review always makes hiring decisions.
Candidate: ${JSON.stringify(sanitizedStudent)}
Jobs: ${JSON.stringify(jobs)}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              matches: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    jobId: { type: Type.STRING },
                    matchScore: { type: Type.NUMBER },
                    eligibilityStatus: { type: Type.STRING },
                    matchingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                    missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                    reasons: { type: Type.ARRAY, items: { type: Type.STRING } },
                    preparationSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: [
                    'jobId',
                    'matchScore',
                    'eligibilityStatus',
                    'matchingSkills',
                    'missingSkills',
                    'reasons',
                    'preparationSteps',
                  ],
                },
              },
            },
            required: ['matches'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"matches":[]}').trim());
      res.json(parsed);
    } catch (error) {
      const { status, message } = formatAiError(error);
      res.status(status).json({ error: message });
    }
  }
);

// 3a. AI Mock Interview — Generate Question
app.post(
  '/api/ai/mock-interview/question',
  requireAuth(['Admin', 'Placement Executive', 'Student']),
  aiRateLimit,
  async (req: AuthenticatedRequest, res: Response) => {
    const track = safeStr(req.body?.track, 60) || 'Python';
    const difficulty = safeStr(req.body?.difficulty, 30) || 'Intermediate';
    const previousQuestions = Array.isArray(req.body?.previousQuestions)
      ? req.body.previousQuestions.slice(0, 8)
      : [];

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Add your key in Settings > Secrets to start AI Mock Interviews.',
      });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: `Generate 1 realistic ${difficulty} interview question for the "${track}" track suitable for an IT placement candidate. Avoid repeating these previous questions: ${JSON.stringify(previousQuestions)}.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              focusAreas: { type: Type.ARRAY, items: { type: Type.STRING } },
              difficulty: { type: Type.STRING },
            },
            required: ['question', 'focusAreas', 'difficulty'],
          },
        },
      });
      res.json(JSON.parse((response.text ?? '{}').trim()));
    } catch (error) {
      const { status, message } = formatAiError(error);
      res.status(status).json({ error: message });
    }
  }
);

// 3b. AI Mock Interview — Evaluate Answer
app.post(
  '/api/ai/mock-interview/evaluate',
  requireAuth(['Admin', 'Placement Executive', 'Student']),
  aiRateLimit,
  async (req: AuthenticatedRequest, res: Response) => {
    const studentId = safeStr(req.body?.studentId, 32);
    if (req.session?.role === 'Student' && req.session.studentId !== studentId) {
      res.status(403).json({ error: 'Students may only submit their own mock interview answers.' });
      return;
    }

    const track = safeStr(req.body?.track, 60);
    const question = safeStr(req.body?.question, 800);
    const answer = safeStr(req.body?.answer, 2500);
    if (!question || answer.length < 10) {
      res.status(400).json({ error: 'Please provide an answer of at least 10 characters.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Add your key in Settings > Secrets to evaluate mock interviews.',
      });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: `Evaluate this candidate's written/spoken-text response for a ${track} placement interview.
Score 0-100 strictly on text-verifiable criteria: technicalCorrectness, conceptUnderstanding, completeness, clarity, and weighted overallScore. Do NOT mention or claim to evaluate facial expressions, body language, or emotions.
Question: ${question}
Candidate Answer: ${answer}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              technicalCorrectness: { type: Type.NUMBER },
              conceptUnderstanding: { type: Type.NUMBER },
              completeness: { type: Type.NUMBER },
              clarity: { type: Type.NUMBER },
              overallScore: { type: Type.NUMBER },
              feedback: { type: Type.STRING },
              correctExplanation: { type: Type.STRING },
              suggestedAnswer: { type: Type.STRING },
            },
            required: [
              'technicalCorrectness',
              'conceptUnderstanding',
              'completeness',
              'clarity',
              'overallScore',
              'feedback',
              'correctExplanation',
              'suggestedAnswer',
            ],
          },
        },
      });

      res.json(JSON.parse((response.text ?? '{}').trim()));
    } catch (error) {
      const { status, message } = formatAiError(error);
      res.status(status).json({ error: message });
    }
  }
);

// 4. Skill Gap Analysis
app.post(
  '/api/ai/skill-gap',
  requireAuth(['Admin', 'Placement Executive', 'Student']),
  aiRateLimit,
  async (req: AuthenticatedRequest, res: Response) => {
    const student = req.body?.student;
    const targetRole = safeStr(req.body?.targetRole, 100);
    if (!student || !targetRole) {
      res.status(400).json({ error: 'Student profile and target role are required.' });
      return;
    }
    if (req.session?.role === 'Student' && req.session.studentId !== student.id) {
      res.status(403).json({ error: 'Students may only analyze their own skill gaps.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Add your key in Settings > Secrets to run Skill Gap Analysis.',
      });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: `Perform a Skill Gap Analysis for a candidate targeting the "${targetRole}" role.
Candidate background:
Technology Track: ${student.technology}
Current Skills: ${JSON.stringify(student.skills || [])}
Technical Score: ${student.technicalScore}/100
Communication Score: ${student.communicationScore}/100
Projects: ${student.projects || 'Not listed'}
Certifications: ${JSON.stringify(student.certifications || [])}

Provide 6-8 core skills comparing currentLevel (0-100) vs requiredLevel (0-100), gap, priority (High/Medium/Low), specific learningResource, and practiceTask, plus structured 30-day and 60-day learning roadmaps.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              skillsComparison: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    skill: { type: Type.STRING },
                    currentLevel: { type: Type.NUMBER },
                    requiredLevel: { type: Type.NUMBER },
                    gap: { type: Type.NUMBER },
                    priority: { type: Type.STRING },
                    learningResource: { type: Type.STRING },
                    practiceTask: { type: Type.STRING },
                  },
                  required: [
                    'skill',
                    'currentLevel',
                    'requiredLevel',
                    'gap',
                    'priority',
                    'learningResource',
                    'practiceTask',
                  ],
                },
              },
              roadmap30Days: { type: Type.ARRAY, items: { type: Type.STRING } },
              roadmap60Days: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['summary', 'skillsComparison', 'roadmap30Days', 'roadmap60Days'],
          },
        },
      });

      res.json(JSON.parse((response.text ?? '{}').trim()));
    } catch (error) {
      const { status, message } = formatAiError(error);
      res.status(status).json({ error: message });
    }
  }
);

// 5. AI Career Mentor (Strict Student Profile Isolation)
app.post(
  '/api/ai/career-mentor',
  requireAuth(['Admin', 'Placement Executive', 'Student']),
  aiRateLimit,
  async (req: AuthenticatedRequest, res: Response) => {
    const student = req.body?.student;
    const message = safeStr(req.body?.message, 2000);
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];
    const openJobs = Array.isArray(req.body?.openJobs) ? req.body.openJobs.slice(0, 8) : [];

    if (!student || !message) {
      res.status(400).json({ error: 'Student context and question are required.' });
      return;
    }
    if (req.session?.role === 'Student' && req.session.studentId !== student.id) {
      res.status(403).json({
        error: 'Access denied: AI Career Mentor can only access your own authorized student profile.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Add your key in Settings > Secrets to chat with AI Career Mentor.',
      });
      return;
    }

    const profileContext = {
      name: student.name,
      technology: student.technology,
      stage: student.stage,
      education: student.education || '',
      skills: student.skills || [],
      projects: student.projects || '',
      certifications: student.certifications || [],
      technicalScore: student.technicalScore,
      communicationScore: student.communicationScore,
      resumeScore: student.resumeScore,
      linkedinScore: student.linkedinScore,
      naukriCompleteness: student.naukriCompleteness,
      resumeNotes: student.resumeNotes || '',
    };

    try {
      const historyPrompt = history
        .map((h: { role?: string; text?: string }) => `${h.role === 'user' ? 'Student' : 'Mentor'}: ${safeStr(h.text, 1000)}`)
        .join('\n');

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: `${historyPrompt ? `Recent conversation:\n${historyPrompt}\n\n` : ''}Student Question: ${message}`,
        config: {
          systemInstruction: `You are the Bug Spotter AI Career Mentor for ${student.name}. Give practical, specific, encouraging career advice tailored strictly to this student's profile and available jobs. Never fabricate data about other students or share private information.\nAuthorized Student Profile: ${JSON.stringify(profileContext)}\nAvailable Open Jobs: ${JSON.stringify(openJobs)}`,
        },
      });

      res.json({ reply: (response.text ?? '').trim() });
    } catch (error) {
      const { status, message: errMsg } = formatAiError(error);
      res.status(status).json({ error: errMsg });
    }
  }
);

async function startServer(): Promise<void> {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bug Spotter AI Placement Server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
