import React, { useMemo, useState } from 'react';
import { AlertCircle, Bot, Send } from 'lucide-react';
import { JobOpening, Student, UserRole } from '../../types/placement';
import { chatCareerMentorApi } from '../../services/apiClient';

interface AiCareerMentorModuleProps {
  students: Student[];
  jobOpenings: JobOpening[];
  role: UserRole;
}

const QUICK_PROMPTS = [
  'Which skills should I learn next?',
  'How can I improve my resume?',
  'Which jobs match my profile?',
  'How should I prepare for interviews?',
  'Create a 30-day study plan',
  'Explain my skill gaps',
  'Suggest suitable career paths',
];

export const AiCareerMentorModule: React.FC<AiCareerMentorModuleProps> = ({
  students,
  jobOpenings,
  role,
}) => {
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id ?? '');
  const [messages, setMessages] = useState<
    { role: 'user' | 'assistant'; text: string }[]
  >([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) ?? students[0],
    [students, selectedStudentId]
  );

  const openJobsSummary = useMemo(
    () =>
      jobOpenings
        .filter((j) => j.status === 'Open')
        .slice(0, 8)
        .map((j) => ({
          title: j.title,
          companyName: j.companyName,
          requiredSkills: j.requiredSkills,
          packageLpa: j.packageLpa,
        })),
    [jobOpenings]
  );

  const sendMessage = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || !selectedStudent || loading) return;
    setError('');
    const nextHistory = [...messages, { role: 'user' as const, text: trimmed }];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await chatCareerMentorApi({
        student: selectedStudent,
        message: trimmed,
        history: messages,
        openJobs: openJobsSummary,
      });
      setMessages([...nextHistory, { role: 'assistant', text: res.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Career Mentor unavailable.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold flex items-center gap-2">
            <Bot className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>Personalized AI Career Mentor</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Guided strictly by {selectedStudent ? `${selectedStudent.name}'s` : 'your'} authorized profile, scores, and current open job requisitions.
          </p>
        </div>

        {role !== 'Student' && students.length > 0 && (
          <select
            value={selectedStudent?.id ?? ''}
            onChange={(e) => {
              setSelectedStudentId(e.target.value);
              setMessages([]);
            }}
            aria-label="Select student for career mentor"
            className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.id})
              </option>
            ))}
          </select>
        )}
      </section>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col min-h-[520px]">
        {/* Quick Prompts */}
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={loading || !selectedStudent}
              onClick={() => void sendMessage(q)}
              className="px-2.5 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Message Feed */}
        <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[420px]">
          {messages.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 max-w-md mx-auto">
              Ask any question about skills, resume upgrades, interview prep, or choose a quick prompt above to get advice tailored to{' '}
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {selectedStudent?.name ?? 'your profile'}
              </span>
              .
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-xs sm:text-sm whitespace-pre-wrap leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))
          )}
          {loading && (
            <div className="text-xs text-slate-400">Career Mentor is thinking...</div>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mx-4 mb-2 px-3 py-2 text-xs rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="p-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask your AI Career Mentor..."
            className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
          <button
            type="submit"
            disabled={loading || !input.trim() || !selectedStudent}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};
