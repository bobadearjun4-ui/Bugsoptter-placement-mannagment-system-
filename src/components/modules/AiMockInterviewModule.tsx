import React, { useMemo, useState } from 'react';
import { AlertCircle, Mic, Send, Sparkles } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  MOCK_INTERVIEW_TRACKS,
  MockInterviewRecord,
  MockInterviewTrack,
  Student,
  UserRole,
  generateRecordId,
} from '../../types/placement';
import {
  evaluateMockAnswerApi,
  generateMockQuestionApi,
} from '../../services/apiClient';
import {
  createMockInterviewRecord,
  updateStudentRecord,
  updateStudentSelfFields,
} from '../../services/firestoreService';

interface AiMockInterviewModuleProps {
  students: Student[];
  mockInterviews: MockInterviewRecord[];
  role: UserRole;
  currentUid: string;
}

export const AiMockInterviewModule: React.FC<AiMockInterviewModuleProps> = ({
  students,
  mockInterviews,
  role,
  currentUid,
}) => {
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id ?? '');
  const [track, setTrack] = useState<MockInterviewTrack>('Python');
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>(
    'Intermediate'
  );
  const [question, setQuestion] = useState('');
  const [focusAreas, setFocusAreas] = useState<string[]>([]);
  const [answer, setAnswer] = useState('');
  const [latestResult, setLatestResult] = useState<MockInterviewRecord | null>(null);
  const [genLoading, setGenLoading] = useState(false);
  const [evalLoading, setEvalLoading] = useState(false);
  const [error, setError] = useState('');

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) ?? students[0],
    [students, selectedStudentId]
  );

  const studentHistory = useMemo(() => {
    if (!selectedStudent) return [];
    return mockInterviews
      .filter((m) => m.studentId === selectedStudent.id)
      .sort((a, b) => (a.createdAtIso || '').localeCompare(b.createdAtIso || ''));
  }, [mockInterviews, selectedStudent]);

  const progressTrend = useMemo(
    () =>
      studentHistory.map((m, idx) => ({
        session: `#${idx + 1}`,
        score: m.overallScore,
        track: m.track,
      })),
    [studentHistory]
  );

  const handleGenerateQuestion = async () => {
    setError('');
    setGenLoading(true);
    setLatestResult(null);
    setAnswer('');
    try {
      const prevQuestions = studentHistory
        .filter((m) => m.track === track)
        .map((m) => m.question);
      const res = await generateMockQuestionApi({
        track,
        difficulty,
        previousQuestions: prevQuestions,
      });
      setQuestion(res.question);
      setFocusAreas(res.focusAreas ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate question.');
    } finally {
      setGenLoading(false);
    }
  };

  const handleEvaluateAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !question) return;
    setError('');
    setEvalLoading(true);
    try {
      const evalRes = await evaluateMockAnswerApi({
        studentId: selectedStudent.id,
        track,
        question,
        answer: answer.trim(),
      });

      const record: MockInterviewRecord = {
        id: generateRecordId('MOCK'),
        studentId: selectedStudent.id,
        studentName: selectedStudent.name,
        track,
        question,
        answer: answer.trim(),
        technicalCorrectness: Math.round(evalRes.technicalCorrectness),
        conceptUnderstanding: Math.round(evalRes.conceptUnderstanding),
        completeness: Math.round(evalRes.completeness),
        clarity: Math.round(evalRes.clarity),
        overallScore: Math.round(evalRes.overallScore),
        feedback: evalRes.feedback,
        correctExplanation: evalRes.correctExplanation,
        suggestedAnswer: evalRes.suggestedAnswer,
        createdAtIso: new Date().toISOString(),
      };

      await createMockInterviewRecord(record, currentUid);
      setLatestResult(record);

      const updatedAll = [...studentHistory, record];
      const newAvg = Math.round(
        updatedAll.reduce((sum, item) => sum + item.overallScore, 0) / updatedAll.length
      );
      if (role === 'Student') {
        await updateStudentSelfFields(selectedStudent.id, {
          mockInterviewScore: newAvg,
        });
      } else {
        await updateStudentRecord({
          ...selectedStudent,
          mockInterviewScore: newAvg,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate answer.');
    } finally {
      setEvalLoading(false);
    }
  };

  const rubricData = latestResult
    ? [
        { metric: 'Technical', score: latestResult.technicalCorrectness },
        { metric: 'Concepts', score: latestResult.conceptUnderstanding },
        { metric: 'Completeness', score: latestResult.completeness },
        { metric: 'Clarity', score: latestResult.clarity },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Controls */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold flex items-center gap-2">
              <Mic className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>AI Mock Interview Simulator</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Practice role-specific technical, HR, and communication questions. Evaluation scores technical correctness, concept understanding, completeness, and clarity from your written response.
            </p>
          </div>

          {role !== 'Student' && students.length > 0 && (
            <select
              value={selectedStudent?.id ?? ''}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              aria-label="Select candidate for mock interview"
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium mb-1">Interview Track</label>
            <select
              value={track}
              onChange={(e) => setTrack(e.target.value as MockInterviewTrack)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {MOCK_INTERVIEW_TRACKS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Difficulty</label>
            <select
              value={difficulty}
              onChange={(e) =>
                setDifficulty(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <button
            type="button"
            disabled={genLoading || !selectedStudent}
            onClick={handleGenerateQuestion}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white"
          >
            <Sparkles className="w-4 h-4" />
            <span>{genLoading ? 'Generating Question...' : 'New Interview Question'}</span>
          </button>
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
      </section>

      {/* Active Question & Answer Form */}
      {question && (
        <form
          onSubmit={handleEvaluateAnswer}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              {track} · {difficulty} Question
            </span>
            <p className="mt-1.5 font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
              {question}
            </p>
            {focusAreas.length > 0 && (
              <p className="mt-1 text-xs text-slate-500">
                Key evaluation concepts: {focusAreas.join(' · ')}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Your Answer
            </label>
            <textarea
              rows={5}
              required
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Write a clear, structured explanation covering definitions, examples, edge cases, and practical usage..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={evalLoading || answer.trim().length < 10}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{evalLoading ? 'Evaluating Answer...' : 'Submit for AI Evaluation'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Evaluation Scorecard */}
      {latestResult && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500">Overall Answer Score</p>
              <p className="mt-1 font-display text-3xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                {latestResult.overallScore}
                <span className="text-sm font-normal text-slate-400"> / 100</span>
              </p>
            </div>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rubricData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="metric" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} hide />
                  <Tooltip />
                  <Bar dataKey="score" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 text-xs sm:text-sm">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">Feedback</h3>
              <p className="mt-1 text-slate-600 dark:text-slate-300 leading-relaxed">
                {latestResult.feedback}
              </p>
            </div>
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <h3 className="font-semibold text-indigo-600 dark:text-indigo-400">
                Correct Concept Explanation
              </h3>
              <p className="mt-1 text-slate-600 dark:text-slate-300 leading-relaxed">
                {latestResult.correctExplanation}
              </p>
            </div>
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <h3 className="font-semibold text-emerald-700 dark:text-emerald-400">
                Suggested High-Scoring Answer
              </h3>
              <p className="mt-1 text-slate-600 dark:text-slate-300 leading-relaxed">
                {latestResult.suggestedAnswer}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* History & Progress Tracking */}
      {studentHistory.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h3 className="font-display text-sm font-semibold mb-3">
              Mock Interview Score Progress
            </h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={progressTrend}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="session" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="score" stroke="#4f46e5" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-sm font-semibold">
                Interview Practice History ({studentHistory.length})
              </h3>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-64 overflow-y-auto text-xs">
              {[...studentHistory].reverse().map((item) => (
                <div
                  key={item.id}
                  onClick={() => setLatestResult(item)}
                  className="p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer flex items-start justify-between gap-3"
                >
                  <div>
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                      {item.track}
                    </span>
                    <span className="ml-2 text-slate-400 font-mono">
                      {item.createdAtIso.slice(0, 10)}
                    </span>
                    <p className="mt-0.5 text-slate-800 dark:text-slate-200 line-clamp-1">
                      {item.question}
                    </p>
                  </div>
                  <span className="font-mono font-bold tabular-nums text-sm shrink-0">
                    {item.overallScore}/100
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
