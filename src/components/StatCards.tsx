import React from 'react';
import { Student, getStageIndex } from '../types/placement';

interface StatCardsProps {
  students: Student[];
}

export const StatCards: React.FC<StatCardsProps> = ({ students }) => {
  const totalStudents = students.length;

  // Stages 1..8 ("Placement Pool" through "Offer Received") represent students actively inside the placement pool pipeline
  const inPlacementPool = students.filter((s) => {
    const idx = getStageIndex(s.stage);
    return idx >= 1 && idx <= 8;
  }).length;

  const activeJobSeekers = students.filter(
    (s) => s.jobSearchStatus === 'Active'
  ).length;

  const inactiveCount = students.filter(
    (s) => s.jobSearchStatus === 'Inactive'
  ).length;

  const placedCount = students.filter((s) => s.stage === 'Placed').length;
  const joinedCount = students.filter((s) => s.stage === 'Joined').length;

  const metrics = [
    {
      label: 'Total Students',
      value: totalStudents,
      subtext: 'All registered profiles',
      tone: 'text-slate-900 dark:text-slate-100',
    },
    {
      label: 'In Placement Pool',
      value: inPlacementPool,
      subtext: 'Pool to Offer stages',
      tone: 'text-indigo-600 dark:text-indigo-400',
    },
    {
      label: 'Active Job Seekers',
      value: activeJobSeekers,
      subtext: 'Available for drives',
      tone: 'text-emerald-700 dark:text-emerald-400',
    },
    {
      label: 'Inactive',
      value: inactiveCount,
      subtext: 'Paused or on hold',
      tone: 'text-amber-700 dark:text-amber-400',
    },
    {
      label: 'Placed',
      value: placedCount,
      subtext: 'Offer accepted',
      tone: 'text-emerald-700 dark:text-emerald-400',
    },
    {
      label: 'Joined',
      value: joinedCount,
      subtext: 'Onboarded at company',
      tone: 'text-slate-900 dark:text-slate-100',
    },
  ];

  return (
    <section
      aria-label="Placement Pool Summary Metrics"
      className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4"
    >
      {metrics.map((metric) => (
        <div
          key={metric.label}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
            {metric.label}
          </p>
          <p
            className={`mt-2 font-display text-2xl font-bold tabular-nums tracking-tight ${metric.tone}`}
          >
            {metric.value}
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500 truncate">
            {metric.subtext}
          </p>
        </div>
      ))}
    </section>
  );
};
