import React, { useMemo, useState } from 'react';
import { Bell, CheckCheck, Megaphone, X } from 'lucide-react';
import {
  InterviewRecord,
  JobOpening,
  NotificationCategory,
  NotificationItem,
  Student,
  UserRole,
  generateRecordId,
} from '../types/placement';
import {
  createNotificationRecord,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/firestoreService';

interface NotificationCenterProps {
  role: UserRole;
  currentUid: string;
  activeStudent?: Student;
  notifications: NotificationItem[];
  interviews: InterviewRecord[];
  jobOpenings: JobOpening[];
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  role,
  currentUid,
  activeStudent,
  notifications,
  interviews,
  jobOpenings,
}) => {
  const [open, setOpen] = useState(false);
  const [composing, setComposing] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState<NotificationCategory>('Announcement');
  const [targetRole, setTargetRole] = useState<'ALL' | UserRole>('ALL');

  const isStaffAdmin = role === 'Admin';
  const canPostAnnouncement = isStaffAdmin || role === 'Placement Executive';

  const visibleNotifications = useMemo(() => {
    const filtered = notifications.filter((n) => {
      if (isStaffAdmin) return true;
      if (role === 'Placement Executive') {
        return (
          n.targetRole === 'ALL' ||
          n.targetRole === 'Placement Executive' ||
          n.createdBy === currentUid
        );
      }
      if (role === 'Student') {
        if (n.targetStudentId && activeStudent) {
          return n.targetStudentId === activeStudent.id;
        }
        return n.targetRole === 'ALL' || n.targetRole === 'Student';
      }
      return false;
    });

    // Dynamic reminders for upcoming scheduled interviews & open job deadlines
    const dynamicReminders: NotificationItem[] = [];
    for (const iv of interviews) {
      if (iv.outcome !== 'Scheduled') continue;
      if (role === 'Student' && activeStudent && iv.studentId !== activeStudent.id) continue;
      dynamicReminders.push({
        id: `REM-IV-${iv.id}`,
        targetRole: 'Student',
        targetStudentId: iv.studentId,
        category: 'Interview',
        title: `Interview Reminder: ${iv.company} (${iv.round})`,
        message: `${iv.studentName} · ${iv.interviewDate} at ${iv.interviewTime} (${iv.mode}).`,
        isRead: false,
        createdAtIso: iv.interviewDate,
      });
    }

    for (const job of jobOpenings) {
      if (job.status !== 'Open' || !job.deadline) continue;
      dynamicReminders.push({
        id: `REM-DL-${job.id}`,
        targetRole: 'Student',
        targetStudentId: '',
        category: 'Deadline',
        title: `Application Deadline: ${job.title}`,
        message: `${job.companyName} closes applications on ${job.deadline}.`,
        isRead: false,
        createdAtIso: job.postedDate,
      });
    }

    const dbIds = new Set(filtered.map((n) => n.id));
    const merged = [
      ...filtered,
      ...dynamicReminders.filter((r) => !dbIds.has(r.id)).slice(0, 4),
    ];

    return merged.sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
  }, [notifications, role, activeStudent, interviews, jobOpenings]);

  const unreadPersistedIds = useMemo(
    () =>
      notifications
        .filter((n) => !n.isRead && visibleNotifications.some((v) => v.id === n.id))
        .map((n) => n.id),
    [notifications, visibleNotifications]
  );

  const unreadCount = unreadPersistedIds.length;

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    await createNotificationRecord(
      {
        id: generateRecordId('NOTIF'),
        targetRole,
        targetStudentId: '',
        category,
        title: title.trim(),
        message: message.trim(),
        isRead: false,
        createdAtIso: new Date().toISOString(),
      },
      currentUid
    );
    setTitle('');
    setMessage('');
    setComposing(false);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open notifications"
        className="relative p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-indigo-600 text-white text-[10px] font-mono font-bold flex items-center justify-center tabular-nums">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="fixed sm:absolute right-4 sm:right-0 top-14 sm:top-11 z-50 w-[min(390px,calc(100vw-2rem))] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[80vh]">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <div>
                <span className="font-display text-sm font-semibold">Notifications</span>
                <span className="ml-2 text-xs text-slate-500 tabular-nums">
                  {unreadCount} unread
                </span>
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void markAllNotificationsRead(unreadPersistedIds)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Mark all read</span>
                  </button>
                )}
                {canPostAnnouncement && (
                  <button
                    type="button"
                    onClick={() => setComposing((p) => !p)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:underline"
                  >
                    <Megaphone className="w-3.5 h-3.5" />
                    <span>Announce</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close notifications"
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {composing && canPostAnnouncement && (
              <form
                onSubmit={handlePostAnnouncement}
                className="p-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2.5"
              >
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as NotificationCategory)}
                    className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="Announcement">Announcement</option>
                    <option value="New Job">New Job</option>
                    <option value="Deadline">Deadline</option>
                    <option value="Interview">Interview</option>
                    <option value="Improvement">Improvement</option>
                  </select>
                  <select
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value as 'ALL' | UserRole)}
                    className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="ALL">All Users</option>
                    <option value="Student">Students</option>
                    <option value="Placement Executive">Executives</option>
                  </select>
                </div>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Notification title..."
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <textarea
                  rows={2}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write announcement or reminder details..."
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setComposing(false)}
                    className="px-2.5 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 text-xs font-medium rounded-md bg-indigo-600 text-white"
                  >
                    Send Notice
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {visibleNotifications.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No notifications right now.
                </div>
              ) : (
                visibleNotifications.slice(0, 30).map((item) => {
                  const isDynamic = item.id.startsWith('REM-');
                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        if (!isDynamic && !item.isRead) {
                          void markNotificationRead(item.id, true);
                        }
                      }}
                      className={`p-3.5 text-xs transition-colors ${
                        !isDynamic && !item.isRead
                          ? 'bg-indigo-50/40 dark:bg-indigo-950/20 cursor-pointer hover:bg-indigo-50/70'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                          {item.category}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {item.createdAtIso.slice(0, 10)}
                        </span>
                      </div>
                      <p className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-slate-600 dark:text-slate-400 leading-relaxed">
                        {item.message}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
