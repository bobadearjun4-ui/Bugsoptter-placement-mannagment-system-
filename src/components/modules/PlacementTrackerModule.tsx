import React, { useMemo, useState } from 'react';
import { Lock, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  OFFER_STATUSES,
  OfferStatus,
  PlacementRecord,
  Student,
  UserRole,
  generateRecordId,
} from '../../types/placement';
import {
  createPlacementRecord,
  deleteCollectionDoc,
  updatePlacementRecord,
  updateStudentRecord,
} from '../../services/firestoreService';

interface PlacementTrackerModuleProps {
  placements: PlacementRecord[];
  students: Student[];
  role: UserRole;
  currentUid: string;
}

export const PlacementTrackerModule: React.FC<PlacementTrackerModuleProps> = ({
  placements,
  students,
  role,
  currentUid,
}) => {
  const canEdit = role === 'Admin' || role === 'Placement Executive';
  const canDelete = role === 'Admin';

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PlacementRecord | null>(null);

  const [studentId, setStudentId] = useState(students[0]?.id ?? '');
  const [company, setCompany] = useState('');
  const [roleOffered, setRoleOffered] = useState('');
  const [packageLpa, setPackageLpa] = useState(5.5);
  const [workLocation, setWorkLocation] = useState('Pune');
  const [offerDate, setOfferDate] = useState(new Date().toISOString().slice(0, 10));
  const [expectedJoiningDate, setExpectedJoiningDate] = useState('');
  const [actualJoiningDate, setActualJoiningDate] = useState('');
  const [offerStatus, setOfferStatus] = useState<OfferStatus>('Offer Received');
  const [notes, setNotes] = useState('');
  const [syncStage, setSyncStage] = useState(true);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    return [...placements]
      .filter((p) => statusFilter === 'ALL' || p.offerStatus === statusFilter)
      .sort((a, b) => b.offerDate.localeCompare(a.offerDate));
  }, [placements, statusFilter]);

  const metrics = useMemo(() => {
    const activeOffers = placements.filter((p) => p.offerStatus !== 'Declined');
    const avgLpa =
      activeOffers.length > 0
        ? Math.round(
            (activeOffers.reduce((s, p) => s + p.packageLpa, 0) / activeOffers.length) * 10
          ) / 10
        : 0;
    const highestLpa =
      activeOffers.length > 0
        ? Math.max(...activeOffers.map((p) => p.packageLpa))
        : 0;

    return {
      offersAccepted: placements.filter((p) => p.offerStatus === 'Offer Accepted').length,
      joined: placements.filter((p) => p.offerStatus === 'Joined').length,
      avgLpa,
      highestLpa,
    };
  }, [placements]);

  const openAdd = () => {
    setEditing(null);
    setStudentId(students[0]?.id ?? '');
    setCompany('');
    setRoleOffered('');
    setPackageLpa(5.5);
    setWorkLocation('Pune');
    setOfferDate(new Date().toISOString().slice(0, 10));
    setExpectedJoiningDate('');
    setActualJoiningDate('');
    setOfferStatus('Offer Received');
    setNotes('');
    setSyncStage(true);
    setModalOpen(true);
  };

  const openEdit = (record: PlacementRecord) => {
    setEditing(record);
    setStudentId(record.studentId);
    setCompany(record.company);
    setRoleOffered(record.roleOffered);
    setPackageLpa(record.packageLpa);
    setWorkLocation(record.workLocation);
    setOfferDate(record.offerDate);
    setExpectedJoiningDate(record.expectedJoiningDate);
    setActualJoiningDate(record.actualJoiningDate);
    setOfferStatus(record.offerStatus);
    setNotes(record.notes);
    setSyncStage(true);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !roleOffered.trim()) return;
    setSaving(true);
    try {
      const targetStudent = students.find(
        (s) => s.id === (editing ? editing.studentId : studentId)
      );

      if (editing) {
        await updatePlacementRecord({
          ...editing,
          company: company.trim(),
          roleOffered: roleOffered.trim(),
          packageLpa,
          workLocation: workLocation.trim(),
          offerDate,
          expectedJoiningDate,
          actualJoiningDate,
          offerStatus,
          notes: notes.trim(),
        });
      } else {
        const student = targetStudent ?? students[0];
        if (!student) return;
        await createPlacementRecord(
          {
            id: generateRecordId('PLC'),
            studentId: student.id,
            studentName: student.name,
            studentOwnerEmail: student.ownerEmail || student.email,
            technology: student.technology,
            company: company.trim(),
            roleOffered: roleOffered.trim(),
            packageLpa,
            workLocation: workLocation.trim(),
            offerDate,
            expectedJoiningDate,
            actualJoiningDate,
            offerStatus,
            notes: notes.trim(),
          },
          currentUid
        );
      }

      if (syncStage && targetStudent) {
        const mappedStage =
          offerStatus === 'Joined'
            ? 'Joined'
            : offerStatus === 'Offer Accepted'
            ? 'Placed'
            : offerStatus === 'Offer Received'
            ? 'Offer Received'
            : null;
        if (mappedStage && targetStudent.stage !== mappedStage) {
          await updateStudentRecord({
            ...targetStudent,
            stage: mappedStage,
            jobSearchStatus:
              offerStatus === 'Joined' ? 'Inactive' : targetStudent.jobSearchStatus,
          });
        }
      }

      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const offerTone = (st: OfferStatus) => {
    if (st === 'Joined') return 'text-emerald-700 dark:text-emerald-400';
    if (st === 'Offer Accepted') return 'text-indigo-600 dark:text-indigo-400';
    if (st === 'Offer Received') return 'text-amber-700 dark:text-amber-400';
    return 'text-rose-600 dark:text-rose-400';
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Offers Accepted
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
            {metrics.offersAccepted}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Joined Candidates
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {metrics.joined}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Average Package
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {metrics.avgLpa} LPA
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Highest Package
          </p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {metrics.highestLpa} LPA
          </p>
        </div>
      </div>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter placements by offer status"
            className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Offer Statuses</option>
            {OFFER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          {canEdit && (
            <button
              type="button"
              onClick={openAdd}
              disabled={students.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Record Offer / Placement</span>
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No placement offers recorded for this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 pl-5 pr-3">Candidate</th>
                  <th className="py-3 px-3">Company & Role</th>
                  <th className="py-3 px-3">CTC & Location</th>
                  <th className="py-3 px-3">Offer / Joining Date</th>
                  <th className="py-3 px-3">Status</th>
                  {(canEdit || canDelete) && (
                    <th className="py-3 pl-3 pr-5 text-right">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filtered.map((rec) => {
                  const isLocked = rec.offerStatus === 'Joined' && role !== 'Admin';
                  return (
                    <tr
                      key={rec.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {rec.studentName}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                            {rec.studentId}
                          </span>{' '}
                          · {rec.technology}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 min-w-[200px]">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {rec.company}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {rec.roleOffered}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {rec.packageLpa} LPA
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {rec.workLocation}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap font-mono text-xs tabular-nums">
                        <div className="text-slate-800 dark:text-slate-200">
                          Offer {rec.offerDate}
                        </div>
                        <div className="text-slate-400 dark:text-slate-500">
                          {rec.actualJoiningDate
                            ? `Joined ${rec.actualJoiningDate}`
                            : rec.expectedJoiningDate
                            ? `DOJ ${rec.expectedJoiningDate}`
                            : 'DOJ pending'}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-medium ${offerTone(
                            rec.offerStatus
                          )}`}
                        >
                          {isLocked && <Lock className="w-3 h-3" />}
                          <span>{rec.offerStatus}</span>
                        </span>
                      </td>

                      {(canEdit || canDelete) && (
                        <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {canEdit && !isLocked && (
                              <button
                                type="button"
                                onClick={() => openEdit(rec)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => deleteCollectionDoc('placements', rec.id)}
                                className="p-1.5 rounded-md border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                                aria-label={`Delete placement record for ${rec.studentName}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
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
                {editing ? 'Update Placement Offer' : 'Record New Placement Offer'}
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
                    Company *
                  </label>
                  <input
                    type="text"
                    required
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Role Offered *
                  </label>
                  <input
                    type="text"
                    required
                    value={roleOffered}
                    onChange={(e) => setRoleOffered(e.target.value)}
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
                    Work Location
                  </label>
                  <input
                    type="text"
                    value={workLocation}
                    onChange={(e) => setWorkLocation(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Offer Status
                  </label>
                  <select
                    value={offerStatus}
                    onChange={(e) => setOfferStatus(e.target.value as OfferStatus)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {OFFER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Offer Date
                  </label>
                  <input
                    type="date"
                    required
                    value={offerDate}
                    onChange={(e) => setOfferDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Expected Joining Date
                  </label>
                  <input
                    type="date"
                    value={expectedJoiningDate}
                    onChange={(e) => setExpectedJoiningDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Actual Joining Date
                  </label>
                  <input
                    type="date"
                    value={actualJoiningDate}
                    onChange={(e) => setActualJoiningDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Offer / Onboarding Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={syncStage}
                  onChange={(e) => setSyncStage(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700 text-indigo-600"
                />
                <span>
                  Automatically sync student pipeline stage (Offer Received / Placed / Joined)
                </span>
              </label>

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
                  {saving ? 'Saving...' : 'Save Placement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
