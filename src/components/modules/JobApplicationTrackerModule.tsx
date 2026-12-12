import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  APPLICATION_SOURCES,
  APPLICATION_STATUSES,
  ApplicationSource,
  ApplicationStatus,
  JobApplication,
  Student,
  UserRole,
  generateRecordId,
} from '../../types/placement';
import {
  createApplicationRecord,
  deleteCollectionDoc,
  updateApplicationRecord,
} from '../../services/firestoreService';

interface JobApplicationTrackerModuleProps {
  applications: JobApplication[];
  students: Student[];
  role: UserRole;
  currentUid: string;
}

export const JobApplicationTrackerModule: React.FC<JobApplicationTrackerModuleProps> = ({
  applications,
  students,
  role,
  currentUid,
}) => {
  const canEdit = role === 'Admin' || role === 'Placement Executive';
  const canDelete = role === 'Admin';

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<JobApplication | null>(null);

  const [studentId, setStudentId] = useState(students[0]?.id ?? '');
  const [company, setCompany] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [location, setLocation] = useState('');
  const [packageLpa, setPackageLpa] = useState(5.5);
  const [source, setSource] = useState<ApplicationSource>('Institute Drive');
  const [appliedDate, setAppliedDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<ApplicationStatus>('Applied');
  const [followUpDate, setFollowUpDate] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...applications]
      .filter((app) => {
        if (statusFilter !== 'ALL' && app.status !== statusFilter) return false;
        if (!q) return true;
        return (
          app.company.toLowerCase().includes(q) ||
          app.roleTitle.toLowerCase().includes(q) ||
          app.studentName.toLowerCase().includes(q) ||
          app.studentId.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.appliedDate.localeCompare(a.appliedDate));
  }, [applications, searchQuery, statusFilter]);

  const metrics = useMemo(() => {
    return {
      total: applications.length,
      shortlistedOrAssessment: applications.filter(
        (a) => a.status === 'Shortlisted' || a.status === 'Assessment'
      ).length,
      interviewing: applications.filter((a) => a.status === 'Interviewing').length,
      offers: applications.filter((a) => a.status === 'Offer').length,
    };
  }, [applications]);

  const openAdd = () => {
    setEditing(null);
    setStudentId(students[0]?.id ?? '');
    setCompany('');
    setRoleTitle('');
    setLocation('Pune');
    setPackageLpa(5.5);
    setSource('Institute Drive');
    setAppliedDate(new Date().toISOString().slice(0, 10));
    setStatus('Applied');
    setFollowUpDate('');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (app: JobApplication) => {
    setEditing(app);
    setStudentId(app.studentId);
    setCompany(app.company);
    setRoleTitle(app.roleTitle);
    setLocation(app.location);
    setPackageLpa(app.packageLpa);
    setSource(app.source);
    setAppliedDate(app.appliedDate);
    setStatus(app.status);
    setFollowUpDate(app.followUpDate);
    setNotes(app.notes);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !roleTitle.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await updateApplicationRecord({
          ...editing,
          company: company.trim(),
          roleTitle: roleTitle.trim(),
          location: location.trim(),
          packageLpa,
          source,
          appliedDate,
          status,
          followUpDate,
          notes: notes.trim(),
        });
      } else {
        const student = students.find((s) => s.id === studentId) ?? students[0];
        if (!student) return;
        await createApplicationRecord(
          {
            id: generateRecordId('APP'),
            studentId: student.id,
            studentName: student.name,
            studentOwnerEmail: student.ownerEmail || student.email,
            company: company.trim(),
            roleTitle: roleTitle.trim(),
            location: location.trim(),
            packageLpa,
            source,
            appliedDate,
            status,
            followUpDate,
            notes: notes.trim(),
          },
          currentUid
        );
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (app: JobApplication, nextStatus: ApplicationStatus) => {
    await updateApplicationRecord({
      ...app,
      status: nextStatus,
    });
  };

  const statusTone = (st: ApplicationStatus) => {
    if (st === 'Offer') return 'text-emerald-700 dark:text-emerald-400';
    if (st === 'Interviewing') return 'text-indigo-600 dark:text-indigo-400';
    if (st === 'Shortlisted' || st === 'Assessment') return 'text-amber-700 dark:text-amber-400';
    if (st === 'Rejected') return 'text-rose-600 dark:text-rose-400';
    return 'text-slate-600 dark:text-slate-300';
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Applications
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {metrics.total}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Shortlisted / Test
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
            {metrics.shortlistedOrAssessment}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            In Interview Loop
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
            {metrics.interviewing}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Offers Extended
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {metrics.offers}
          </p>
        </div>
      </div>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search company, role, student..."
                aria-label="Search applications"
                className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter applications by status"
              className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
            >
              <option value="ALL">All Statuses</option>
              {APPLICATION_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={openAdd}
              disabled={students.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Application</span>
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No job applications tracked for this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 pl-5 pr-3">Candidate</th>
                  <th className="py-3 px-3">Company & Role</th>
                  <th className="py-3 px-3">Source & CTC</th>
                  <th className="py-3 px-3">Applied / Follow-Up</th>
                  <th className="py-3 px-3">Pipeline Status</th>
                  {(canEdit || canDelete) && (
                    <th className="py-3 pl-3 pr-5 text-right">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filtered.map((app) => (
                  <tr
                    key={app.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {app.studentName}
                      </div>
                      <div className="font-mono text-xs tabular-nums text-indigo-600 dark:text-indigo-400">
                        {app.studentId}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 min-w-[200px]">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {app.company}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {app.roleTitle} · {app.location || 'Remote'}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="text-slate-800 dark:text-slate-200">{app.source}</div>
                      <div className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {app.packageLpa} LPA
                      </div>
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap font-mono text-xs tabular-nums">
                      <div className="text-slate-800 dark:text-slate-200">{app.appliedDate}</div>
                      <div className="text-slate-400 dark:text-slate-500">
                        {app.followUpDate ? `Follow-up ${app.followUpDate}` : 'No follow-up'}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {canEdit ? (
                        <select
                          value={app.status}
                          onChange={(e) =>
                            handleStatusChange(app, e.target.value as ApplicationStatus)
                          }
                          aria-label={`Pipeline status for ${app.company}`}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 ${statusTone(
                            app.status
                          )}`}
                        >
                          {APPLICATION_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className={`text-xs font-medium ${statusTone(app.status)}`}>
                          {app.status}
                        </span>
                      )}
                    </td>

                    {(canEdit || canDelete) && (
                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => openEdit(app)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => deleteCollectionDoc('applications', app.id)}
                              className="p-1.5 rounded-md border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                              aria-label={`Delete application at ${app.company}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                {editing ? 'Update Job Application' : 'Track New Job Application'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="overflow-y-auto p-6 space-y-4">
              {!editing && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Student
                  </label>
                  <select
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.id} · {s.name} ({s.technology})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. Persistent Systems"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Role Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    placeholder="e.g. Java Software Engineer"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Location
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Pune"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Package (LPA)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    step="0.1"
                    value={packageLpa}
                    onChange={(e) => setPackageLpa(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Source
                  </label>
                  <select
                    value={source}
                    onChange={(e) => setSource(e.target.value as ApplicationSource)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {APPLICATION_SOURCES.map((src) => (
                      <option key={src} value={src}>
                        {src}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {APPLICATION_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Applied Date
                  </label>
                  <input
                    type="date"
                    required
                    value={appliedDate}
                    onChange={(e) => setAppliedDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Follow-Up Date
                  </label>
                  <input
                    type="date"
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Application Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
