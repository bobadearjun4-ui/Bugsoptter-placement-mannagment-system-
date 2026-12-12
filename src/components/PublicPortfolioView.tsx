import React, { useEffect, useState } from 'react';
import { Award, ExternalLink, Lock, Moon, Sun } from 'lucide-react';
import { PublicPortfolio } from '../types/placement';
import { getPublicPortfolioBySlug } from '../services/firestoreService';

interface PublicPortfolioViewProps {
  slug: string;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onReturnHome: () => void;
}

export const PublicPortfolioView: React.FC<PublicPortfolioViewProps> = ({
  slug,
  theme,
  onToggleTheme,
  onReturnHome,
}) => {
  const [portfolio, setPortfolio] = useState<PublicPortfolio | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getPublicPortfolioBySlug(slug).then((data) => {
      if (!active) return;
      setPortfolio(data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [slug]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img
            src="/assets/aistudio/image_1ba7a908.png"
            alt="Bug Spotter logo"
            className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 bg-slate-950"
          />
          <div>
            <span className="font-display text-base font-bold block">Bug Spotter</span>
            <span className="text-xs text-slate-500 block">Verified Candidate Portfolio</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 inline-flex items-center gap-1.5"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
          <button
            type="button"
            onClick={onReturnHome}
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
          >
            Portal Sign In
          </button>
        </div>
      </header>

      <main className="flex-1 p-6 max-w-4xl w-full mx-auto">
        {loading ? (
          <div className="py-20 text-center text-sm text-slate-500">
            Loading candidate portfolio...
          </div>
        ) : !portfolio ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
            <Lock className="w-8 h-8 text-slate-400 mx-auto" />
            <h1 className="font-display text-lg font-bold">Portfolio Not Publicly Shared</h1>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              This portfolio link either does not exist or the student has disabled public sharing.
            </p>
            <button
              type="button"
              onClick={onReturnHome}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white"
            >
              Return to Bug Spotter Portal
            </button>
          </div>
        ) : (
          <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold">{portfolio.name}</h1>
                <p className="mt-1 text-sm text-indigo-600 dark:text-indigo-400 font-medium">
                  {portfolio.technology} · Batch {portfolio.batch}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Placement Status: {portfolio.placementStatus}
                  {portfolio.placedCompany ? ` · ${portfolio.placedCompany}` : ''}
                </p>
              </div>
              <div className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-right">
                <span className="text-xs text-slate-500 flex items-center justify-end gap-1">
                  <Award className="w-3.5 h-3.5 text-indigo-500" /> Readiness Score
                </span>
                <span className="font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {portfolio.readinessScore}/100
                </span>
              </div>
            </div>

            {portfolio.education && (
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Education
                </h2>
                <p className="text-sm text-slate-800 dark:text-slate-200">{portfolio.education}</p>
              </section>
            )}

            {portfolio.skills.length > 0 && (
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Technical Skills
                </h2>
                <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                  {portfolio.skills.join(' · ')}
                </p>
              </section>
            )}

            {portfolio.projects && (
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Projects
                </h2>
                <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                  {portfolio.projects}
                </p>
              </section>
            )}

            {portfolio.certifications.length > 0 && (
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Certifications
                </h2>
                <ul className="list-disc pl-5 text-sm text-slate-700 dark:text-slate-300 space-y-1">
                  {portfolio.certifications.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </section>
            )}

            {portfolio.achievements && (
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Achievements
                </h2>
                <p className="text-sm text-slate-700 dark:text-slate-300">{portfolio.achievements}</p>
              </section>
            )}

            <section className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-3">
              {portfolio.githubUrl && (
                <a
                  href={portfolio.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <span>GitHub</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {portfolio.linkedinUrl && (
                <a
                  href={portfolio.linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <span>LinkedIn</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {portfolio.resumeUrl && (
                <a
                  href={portfolio.resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
                >
                  <span>Resume Link</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </section>
          </article>
        )}
      </main>
    </div>
  );
};
