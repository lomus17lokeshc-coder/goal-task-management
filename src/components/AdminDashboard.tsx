import React, { useEffect, useState } from 'react';
import { 
  Users, 
  Target, 
  CheckSquare, 
  TrendingUp, 
  Search, 
  Trash2, 
  Bell, 
  ShieldAlert,
  Megaphone,
  Check,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { User, Goal, Task, DashboardMetrics } from '../types';

interface AdminDashboardProps {
  user: any;
  onUserDeleted: (userId: string) => void;
}

export default function AdminDashboard({ user, onUserDeleted }: AdminDashboardProps) {
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalGoals: 0,
    completedGoals: 0,
    pendingGoals: 0,
    totalObjectives: 0,
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    overallProgress: 0,
  });

  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [announcementTitle, setAnnouncementTitle] = useState('');
  const [announcementMessage, setAnnouncementMessage] = useState('');
  const [announcementSuccess, setAnnouncementSuccess] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAdminData() {
      try {
        setLoading(true);
        // Load summary metrics
        const summaryRes = await fetch('/api/reports/summary', {
          headers: { 'Authorization': `Bearer ${user.id}` }
        });
        const summaryData = await summaryRes.json();
        setMetrics(summaryData);

        // Load charts analytics
        const analyticsRes = await fetch('/api/reports/analytics', {
          headers: { 'Authorization': `Bearer ${user.id}` }
        });
        const analyticData = await analyticsRes.json();
        setAnalyticsData(analyticData);

        // Load user directory
        const usersRes = await fetch('/api/users', {
          headers: { 'Authorization': `Bearer ${user.id}` }
        });
        const uList = await usersRes.json();
        setUsersList(uList);
      } catch (err) {
        console.error('Error loading admin dashboard stats:', err);
      } finally {
        setLoading(false);
      }
    }

    loadAdminData();
  }, [user.id]);

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementTitle || !announcementMessage) return;

    try {
      const res = await fetch('/api/notifications/announcement', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.id}`
        },
        body: JSON.stringify({ title: announcementTitle, message: announcementMessage }),
      });

      if (res.ok) {
        setAnnouncementSuccess(true);
        setAnnouncementTitle('');
        setAnnouncementMessage('');
        setTimeout(() => setAnnouncementSuccess(false), 4000);
      }
    } catch (err) {
      console.error('Failed to post announcement:', err);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm('Are you sure you want to permanently delete this user account and all their goals? This action is irreversible.')) {
      return;
    }

    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${user.id}` }
      });

      if (res.ok) {
        setUsersList(prev => prev.filter(u => u.id !== userId));
        onUserDeleted(userId);
      }
    } catch (err) {
      console.error('Failed to delete user:', err);
    }
  };

  const filteredUsers = usersList.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 min-h-[50vh]">
        <div className="w-10 h-10 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
        <p className="text-slate-400 dark:text-slate-500 text-xs mt-4">Generating administrative cockpit matrices...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in" id="admin_dashboard">
      {/* Metrics Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="admin_metrics">
        <div className="glass-card p-4 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-blue-100 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-xl">
            <Target className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold block">Total Goals Active</span>
            <span className="text-xl font-bold text-slate-800 dark:text-white mt-1 block">
              {metrics.totalGoals} <span className="text-xs font-medium text-emerald-500">{metrics.completedGoals} done</span>
            </span>
          </div>
        </div>

        <div className="glass-card p-4 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-indigo-100 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-xl">
            <CheckSquare className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold block">Milestone Tasks</span>
            <span className="text-xl font-bold text-slate-800 dark:text-white mt-1 block">
              {metrics.totalTasks} <span className="text-xs font-medium text-emerald-500">{metrics.completedTasks} done</span>
            </span>
          </div>
        </div>

        <div className="glass-card p-4 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl">
            <Users className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold block">Active Users</span>
            <span className="text-xl font-bold text-slate-800 dark:text-white mt-1 block">
              {usersList.length} <span className="text-xs font-medium text-slate-400">members</span>
            </span>
          </div>
        </div>

        <div className="glass-card p-4 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-purple-100 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 rounded-xl">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold block">Average Completion</span>
            <span className="text-xl font-bold text-slate-800 dark:text-white mt-1 block">
              {metrics.overallProgress}% <span className="text-xs font-medium text-slate-400">rate</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Charts area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: User Performance comparison bar chart */}
        <div className="lg:col-span-2 glass-card p-5 rounded-2xl shadow-sm flex flex-col justify-between">
          <div>
            <h4 className="font-bold text-slate-800 dark:text-white text-base tracking-tight">User Goal Completion Performance</h4>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Comparative analytics of users' completed goals versus total goals assigned</p>
          </div>
          <div className="h-64 mt-6">
            {analyticsData && analyticsData.userPerformance && analyticsData.userPerformance.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analyticsData.userPerformance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.1} />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.8)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '12px' }}
                    itemStyle={{ color: '#fff', fontSize: '12px' }}
                    labelStyle={{ color: '#94a3b8', fontWeight: 'bold' }}
                  />
                  <Legend verticalAlign="top" height={36} iconSize={10} wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="totalGoals" fill="#3B82F6" radius={[4, 4, 0, 0]} name="Assigned Goals" />
                  <Bar dataKey="completedGoals" fill="#10B981" radius={[4, 4, 0, 0]} name="Completed Goals" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-xs text-slate-400">No user performance metrics loaded.</div>
            )}
          </div>
        </div>

        {/* Right 1 Column: Announcement broadcaster */}
        <div className="glass-card p-5 rounded-2xl shadow-sm">
          <div className="flex items-center gap-2 mb-4 text-amber-500">
            <Megaphone className="w-5 h-5 shrink-0" />
            <h4 className="font-bold text-slate-800 dark:text-white text-sm tracking-tight">System Announcement</h4>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500 mb-4 leading-relaxed">Publish news, announcements, or task warnings. This broadcasts real-time notifications to all system users.</p>

          {announcementSuccess && (
            <div className="mb-4 p-3 bg-emerald-950/50 border border-emerald-800/60 rounded-xl text-emerald-200 text-xs flex items-center gap-2 animate-fade-in">
              <Check className="w-4 h-4 text-emerald-400" />
              <span>Announcement broadcast successfully!</span>
            </div>
          )}

          <form onSubmit={handlePostAnnouncement} className="space-y-4">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Announcement Title</label>
              <input
                type="text"
                required
                value={announcementTitle}
                onChange={(e) => setAnnouncementTitle(e.target.value)}
                placeholder="System Upgrade or Core Updates"
                className="w-full text-xs glass-input rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-white outline-none focus:border-blue-500/50"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Message</label>
              <textarea
                required
                rows={3}
                value={announcementMessage}
                onChange={(e) => setAnnouncementMessage(e.target.value)}
                placeholder="Important message content..."
                className="w-full text-xs glass-input rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-white outline-none focus:border-blue-500/50 resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-slate-900 dark:bg-slate-800 hover:bg-slate-850 dark:hover:bg-slate-700 text-white font-semibold py-2.5 text-xs rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              Broadcast Alert
            </button>
          </form>
        </div>
      </div>

      {/* User Progress Directory list */}
      <div className="glass-card p-5 rounded-2xl shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h4 className="font-bold text-slate-800 dark:text-white text-base tracking-tight">Active Users Progress Monitor</h4>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Real-time lookup and management of users, accomplishments, and progress</p>
          </div>
          
          {/* Search bar */}
          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search users by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-xs glass-input pl-9 pr-4 py-2.5 rounded-xl text-slate-800 dark:text-white outline-none focus:border-blue-500/50"
            />
          </div>
        </div>

        {/* Directory List Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Task completion metrics</th>
                <th className="py-3 px-4">Achievements</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-slate-400">
                    No active user matches search query.
                  </td>
                </tr>
              ) : (
                filteredUsers.map(u => {
                  // Find performance statistics for this user if they exist
                  const perf = analyticsData?.userPerformance?.find((p: any) => p.id === u.id);
                  const progress = perf?.progress || 0;
                  const totalGoals = perf?.totalGoals || 0;
                  const completedGoals = perf?.completedGoals || 0;

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/10 transition-colors">
                      <td className="py-3.5 px-4 flex items-center gap-3">
                        <img 
                          src={u.avatar} 
                          alt={u.name} 
                          className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 shrink-0 border border-slate-200 dark:border-slate-700" 
                          referrerPolicy="no-referrer"
                        />
                        <span className="font-bold text-slate-800 dark:text-slate-200">{u.name}</span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">{u.email}</td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wide ${
                          u.role === 'admin' 
                            ? 'bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400' 
                            : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {u.role === 'admin' ? (
                          <span className="text-slate-400 italic">N/A (Administrator)</span>
                        ) : (
                          <div className="space-y-1">
                            <span className="font-semibold text-slate-700 dark:text-slate-300">
                              {progress}% Progress <span className="text-slate-400">({completedGoals}/{totalGoals} goals)</span>
                            </span>
                            <div className="w-32 bg-slate-100 dark:bg-slate-800 h-1 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-gradient-to-r from-blue-500 to-emerald-500"
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex gap-1.5 flex-wrap">
                          {u.achievements.length === 0 ? (
                            <span className="text-slate-400">None yet</span>
                          ) : (
                            u.achievements.map((ach, idx) => (
                              <span 
                                key={idx} 
                                className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-full text-[10px]"
                              >
                                {ach}
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {u.id !== user.id ? (
                          <button
                            onClick={() => handleDeleteUser(u.id)}
                            className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"
                            title="Delete User Account"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : (
                          <span className="text-slate-400 italic text-[11px] pr-2">Self</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
