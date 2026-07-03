import React, { useState, useEffect } from 'react';
import { Bell, Sun, Moon, Menu, Check, CheckSquare } from 'lucide-react';
import { Notification } from '../types';

interface HeaderProps {
  user: any;
  activeTab: string;
  notifications: Notification[];
  onMarkNotificationRead: (id: string) => void;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  theme: 'dark' | 'light';
  setTheme: (theme: 'dark' | 'light') => void;
}

export default function Header({
  user,
  activeTab,
  notifications,
  onMarkNotificationRead,
  collapsed,
  setCollapsed,
  theme,
  setTheme
}: HeaderProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const unreadCount = notifications.filter(n => !n.isRead).length;

  // Toggle Dark/Light class on the HTML/Root element
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.backgroundColor = '#0b0f19'; // match custom deep slate theme
    } else {
      root.classList.remove('dark');
      root.style.backgroundColor = '#f8fafc'; // slate-50
    }
  }, [theme]);

  const handleToggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('goalflow_theme', newTheme);
  };

  const getTitle = () => {
    switch (activeTab) {
      case 'dashboard':
        return 'System Performance Dashboard';
      case 'goals':
        return 'Interactive Goals & Tasks';
      case 'chat':
        return 'Real-Time Collaborator Chat';
      case 'reports':
        return 'High-Fidelity Reports & Analytical insights';
      case 'users':
        return 'User Account Directory';
      case 'activity':
        return 'System Audit Trails & Activities';
      case 'profile':
        return 'User Profile Preferences';
      default:
        return 'GoalFlow Workspace';
    }
  };

  return (
    <header className="h-16 glass-header flex items-center justify-between px-6 sticky top-0 z-20 transition-all duration-200">
      {/* Left controls */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-850 md:hidden"
          id="header_sidebar_toggle"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex flex-col">
          <span className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-widest font-black text-[10px]">
            GoalFlow / {activeTab}
          </span>
          <h2 className="text-sm md:text-base font-bold text-slate-800 dark:text-white capitalize tracking-tight font-sans mt-0.5">
            {getTitle()}
          </h2>
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-4 relative">
        {/* Dark/Light Mode Switcher */}
        <button
          onClick={handleToggleTheme}
          className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-all"
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
          id="theme_toggle_btn"
        >
          {theme === 'dark' ? (
            <Sun className="w-5 h-5 text-amber-400" />
          ) : (
            <Moon className="w-5 h-5 text-indigo-600" />
          )}
        </button>

        {/* Notifications Dropdown Container */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-all relative"
            id="notifications_bell_btn"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-red-500 border-2 border-white dark:border-slate-900 rounded-full text-[9px] font-bold text-white flex items-center justify-center animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <>
              {/* Invisible overlay to close dropdown */}
              <div
                onClick={() => setShowNotifications(false)}
                className="fixed inset-0 z-30"
              />
              
              {/* Dropdown Card */}
              <div className="absolute right-0 mt-3 w-80 glass-card rounded-2xl overflow-hidden animate-fade-in z-40">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="font-bold text-slate-800 dark:text-white text-sm">System Notifications</span>
                  {unreadCount > 0 && (
                    <span className="text-[10px] bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400 px-2 py-0.5 rounded-full font-semibold">
                      {unreadCount} new
                    </span>
                  )}
                </div>

                <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/50">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-slate-400 dark:text-slate-500 text-xs">
                      No notifications yet
                    </div>
                  ) : (
                    notifications.map(n => (
                      <div
                        key={n.id}
                        className={`p-3.5 flex items-start gap-3 transition-colors ${
                          n.isRead ? 'opacity-70' : 'bg-slate-50/70 dark:bg-slate-950/40'
                        }`}
                      >
                        <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                          n.type === 'goal_completed' ? 'bg-emerald-500' : 
                          n.type === 'task_assigned' ? 'bg-blue-500' : 'bg-amber-500'
                        }`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-slate-800 dark:text-white truncate">{n.title}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">{n.message}</p>
                          <span className="text-[9px] text-slate-400 mt-1 block">
                            {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        {!n.isRead && (
                          <button
                            onClick={() => onMarkNotificationRead(n.id)}
                            className="p-1 text-slate-400 hover:text-emerald-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all self-center"
                            title="Mark as read"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Vertical divider */}
        <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block"></div>

        {/* User Badge */}
        <div className="items-center gap-2 hidden sm:flex">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Hi, {user.name.split(' ')[0]}
          </span>
          <span className="text-[9px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-extrabold px-1.5 py-0.5 rounded-md uppercase tracking-wider">
            {user.role}
          </span>
        </div>
      </div>
    </header>
  );
}
