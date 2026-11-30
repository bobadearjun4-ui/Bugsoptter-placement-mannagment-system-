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
} from 'lucide-react';
import { AuthSession, MODULES } from '../types/placement';

interface SidebarProps {
  activeModuleId: number;
  onSelectModule: (id: number) => void;
  session: AuthSession;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSwitchRole: () => void;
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
};

export const Sidebar: React.FC<SidebarProps> = ({
  activeModuleId,
  onSelectModule,
  session,
  theme,
  onToggleTheme,
  onSwitchRole,
  mobileOpen,
  onCloseMobile,
}) => {
  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 w-[264px]">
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
              Placement Management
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

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Placement Modules">
        <p className="px-2.5 mb-2 text-xs font-medium text-slate-400 dark:text-slate-500">
          Modules (12)
        </p>
        <ul className="space-y-0.5">
          {MODULES.map((mod) => {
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
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <div className="px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
          <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
            {session.displayName}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
            <span>{session.role}</span>
            {session.studentId && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{session.studentId}</span>
              </>
            )}
          </div>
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
            onClick={onSwitchRole}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Switch Role</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block shrink-0">{sidebarContent}</aside>

      {/* Mobile drawer */}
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
