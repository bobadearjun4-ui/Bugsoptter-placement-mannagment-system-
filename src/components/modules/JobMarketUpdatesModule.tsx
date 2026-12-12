import React, { useMemo, useState } from 'react';
import { ExternalLink, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  DEFAULT_TECHNOLOGIES,
  MARKET_UPDATE_TYPES,
  MarketUpdate,
  MarketUpdateType,
  UserRole,
  generateRecordId,
} from '../../types/placement';
import {
  createMarketUpdateRecord,
  deleteCollectionDoc,
  updateMarketUpdateRecord,
} from '../../services/firestoreService';

interface JobMarketUpdatesModuleProps {
  updates: MarketUpdate[];
  role: UserRole;
  currentUid: string;
}

function isSafeExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const JobMarketUpdatesModule: React.FC<JobMarketUpdatesModuleProps> = ({
  updates,
  role,
  currentUid,
}) => {
  const canEdit = role === 'Admin' || role === 'Placement Executive';
  const canDelete = role === 'Admin';

  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MarketUpdate | null>(null);

  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [updateType, setUpdateType] = useState<MarketUpdateType>('Hiring Drive');
  const [targetTechnology, setTargetTechnology] = useState(DEFAULT_TECHNOLOGIES[0]);
  const [location, setLocation] = useState('Pune');
  const [packageRange, setPackageRange] = useState('4.5 - 7.0 LPA');
  const [deadline, setDeadline] = useState(new Date().toISOString().slice(0, 10));
  const [details, setDetails] = useState('');
  const [applyUrl, setApplyUrl] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    return [...updates]
      .filter((u) => (typeFilter === 'ALL' ? true : u.updateType === typeFilter))
      .sort((a, b) => b.postedDate.localeCompare(a.postedDate));
  }, [updates, typeFilter]);

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setCompany('');
    setUpdateType('Hiring Drive');
    setTargetTechnology(DEFAULT_TECHNOLOGIES[0]);
    setLocation('Pune');
    setPackageRange('4.5 - 7.0 LPA');
    setDeadline(new Date().toISOString().slice(0, 10));
    setDetails('');
    setApplyUrl('');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (item: MarketUpdate) => {
    setEditing(item);
    setTitle(item.title);
    setCompany(item.company);
    setUpdateType(item.updateType);
    setTargetTechnology(item.targetTechnology);
    setLocation(item.location);
    setPackageRange(item.packageRange);
    setDeadline(item.deadline);
    setDetails(item.details);
    setApplyUrl(item.applyUrl);
    setIsActive(item.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !company.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await updateMarketUpdateRecord({
          ...editing,
          title: title.trim(),
          company: company.trim(),
          updateType,
          targetTechnology: targetTechnology.trim(),
          location: location.trim(),
          packageRange: packageRange.trim(),
          deadline,
          details: details.trim(),
          applyUrl: applyUrl.trim(),
          isActive,
        });
      } else {
        await createMarketUpdateRecord(
          {
            id: generateRecordId('MKT'),
            title: title.trim(),
            company: company.trim(),
            updateType,
            targetTechnology: targetTechnology.trim(),
            location: location.trim(),
            packageRange: packageRange.trim(),
            deadline,
            details: details.trim(),
            applyUrl: applyUrl.trim(),
            postedDate: new Date().toISOString().slice(0, 10),
            isActive,
          },
          currentUid
        );
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter updates by type"
            className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Categories</option>
            {MARKET_UPDATE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {filtered.length} updates visible
          </span>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Post Drive / Update</span>
          </button>
        )}
      </section>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          No hiring drives or market alerts posted yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-indigo-600 dark:text-indigo-400">
                      {item.updateType}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.targetTechnology}</span>
                    {!item.isActive && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-700 dark:text-amber-400">Archived</span>
                      </>
                    )}
                  </div>
                  <span className="font-mono tabular-nums text-slate-400 dark:text-slate-500">
                    Posted {item.postedDate}
                  </span>
                </div>

                <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  {item.title}
                </h3>

                <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-2">
                  <span className="font-medium">{item.company}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.location}</span>
                  {item.packageRange && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{item.packageRange}</span>
                    </>
                  )}
                  {item.deadline && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-amber-700 dark:text-amber-400">
                        Deadline {item.deadline}
                      </span>
                    </>
                  )}
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed pt-1">
                  {item.details}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div>
                  {item.applyUrl && isSafeExternalUrl(item.applyUrl) && (
                    <a
                      href={item.applyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      <span>Open Registration / Job Link</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                {(canEdit || canDelete) && (
                  <div className="flex items-center gap-1.5">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => deleteCollectionDoc('marketUpdates', item.id)}
                        className="p-1.5 rounded-md border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                        aria-label={`Delete update ${item.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                {editing ? 'Edit Market Update' : 'Post Hiring Drive / Market Update'}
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
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Headline / Drive Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Off-Campus Java Fresher Drive — Pune"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Company / Source *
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
                    Update Type
                  </label>
                  <select
                    value={updateType}
                    onChange={(e) => setUpdateType(e.target.value as MarketUpdateType)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {MARKET_UPDATE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Target Technology
                  </label>
                  <input
                    type="text"
                    value={targetTechnology}
                    onChange={(e) => setTargetTechnology(e.target.value)}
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
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Package Range
                  </label>
                  <input
                    type="text"
                    value={packageRange}
                    onChange={(e) => setPackageRange(e.target.value)}
                    placeholder="e.g. 4.5 - 6.5 LPA"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Apply Deadline
                  </label>
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Registration / Career URL
                </label>
                <input
                  type="url"
                  value={applyUrl}
                  onChange={(e) => setApplyUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Eligibility & Details
                </label>
                <textarea
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700 text-indigo-600"
                />
                <span>Visible to all students (Active)</span>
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
                  {saving ? 'Saving...' : 'Save Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
