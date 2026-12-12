import React, { useMemo } from 'react';
import { Download } from 'lucide-react';
import {
  ImprovementItem,
  InterviewRecord,
  JobApplication,
  PLACEMENT_STAGES,
  PlacementRecord,
  Student,
  UserRole,
} from '../../types/placement';

interface DashboardReportsModuleProps {
  students: Student[];
  improvements: ImprovementItem[];
  applications: JobApplication[];
  interviews: InterviewRecord[];
  placements: PlacementRecord[];
  role: UserRole;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  const neutralized = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export const DashboardReportsModule: React.FC<DashboardReportsModuleProps> = ({
  students,
  improvements,
  applications,
  interviews,
  placements,
  role,
}) => {
  const kpis = useMemo(() => {
    const total = students.length;
    const placedOrJoined = students.filter(
      (s) => s.stage === 'Placed' || s.stage === 'Joined'
    ).length;
    const placementRate = total > 0 ? Math.round((placedOrJoined / total) * 100) : 0;

    const validOffers = placements.filter((p) => p.offerStatus !== 'Declined');
    const avgPackage =
      validOffers.length > 0
        ? Math.round(
            (validOffers.reduce((sum, p) => sum + p.packageLpa, 0) / validOffers.length) * 10
          ) / 10
        : 0;

    const scheduledInterviews = interviews.filter((i) => i.outcome === 'Scheduled').length;
    const openImprovements = improvements.filter((i) => i.status !== 'Resolved').length;

    return {
      total,
      placedOrJoined,
      placementRate,
      avgPackage,
      scheduledInterviews,
      openImprovements,
      totalApplications: applications.length,
    };
  }, [students, placements, interviews, improvements, applications]);

  const stageBreakdown = useMemo(() => {
    const maxCount = Math.max(
      1,
      ...PLACEMENT_STAGES.map(
        (stage) => students.filter((s) => s.stage === stage).length
      )
    );
    return PLACEMENT_STAGES.map((stage, idx) => {
      const count = students.filter((s) => s.stage === stage).length;
      const barPct = Math.round((count / maxCount) * 100);
      return { stage, order: idx + 1, count, barPct };
    });
  }, [students]);

  const techBreakdown = useMemo(() => {
    const groups = new Map<
      string,
      { total: number; active: number; placed: number; readinessSum: number }
    >();

    for (const s of students) {
      const current = groups.get(s.technology) ?? {
        total: 0,
        active: 0,
        placed: 0,
        readinessSum: 0,
      };
      current.total += 1;
      if (s.jobSearchStatus === 'Active') current.active += 1;
      if (s.stage === 'Placed' || s.stage === 'Joined') current.placed += 1;
      current.readinessSum += Math.round(
        (s.technicalScore + s.communicationScore + s.resumeScore) / 3
      );
      groups.set(s.technology, current);
    }

    return Array.from(groups.entries())
      .map(([technology, stats]) => ({
        technology,
        ...stats,
        avgReadiness:
          stats.total > 0 ? Math.round(stats.readinessSum / stats.total) : 0,
      }))
      .sort((a, b) => b.total - a.total);
  }, [students]);

  const executiveBreakdown = useMemo(() => {
    const groups = new Map<
      string,
      { assigned: number; active: number; placed: number }
    >();

    for (const s of students) {
      const exec = s.assignedExecutive || 'Unassigned';
      const current = groups.get(exec) ?? { assigned: 0, active: 0, placed: 0 };
      current.assigned += 1;
      if (s.jobSearchStatus === 'Active') current.active += 1;
      if (s.stage === 'Placed' || s.stage === 'Joined') current.placed += 1;
      groups.set(exec, current);
    }

    return Array.from(groups.entries())
      .map(([executive, stats]) => ({ executive, ...stats }))
      .sort((a, b) => b.assigned - a.assigned);
  }, [students]);

  const handleExportCsv = () => {
    const headers = [
      'Student ID',
      'Name',
      'Technology',
      'Batch',
      'Executive',
      'Job Search Status',
      'Current Stage',
      'Technical Score',
      'Communication Score',
      'Resume Score',
      'LinkedIn Score',
      'Naukri Completeness',
    ];

    const rows = students.map((s) =>
      [
        s.id,
        s.name,
        s.technology,
        s.batch,
        s.assignedExecutive,
        s.jobSearchStatus,
        s.stage,
        s.technicalScore,
        s.communicationScore,
        s.resumeScore,
        s.linkedinScore,
        s.naukriCompleteness,
      ]
        .map(escapeCsvCell)
        .join(',')
    );

    const csvContent = [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bug-spotter-placement-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {role === 'Student'
            ? 'Your live placement funnel & readiness report'
            : 'Real-time institute placement funnel, cohort readiness, and executive metrics'}
        </p>

        {students.length > 0 && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV Report</span>
          </button>
        )}
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Placement Conversion
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {kpis.placementRate}%
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500 tabular-nums">
            {kpis.placedOrJoined} of {kpis.total} placed / joined
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Average Package
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
            {kpis.avgPackage} LPA
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500 tabular-nums">
            Across {placements.length} recorded offers
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Active Pipeline Activity
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {kpis.totalApplications}
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500 tabular-nums">
            {kpis.scheduledInterviews} scheduled interviews
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Open Action Items
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
            {kpis.openImprovements}
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            Coaching tasks pending
          </p>
        </div>
      </div>

      {/* 11-Stage Funnel Distribution */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
          11-Stage Placement Funnel Distribution
        </h2>
        <div className="space-y-3">
          {stageBreakdown.map((item) => (
            <div key={item.stage} className="grid grid-cols-12 items-center gap-3 text-xs">
              <div className="col-span-5 sm:col-span-4 flex items-center gap-2 min-w-0">
                <span className="font-mono tabular-nums text-slate-400 dark:text-slate-500 shrink-0">
                  {String(item.order).padStart(2, '0')}
                </span>
                <span className="text-slate-800 dark:text-slate-200 truncate">
                  {item.stage}
                </span>
              </div>
              <div className="col-span-5 sm:col-span-7 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-300"
                  style={{ width: `${item.count > 0 ? Math.max(4, item.barPct) : 0}%` }}
                />
              </div>
              <div className="col-span-2 sm:col-span-1 text-right font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                {item.count}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Technology & Executive Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Technology Track Summary
            </h2>
          </div>
          {techBreakdown.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No technology cohorts available.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pl-5 pr-3">Technology</th>
                    <th className="py-2.5 px-3 text-right">Students</th>
                    <th className="py-2.5 px-3 text-right">Active</th>
                    <th className="py-2.5 px-3 text-right">Placed</th>
                    <th className="py-2.5 pl-3 pr-5 text-right">Avg Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {techBreakdown.map((row) => (
                    <tr key={row.technology}>
                      <td className="py-3 pl-5 pr-3 font-medium text-slate-900 dark:text-slate-100">
                        {row.technology}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">
                        {row.total}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-indigo-600 dark:text-indigo-400">
                        {row.active}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-emerald-700 dark:text-emerald-400">
                        {row.placed}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right font-mono text-xs tabular-nums">
                        {row.avgReadiness}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Placement Executive Workload
            </h2>
          </div>
          {executiveBreakdown.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No executive assignments available.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pl-5 pr-3">Executive</th>
                    <th className="py-2.5 px-3 text-right">Assigned</th>
                    <th className="py-2.5 px-3 text-right">Active Seekers</th>
                    <th className="py-2.5 pl-3 pr-5 text-right">Placed / Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {executiveBreakdown.map((row) => (
                    <tr key={row.executive}>
                      <td className="py-3 pl-5 pr-3 font-medium text-slate-900 dark:text-slate-100">
                        {row.executive}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">
                        {row.assigned}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-indigo-600 dark:text-indigo-400">
                        {row.active}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right font-mono text-xs tabular-nums text-emerald-700 dark:text-emerald-400">
                        {row.placed}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
