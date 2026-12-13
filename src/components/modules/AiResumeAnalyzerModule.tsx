import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSearch,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ResumeAnalysisRecord,
  Student,
  UserRole,
  generateRecordId,
} from '../../types/placement';
import { analyzeResumeApi } from '../../services/apiClient';
import {
  createNotificationRecord,
  createResumeAnalysisRecord,
  updateStudentRecord,
  updateStudentSelfFields,
} from '../../services/firestoreService';

interface AiResumeAnalyzerModuleProps {
  students: Student[];
  resumeAnalyses: ResumeAnalysisRecord[];
  role: UserRole;
  currentUid: string;
}

export const AiResumeAnalyzerModule: React.FC<AiResumeAnalyzerModuleProps> = ({
  students,
  resumeAnalyses,
  role,
  currentUid,
}) => {
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id ?? '');
  const [fileName, setFileName] = useState('');
  const [pdfBase64, setPdfBase64] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [targetJd, setTargetJd] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeRecordId, setActiveRecordId] = useState<string | null>(null);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) ?? students[0],
    [students, selectedStudentId]
  );

  const studentHistory = useMemo(() => {
    if (!selectedStudent) return [];
    return resumeAnalyses
      .filter((r) => r.studentId === selectedStudent.id)
      .sort((a, b) => (b.analyzedAt || '').localeCompare(a.analyzedAt || ''));
  }, [resumeAnalyses, selectedStudent]);

  const currentResult = useMemo(() => {
    if (activeRecordId) {
      return studentHistory.find((r) => r.id === activeRecordId) ?? studentHistory[0] ?? null;
    }
    return studentHistory[0] ?? null;
  }, [studentHistory, activeRecordId]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setError('');
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Only PDF files are accepted.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('PDF file must be 5 MB or smaller.');
      return;
    }
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPdfBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setError('');
    setLoading(true);
    try {
      const res = await analyzeResumeApi({
        studentId: selectedStudent.id,
        studentName: selectedStudent.name,
        studentTechnology: selectedStudent.technology,
        fileName: fileName || `${selectedStudent.id}_resume_text.txt`,
        pdfBase64: pdfBase64 || undefined,
        resumeText: resumeText.trim() || undefined,
        targetJobDescription: targetJd.trim() || undefined,
      });

      const record: ResumeAnalysisRecord = {
        id: generateRecordId('RES'),
        studentId: selectedStudent.id,
        studentName: selectedStudent.name,
        fileName: fileName || `${selectedStudent.name}_Resume`,
        extractedTextPreview: res.extractedTextPreview,
        atsScore: Math.round(res.atsScore),
        qualityScore: Math.round(res.qualityScore),
        detectedTechnicalSkills: res.detectedTechnicalSkills,
        detectedSoftSkills: res.detectedSoftSkills,
        missingSkills: res.missingSkills,
        grammarFormattingIssues: res.grammarFormattingIssues,
        recommendations: res.recommendations,
        jobComparisonSummary: res.jobComparisonSummary,
        analyzedAt: new Date().toISOString(),
      };

      await createResumeAnalysisRecord(record, currentUid);
      setActiveRecordId(record.id);

      const mergedSkills = Array.from(
        new Set([...(selectedStudent.skills ?? []), ...res.detectedTechnicalSkills])
      ).slice(0, 30);

      const nextResumeNotes = res.recommendations[0] || selectedStudent.resumeNotes;
      if (role === 'Student') {
        await updateStudentSelfFields(selectedStudent.id, {
          atsScore: Math.round(res.atsScore),
          resumeScore: Math.round(res.qualityScore),
          skills: mergedSkills,
          resumeNotes: nextResumeNotes,
        });
      } else {
        await updateStudentRecord({
          ...selectedStudent,
          atsScore: Math.round(res.atsScore),
          resumeScore: Math.round(res.qualityScore),
          skills: mergedSkills,
          resumeNotes: nextResumeNotes,
        });
      }

      await createNotificationRecord(
        {
          id: generateRecordId('NOTIF'),
          targetRole: 'Student',
          targetStudentId: selectedStudent.id,
          category: 'Resume Review',
          title: `AI Resume Analysis Ready (${Math.round(res.atsScore)}/100 ATS)`,
          message: `Quality ${Math.round(res.qualityScore)}/100. Top suggestion: ${res.recommendations[0] ?? 'Review skill alignment.'}`,
          isRead: false,
          createdAtIso: new Date().toISOString(),
        },
        currentUid
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Resume analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  const chartData = currentResult
    ? [
        { metric: 'ATS Compatibility', score: currentResult.atsScore },
        { metric: 'Resume Quality', score: currentResult.qualityScore },
        {
          metric: 'Tech Skills Found',
          score: Math.min(100, currentResult.detectedTechnicalSkills.length * 10),
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Input Form */}
      <form
        onSubmit={handleAnalyze}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold flex items-center gap-2">
              <FileSearch className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>AI Resume &amp; ATS Analyzer</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload a PDF resume (max 5 MB) or paste resume text, optionally compare against a target Job Description.
            </p>
          </div>
          {role !== 'Student' && students.length > 0 && (
            <select
              value={selectedStudent?.id ?? ''}
              onChange={(e) => {
                setSelectedStudentId(e.target.value);
                setActiveRecordId(null);
              }}
              aria-label="Select candidate"
              className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.id})
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Upload PDF Resume (optional if pasting text)
              </span>
              <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950">
                <Upload className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handleFileChange}
                  className="text-xs text-slate-600 dark:text-slate-300 file:mr-3 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-indigo-50 dark:file:bg-indigo-950 file:text-indigo-700 dark:file:text-indigo-300"
                />
              </div>
              {fileName && (
                <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
                  Selected PDF: {fileName}
                </p>
              )}
            </label>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Or Paste Resume Text
              </label>
              <textarea
                rows={4}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste summary, technical skills, projects, and experience..."
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Target Job Description (optional — for JD gap comparison)
              </label>
              <textarea
                rows={6}
                value={targetJd}
                onChange={(e) => setTargetJd(e.target.value)}
                placeholder="Paste job requirements here to compare your resume against the target role..."
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] text-slate-500">
                Advisory diagnostic only — ATS scores do not guarantee shortlisting or selection.
              </p>
              <button
                type="submit"
                disabled={loading || !selectedStudent}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                <span>{loading ? 'Analyzing...' : 'Analyze Resume'}</span>
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="px-4 py-3 text-xs sm:text-sm rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </form>

      {/* Results Dashboard */}
      {currentResult && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">ATS Compatibility Score</p>
              <p className="mt-2 font-display text-3xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                {currentResult.atsScore}
                <span className="text-sm font-normal text-slate-400"> / 100</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Advisory keyword &amp; parsing check — does not guarantee selection.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Resume Quality Score</p>
              <p className="mt-2 font-display text-3xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {currentResult.qualityScore}
                <span className="text-sm font-normal text-slate-400"> / 100</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Evaluated on structure, impact bullets, and project clarity.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 h-40">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis type="number" domain={[0, 100]} hide />
                  <YAxis type="category" dataKey="metric" width={115} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="score" fill="#4f46e5" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <h3 className="font-display text-sm font-semibold">Detected &amp; Missing Skills</h3>
              <div>
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 mb-1">
                  Technical Skills Detected ({currentResult.detectedTechnicalSkills.length})
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {currentResult.detectedTechnicalSkills.join(' · ') || 'None detected'}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 mb-1">
                  Soft Skills Detected
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {currentResult.detectedSoftSkills.join(' · ') || 'None detected'}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-amber-700 dark:text-amber-400 mb-1">
                  Missing / Recommended Skills
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {currentResult.missingSkills.join(' · ') || 'No major gaps identified'}
                </p>
              </div>
              {currentResult.jobComparisonSummary && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-xs font-medium text-slate-500 mb-1">
                    Job Description Alignment Summary
                  </p>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {currentResult.jobComparisonSummary}
                  </p>
                </div>
              )}
            </section>

            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <h3 className="font-display text-sm font-semibold">
                Formatting Issues &amp; Improvement Recommendations
              </h3>
              <div>
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400 mb-1.5">
                  Grammar &amp; Formatting Checks
                </p>
                <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                  {currentResult.grammarFormattingIssues.map((issue, idx) => (
                    <li key={idx}>{issue}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 mb-1.5">
                  Actionable Recommendations
                </p>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                  {currentResult.recommendations.map((rec, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* History */}
      {studentHistory.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h3 className="font-display text-sm font-semibold mb-3">
            Previous Resume Analyses ({studentHistory.length})
          </h3>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
            {studentHistory.map((item) => (
              <div
                key={item.id}
                className="py-2.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {item.fileName}
                  </span>
                  <span className="ml-2 text-slate-400 font-mono">
                    {item.analyzedAt.slice(0, 10)}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-mono tabular-nums">
                    ATS {item.atsScore}/100 · Quality {item.qualityScore}/100
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveRecordId(item.id)}
                    className="text-indigo-600 dark:text-indigo-400 font-medium hover:underline"
                  >
                    View Report
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
