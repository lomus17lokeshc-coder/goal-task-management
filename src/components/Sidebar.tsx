import React from 'react';
import { 
  Trophy, 
  BarChart2, 
  MessageSquare, 
  CheckSquare, 
  Users, 
  FileText, 
  Settings, 
  LogOut, 
  Target, 
  Activity, 
  Menu, 
  X,
  Bell
} from 'lucide-react';
import { User } from '../types';

interface SidebarProps {
  user: User;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
}

export default function Sidebar({ 
  user, 
  activeTab, 
  setActiveTab, 
  onLogout, 
  collapsed, 
  setCollapsed 
}: SidebarProps) {
  
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart2, roles: ['admin', 'user'] },
    { id: 'goals', label: 'Goals & Tasks', icon: Target, roles: ['admin', 'user'] },
    { id: 'chat', label: 'Real-Time Chat', icon: MessageSquare, roles: ['admin', 'user'] },
    { id: 'reports', label: 'Reports & Analytics', icon: FileText, roles: ['admin', 'user'] },
    { id: 'users', label: 'User Management', icon: Users, roles: ['admin'] },
    { id: 'activity', label: 'Activity Logs', icon: Activity, roles: ['admin'] },
    { id: 'profile', label: 'My Profile', icon: Settings, roles: ['admin', 'user'] },
  ];

  const filteredItems = menuItems.filter(item => item.roles.includes(user.role));

  return (
    <>
      {/* Mobile Backdrop */}
      {!collapsed && (
        <div 
          onClick={() => setCollapsed(true)} 
          className="md:hidden fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-30"
          id="sidebar_backdrop"
        />
      )}

      {/* Main Sidebar Container */}
      <aside 
        className={`fixed top-0 bottom-0 left-0 glass-sidebar flex flex-col z-40 transition-all duration-300 ${
          collapsed ? '-translate-x-full md:translate-x-0 md:w-20' : 'translate-x-0 w-64'
        }`}
        id="app_sidebar"
      >
        {/* Sidebar Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-black/[0.04] dark:border-white/[0.06]">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-xl flex items-center justify-center font-bold text-white shrink-0 shadow-md shadow-indigo-500/10">
              GF
            </div>
            {!collapsed && (
              <span className="font-extrabold text-slate-800 dark:text-white text-lg tracking-tight whitespace-nowrap">
                GoalFlow
              </span>
            )}
          </div>
          <button 
            onClick={() => setCollapsed(!collapsed)}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 md:flex hidden"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            id="sidebar_collapse_btn"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button 
            onClick={() => setCollapsed(true)}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 md:hidden"
            id="sidebar_mobile_close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Mini Profile */}
        <div className={`p-4 border-b border-black/[0.04] dark:border-white/[0.06] flex items-center gap-3 overflow-hidden ${collapsed ? 'justify-center' : ''}`}>
          <img 
            src={user.avatar} 
            alt={user.name} 
            className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0"
            referrerPolicy="no-referrer"
          />
          {!collapsed && (
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-semibold text-slate-800 dark:text-white truncate">{user.name}</span>
              <span className="text-xs text-slate-400 capitalize flex items-center gap-1 mt-0.5">
                <span className={`w-1.5 h-1.5 rounded-full ${user.role === 'admin' ? 'bg-indigo-500' : 'bg-emerald-500'}`}></span>
                {user.role}
              </span>
            </div>
          )}
        </div>

        {/* Menu Items */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {filteredItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  // Auto collapse on mobile selection
                  if (window.innerWidth < 768) {
                    setCollapsed(true);
                  }
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group relative ${
                  isActive 
                    ? 'bg-indigo-600/10 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-200 border border-indigo-500/20' 
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/5'
                } ${collapsed ? 'justify-center' : ''}`}
                title={collapsed ? item.label : undefined}
                id={`sidebar_item_${item.id}`}
              >
                <Icon className={`w-5 h-5 shrink-0 transition-transform ${isActive ? 'text-indigo-500 dark:text-indigo-400 scale-105' : 'text-slate-400 group-hover:text-slate-200'}`} />
                {!collapsed && (
                  <span className="truncate">{item.label}</span>
                )}
                
                {/* Visual Accent indicator on collapsed state */}
                {collapsed && isActive && (
                  <div className="absolute left-0 top-1/4 bottom-1/4 w-1 bg-indigo-500 rounded-r" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer / Logout */}
        <div className="p-3 border-t border-black/[0.04] dark:border-white/[0.06]">
          <button
            onClick={onLogout}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:text-red-600 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all ${
              collapsed ? 'justify-center' : ''
            }`}
            title={collapsed ? "Log Out" : undefined}
            id="sidebar_logout_btn"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
