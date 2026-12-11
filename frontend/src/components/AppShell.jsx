import React, { useState } from 'react';
import { Bell, LogOut, Menu, ShieldCheck, X } from 'lucide-react';
import { formatDate } from '../utils/civicHelpers';

const AppShell = ({
  user,
  onLogout,
  portalLabel,
  navSections = [],
  activeNavKey,
  onNavSelect,
  notifications = null,
  onMarkNotificationRead,
  headerActions = null,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const unreadCount = Array.isArray(notifications)
    ? notifications.filter((n) => !n.isRead).length
    : 0;

  const handleSelectNav = (item) => {
    if (item.onClick) {
      item.onClick();
    } else if (onNavSelect) {
      onNavSelect(item.key);
    }
    setMobileMenuOpen(false);
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full justify-between">
      <div className="space-y-6">
        {navSections.map((section) => (
          <div key={section.title} className="space-y-1.5">
            <h4 className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {section.title}
            </h4>
            <nav className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeNavKey === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleSelectNav(item)}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-teal-50 text-teal-800 font-semibold border border-teal-200/70'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      {Icon && (
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-teal-700' : 'text-slate-400'
                          }`}
                        />
                      )}
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          isActive
                            ? 'bg-teal-600 text-white'
                            : 'bg-slate-200/80 text-slate-700'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        ))}
      </div>

      <div className="pt-4 mt-6 border-t border-slate-200">
        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
            <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0" />
            <span>Verified Civic Ledger</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
            Every grievance update and proof of work is logged for public accountability.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {navSections.length > 0 && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center font-display font-extrabold text-sm tracking-tight shadow-sm">
              CS
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-bold tracking-tight text-slate-900">
                  Civic<span className="text-teal-700">Seva</span>
                </span>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                  {portalLabel}
                </span>
              </div>
              <p className="sm:hidden text-[11px] font-medium text-slate-500">{portalLabel}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          {headerActions}

          {Array.isArray(notifications) && (
            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              className="relative p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition"
              aria-label="Open notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-teal-600 text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          )}

          <div className="hidden sm:flex items-center gap-2.5 pl-3 ml-1 border-l border-slate-200">
            <div className="w-8 h-8 rounded-full bg-teal-50 border border-teal-200 text-teal-800 flex items-center justify-center text-xs font-bold">
              {user?.username?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="leading-tight">
              <p className="text-xs font-semibold text-slate-900">
                {user?.username || 'User'}
              </p>
              <p className="text-[11px] text-slate-500">
                {user?.role === 'CITIZEN'
                  ? `${user?.points ?? 0} pts`
                  : user?.department && user.department !== 'NONE'
                  ? user.department
                  : user?.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-slate-700 text-xs font-semibold transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      {/* Body Layout */}
      <div className="flex flex-1 min-h-0">
        {navSections.length > 0 && (
          <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-slate-200 p-5 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
            <SidebarContent />
          </aside>
        )}

        <main className="flex-1 min-w-0">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white h-full border-r border-slate-200 p-5 flex flex-col shadow-xl z-10">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200">
              <span className="font-display text-lg font-bold text-slate-900">
                Civic<span className="text-teal-700">Seva</span>
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <SidebarContent />
            </div>
          </div>
        </div>
      )}

      {/* Slide-over Notifications Drawer */}
      {notificationsOpen && Array.isArray(notifications) && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs"
            onClick={() => setNotificationsOpen(false)}
          />
          <div className="relative w-full max-w-sm bg-white h-full border-l border-slate-200 shadow-2xl z-10 flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Activity Alerts</h3>
                <p className="text-xs text-slate-500">
                  {unreadCount > 0 ? `${unreadCount} unread updates` : 'All caught up'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNotificationsOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                aria-label="Close notifications"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {notifications.length === 0 ? (
                <div className="text-center py-12 px-4">
                  <Bell className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-medium text-slate-600">No notifications yet</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Updates on your reports and volunteer tasks will appear here.
                  </p>
                </div>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n._id}
                    type="button"
                    onClick={() => onMarkNotificationRead && onMarkNotificationRead(n._id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition ${
                      n.isRead
                        ? 'bg-slate-50/70 border-slate-200/80 text-slate-600'
                        : 'bg-teal-50/60 border-teal-200 text-slate-900'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-900">
                        {n.title || 'Status Update'}
                      </p>
                      {!n.isRead && (
                        <span className="w-2 h-2 rounded-full bg-teal-600 shrink-0 mt-1" />
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.message}</p>
                    <p className="text-[11px] text-slate-400 mt-2">{formatDate(n.createdAt)}</p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppShell;
