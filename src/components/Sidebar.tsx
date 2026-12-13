import React from 'react';
import {
  Users,
  FileText,
  Linkedin,
  Globe,
  TrendingUp,
  Award,
  Activity,
  Send,
  CalendarCheck,
  Newspaper,
  CheckCircle2,
  BarChart3,
  Sun,
  Moon,
  LogOut,
  X,
  FileSearch,
  Target,
  Mic,
  Compass,
  Bot,
  FolderGit2,
  ShieldAlert,
} from 'lucide-react';
import { MODULES, Student, UserRole } from '../types/placement';

interface SidebarProps {
  activeModuleId: number;
  onSelectModule: (id: number) => void;
  role: UserRole;
  activeExecutiveName?: string;
  activeStudent?: Student;
  onLogout: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const MODULE_ICONS: Record<number, React.ComponentType<{ className?: string }>> = {
  1: Users,
  2: FileText,
  3: Linkedin,
  4: Globe,
  5: TrendingUp,
  6: Award,
  7: Activity,
  8: Send,
  9: CalendarCheck,
  10: Newspaper,
  11: CheckCircle2,
  12: BarChart3,
  13: FileSearch,
  14: Target,
  15: Mic,
  16: Compass,
  17: Bot,
  18: FolderGit2,
  19: ShieldAlert,
};

function isModuleVisibleForRole(moduleId: number, role: UserRole): boolean {
  if (role === 'Admin') return true;
  if (role === 'Placement Executive') return moduleId <= 18;
  if (role === 'Student') return moduleId <= 18;
  return false;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeModuleId,
  onSelectModule,
  role,
  activeExecutiveName,
  activeStudent,
  onLogout,
  theme,
  onToggleTheme,
  mobileOpen,
  onCloseMobile,
}) => {
  const visibleModules = MODULES.filter((m) => isModuleVisibleForRole(m.id, role));

  const groups: Array<{ key: 'core' | 'ai' | 'governance'; label: string }> = [
    { key: 'core', label: 'Placement Workflow' },
    { key: 'ai', label: 'AI Career Intelligence' },
    { key: 'governance', label: 'Security & Governance' },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 w-[268px]">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/assets/aistudio/image_1ba7a908.png"
            alt="Bug Spotter logo"
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 bg-slate-950 shrink-0"
          />
          <div className="min-w-0">
            <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 block truncate">
              Bug Spotter
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5 truncate">
              Smart Placement AI
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4" aria-label="Placement Modules">
        {groups.map((grp) => {
          const items = visibleModules.filter((m) => m.group === grp.key);
          if (items.length === 0) return null;
          return (
            <div key={grp.key}>
              <p className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {grp.label}
              </p>
              <ul className="space-y-0.5">
                {items.map((mod) => {
                  const Icon = MODULE_ICONS[mod.id] ?? Users;
                  const isActive = activeModuleId === mod.id;
                  return (
                    <li key={mod.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectModule(mod.id);
                          onCloseMobile();
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-sm rounded-lg transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                          isActive
                            ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-medium'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              isActive
                                ? 'text-indigo-600 dark:text-indigo-400'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          />
                          <span className="truncate">{mod.name}</span>
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500 shrink-0">
                          {String(mod.id).padStart(2, '0')}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Signed In As
          </p>
          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate mt-0.5">
            {role}
          </p>
          {role === 'Placement Executive' && activeExecutiveName && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {activeExecutiveName}
            </p>
          )}
          {role === 'Student' && activeStudent && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5 font-mono">
              {activeStudent.id} · {activeStudent.name}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onLogout();
            }}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
