import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  DEFAULT_READINESS_WEIGHTS,
  ImprovementItem,
  InterviewRecord,
  JobApplication,
  JobSearchActivity,
  MockInterviewRecord,
  PLACEMENT_STAGES,
  PlacementRecord,
  ReadinessWeights,
  Student,
  UserRole,
  computeStudentReadiness,
  getStageIndex,
} from '../../types/placement';

interface DashboardReportsModuleProps {
  students: Student[];
  improvements: ImprovementItem[];
  activities: JobSearchActivity[];
  applications: JobApplication[];
  interviews: InterviewRecord[];
  placements: PlacementRecord[];
  mockInterviews?: MockInterviewRecord[];
  readinessWeights?: ReadinessWeights;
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
  activities,
  applications,
  interviews,
  placements,
  mockInterviews = [],
  readinessWeights = DEFAULT_READINESS_WEIGHTS,
  role,
}) => {
  const [exportingType, setExportingType] = useState<'excel' | 'pdf' | null>(null);

  const readinessByStudentId = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of students) {
      const b = computeStudentReadiness(
        s,
        activities,
        applications,
        mockInterviews,
        readinessWeights
      );
      map.set(s.id, b.overall);
    }
    return map;
  }, [students, activities, applications, mockInterviews, readinessWeights]);

  const kpis = useMemo(() => {
    const totalStudents = students.length;
    const eligibleStudents = students.filter(
      (s) =>
        (readinessByStudentId.get(s.id) ?? 0) >= 65 ||
        getStageIndex(s.stage) >= 1
    ).length;
    const placedStudents = students.filter(
      (s) => s.stage === 'Placed' || s.stage === 'Joined'
    ).length;
    const notPlacedStudents = Math.max(0, totalStudents - placedStudents);
    const placementPct =
      totalStudents > 0 ? Math.round((placedStudents / totalStudents) * 100) : 0;

    const validOffers = placements.filter((p) => p.offerStatus !== 'Declined');
    const highestPackage =
      validOffers.length > 0
        ? Math.max(...validOffers.map((p) => p.packageLpa))
        : 0;
    const avgPackage =
      validOffers.length > 0
        ? Math.round(
            (validOffers.reduce((sum, p) => sum + p.packageLpa, 0) / validOffers.length) *
              10
          ) / 10
        : 0;

    const acceptedOrJoined = validOffers.filter(
      (p) => p.offerStatus === 'Offer Accepted' || p.offerStatus === 'Joined'
    ).length;
    const offerConversionRate =
      placements.length > 0
        ? Math.round((acceptedOrJoined / placements.length) * 100)
        : 0;

    const scheduledInterviews = interviews.filter((i) => i.outcome === 'Scheduled').length;
    const openImprovements = improvements.filter((i) => i.status !== 'Resolved').length;

    return {
      totalStudents,
      eligibleStudents,
      placedStudents,
      notPlacedStudents,
      placementPct,
      highestPackage,
      avgPackage,
      offerConversionRate,
      scheduledInterviews,
      openImprovements,
      totalApplications: applications.length,
    };
  }, [
    students,
    readinessByStudentId,
    placements,
    interviews,
    improvements,
    applications,
  ]);

  const stageBreakdown = useMemo(() => {
    return PLACEMENT_STAGES.map((stage, idx) => ({
      stage,
      shortStage: `${idx + 1}. ${stage.split(' ')[0]}`,
      count: students.filter((s) => s.stage === stage).length,
    }));
  }, [students]);

  const companyBreakdown = useMemo(() => {
    const map = new Map<string, { company: string; offers: number; avgLpaSum: number }>();
    for (const p of placements) {
      if (p.offerStatus === 'Declined') continue;
      const cur = map.get(p.company) ?? { company: p.company, offers: 0, avgLpaSum: 0 };
      cur.offers += 1;
      cur.avgLpaSum += p.packageLpa;
      map.set(p.company, cur);
    }
    return Array.from(map.values())
      .map((c) => ({
        company: c.company,
        offers: c.offers,
        avgLpa: Math.round((c.avgLpaSum / c.offers) * 10) / 10,
      }))
      .sort((a, b) => b.offers - a.offers);
  }, [placements]);

  const monthlyTrend = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of placements) {
      if (p.offerStatus === 'Declined') continue;
      const ym = (p.offerDate || '').slice(0, 7);
      if (!ym) continue;
      map.set(ym, (map.get(ym) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([month, offers]) => ({ month, offers }));
  }, [placements]);

  const readinessDistribution = useMemo(() => {
    const buckets = [
      { bucket: 'Needs Focus (<50)', count: 0 },
      { bucket: 'Developing (50-69)', count: 0 },
      { bucket: 'Ready (70-84)', count: 0 },
      { bucket: 'Top Tier (85+)', count: 0 },
    ];
    for (const s of students) {
      const score = readinessByStudentId.get(s.id) ?? 0;
      if (score < 50) buckets[0].count += 1;
      else if (score < 70) buckets[1].count += 1;
      else if (score < 85) buckets[2].count += 1;
      else buckets[3].count += 1;
    }
    return buckets;
  }, [students, readinessByStudentId]);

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
      current.readinessSum += readinessByStudentId.get(s.id) ?? 0;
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
  }, [students, readinessByStudentId]);

  const executiveBreakdown = useMemo(() => {
    const groups = new Map<
      string,
      { assigned: number; active: number; placed: number; readinessSum: number }
    >();

    for (const s of students) {
      const exec = s.assignedExecutive || 'Unassigned';
      const current = groups.get(exec) ?? {
        assigned: 0,
        active: 0,
        placed: 0,
        readinessSum: 0,
      };
      current.assigned += 1;
      if (s.jobSearchStatus === 'Active') current.active += 1;
      if (s.stage === 'Placed' || s.stage === 'Joined') current.placed += 1;
      current.readinessSum += readinessByStudentId.get(s.id) ?? 0;
      groups.set(exec, current);
    }

    return Array.from(groups.entries())
      .map(([executive, stats]) => ({
        executive,
        ...stats,
        avgReadiness:
          stats.assigned > 0 ? Math.round(stats.readinessSum / stats.assigned) : 0,
      }))
      .sort((a, b) => b.assigned - a.assigned);
  }, [students, readinessByStudentId]);

  const handleExportCsv = () => {
    const headers = [
      'Student ID',
      'Name',
      'Technology',
      'Batch',
      'Executive',
      'Job Search Status',
      'Current Stage',
      'Readiness Score',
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
        readinessByStudentId.get(s.id) ?? 0,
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

  const handleExportExcel = async () => {
    setExportingType('excel');
    try {
      const { default: writeXlsxFile } = await import('write-excel-file/browser');
      const headerRow = [
        { value: 'Student ID', fontWeight: 'bold' as const },
        { value: 'Candidate Name', fontWeight: 'bold' as const },
        { value: 'Technology', fontWeight: 'bold' as const },
        { value: 'Batch', fontWeight: 'bold' as const },
        { value: 'Executive', fontWeight: 'bold' as const },
        { value: 'Stage', fontWeight: 'bold' as const },
        { value: 'Readiness', fontWeight: 'bold' as const },
        { value: 'Technical', fontWeight: 'bold' as const },
        { value: 'Communication', fontWeight: 'bold' as const },
        { value: 'Resume', fontWeight: 'bold' as const },
      ];

      const dataRows = students.map((s) => [
        { value: s.id, type: String },
        { value: s.name, type: String },
        { value: s.technology, type: String },
        { value: s.batch, type: String },
        { value: s.assignedExecutive, type: String },
        { value: s.stage, type: String },
        { value: readinessByStudentId.get(s.id) ?? 0, type: Number },
        { value: s.technicalScore, type: Number },
        { value: s.communicationScore, type: Number },
        { value: s.resumeScore, type: Number },
      ]);

      await writeXlsxFile([headerRow, ...dataRows], {
        sheet: 'Placement Analytics',
      }).toFile(`bug-spotter-placement-analytics-${new Date().toISOString().slice(0, 10)}.xlsx`);
    } finally {
      setExportingType(null);
    }
  };

  const handleExportPdf = async () => {
    setExportingType('pdf');
    try {
      const [{ jsPDF }, { default: autoTable }] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable'),
      ]);
      const doc = new jsPDF({ orientation: 'landscape' });
      doc.setFontSize(16);
      doc.text('Bug Spotter — Placement Analytics Report', 14, 16);
      doc.setFontSize(10);
      doc.text(
        `Generated ${new Date().toISOString().slice(0, 10)} | Total: ${kpis.totalStudents} | Placed: ${kpis.placedStudents} (${kpis.placementPct}%) | Highest: ${kpis.highestPackage} LPA | Avg: ${kpis.avgPackage} LPA`,
        14,
        23
      );

      autoTable(doc, {
        startY: 29,
        head: [
          [
            'ID',
            'Name',
            'Technology',
            'Batch',
            'Executive',
            'Stage',
            'Readiness',
            'Tech',
            'Comm',
            'Resume',
          ],
        ],
        body: students.map((s) => [
          s.id,
          s.name,
          s.technology,
          s.batch,
          s.assignedExecutive,
          s.stage,
          `${readinessByStudentId.get(s.id) ?? 0}/100`,
          s.technicalScore,
          s.communicationScore,
          s.resumeScore,
        ]),
        styles: { fontSize: 8 },
      });

      doc.save(`bug-spotter-placement-report-${new Date().toISOString().slice(0, 10)}.pdf`);
    } finally {
      setExportingType(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {role === 'Student'
            ? 'Your live placement analytics & readiness metrics'
            : 'Real-time placement intelligence computed strictly from verified database records'}
        </p>

        {students.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleExportExcel()}
              disabled={exportingType !== null}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 disabled:opacity-60 transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{exportingType === 'excel' ? 'Exporting Excel...' : 'Export Excel'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleExportPdf()}
              disabled={exportingType !== null}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg border border-indigo-200 dark:border-indigo-900/60 bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 disabled:opacity-60 transition-colors"
            >
              <FileText className="w-4 h-4" />
              <span>{exportingType === 'pdf' ? 'Exporting PDF...' : 'Export PDF'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>CSV</span>
            </button>
          </div>
        )}
      </div>

      {/* Executive KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Total &amp; Eligible Students</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums">
            {kpis.totalStudents}{' '}
            <span className="text-sm font-normal text-slate-400">
              / {kpis.eligibleStudents} eligible
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            {kpis.notPlacedStudents} awaiting placement
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Placed Students &amp; Rate</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {kpis.placedStudents}{' '}
            <span className="text-sm font-normal">({kpis.placementPct}%)</span>
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            Offer acceptance rate: {kpis.offerConversionRate}%
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Highest &amp; Average Package</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
            {kpis.highestPackage} LPA
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            Average: {kpis.avgPackage} LPA across {placements.length} offers
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Pipeline Activity</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums">
            {kpis.totalApplications}
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            {kpis.scheduledInterviews} scheduled interviews · {kpis.openImprovements} tasks
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h2 className="font-display text-base font-semibold mb-4">
            11-Stage Placement Funnel
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageBreakdown}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="shortStage" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Students" fill="#4f46e5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h2 className="font-display text-base font-semibold mb-4">
            Student Readiness Score Distribution
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={readinessDistribution}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="bucket" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Students" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h2 className="font-display text-base font-semibold mb-4">
            Monthly Placement Trends
          </h2>
          {monthlyTrend.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-sm text-slate-400">
              Record placement offers with offer dates to plot monthly trends.
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyTrend}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="offers"
                    name="Offers"
                    stroke="#10b981"
                    fill="#10b981"
                    fillOpacity={0.2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h2 className="font-display text-base font-semibold mb-4">
            Company-Wise Placements
          </h2>
          {companyBreakdown.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-sm text-slate-400">
              No company offers recorded yet.
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={companyBreakdown} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="company" width={120} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="offers" name="Offers" fill="#10b981" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Technology & Executive Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold">Technology-Wise Placements</h2>
          </div>
          {techBreakdown.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No technology cohorts available.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs font-medium text-slate-500">
                    <th className="py-2.5 pl-5 pr-3">Technology</th>
                    <th className="py-2.5 px-3 text-right">Students</th>
                    <th className="py-2.5 px-3 text-right">Active</th>
                    <th className="py-2.5 px-3 text-right">Placed</th>
                    <th className="py-2.5 pl-3 pr-5 text-right">Avg Readiness</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {techBreakdown.map((row) => (
                    <tr key={row.technology}>
                      <td className="py-3 pl-5 pr-3 font-medium">{row.technology}</td>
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
                        {row.avgReadiness}/100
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
            <h2 className="font-display text-base font-semibold">
              Executive-Wise Performance
            </h2>
          </div>
          {executiveBreakdown.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No executive assignments available.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs font-medium text-slate-500">
                    <th className="py-2.5 pl-5 pr-3">Executive</th>
                    <th className="py-2.5 px-3 text-right">Assigned</th>
                    <th className="py-2.5 px-3 text-right">Active</th>
                    <th className="py-2.5 px-3 text-right">Placed</th>
                    <th className="py-2.5 pl-3 pr-5 text-right">Avg Readiness</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {executiveBreakdown.map((row) => (
                    <tr key={row.executive}>
                      <td className="py-3 pl-5 pr-3 font-medium">{row.executive}</td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">
                        {row.assigned}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-indigo-600 dark:text-indigo-400">
                        {row.active}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-emerald-700 dark:text-emerald-400">
                        {row.placed}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right font-mono text-xs tabular-nums">
                        {row.avgReadiness}/100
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
