import React, { useEffect, useState } from 'react';
import { 
  FileText, 
  Download, 
  Calendar, 
  TrendingUp, 
  User, 
  Target, 
  Award, 
  Clock, 
  CheckCircle,
  FileCheck2,
  Table
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';
import { Goal, User as SystemUser } from '../types';

interface ReportsViewProps {
  user: any;
  goals: Goal[];
}

export default function ReportsView({ user, goals }: ReportsViewProps) {
  const [timeframe, setTimeframe] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadReportsData() {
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
      } catch (err) {
        console.error('Failed to load reports:', err);
      } finally {
        setLoading(false);
      }
    }

    loadReportsData();
  }, [goals, user.id]);

  // Simulates downloading reports as CSV file
  const handleExportCSV = (reportType: string) => {
    let headers: string[] = [];
    let rows: any[] = [];

    if (reportType === 'goals') {
      headers = ['ID', 'Title', 'Priority', 'Progress', 'Completed', 'Due Date'];
      rows = goals.map(g => [g.id, g.title, g.priority, `${g.progress}%`, g.isCompleted ? 'YES' : 'NO', g.dueDate]);
    } else if (reportType === 'users' && analyticsData?.userPerformance) {
      headers = ['User Name', 'Assigned Goals', 'Completed Goals', 'Completion Progress'];
      rows = analyticsData.userPerformance.map((u: any) => [u.name, u.totalGoals, u.completedGoals, `${u.progress}%`]);
    } else {
      headers = ['Priority Level', 'Total Goals Count'];
      rows = analyticsData?.priorityDistribution?.map((p: any) => [p.name, p.value]) || [];
    }

    // Generate CSV content
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map((val: any) => `"${String(val).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `GoalFlow_${reportType}_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 min-h-[50vh]">
        <div className="w-10 h-10 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
        <p className="text-slate-400 dark:text-slate-500 text-xs mt-4">Compiling progress vectors and logs...</p>
      </div>
    );
  }

  // Define some mockup points for Daily/Monthly activity charts if timeframe changes
  const timeframeData = timeframe === 'daily' 
    ? analyticsData?.weeklyActivity?.slice(-3) // daily subset 
    : timeframe === 'monthly'
      ? [...(analyticsData?.weeklyActivity || []), { day: 'Wk 3', createdGoals: 3, completedTasks: 8 }, { day: 'Wk 4', createdGoals: 4, completedTasks: 12 }]
      : analyticsData?.weeklyActivity;

  return (
    <div className="space-y-6 animate-fade-in" id="reports_view">
      
      {/* Top filter banner with export buttons */}
      <div className="glass-card p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
        <div className="flex bg-black/15 p-1 rounded-xl border border-white/5" id="timeframe_triggers">
          <button
            onClick={() => setTimeframe('daily')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              timeframe === 'daily' ? 'bg-white dark:bg-slate-800 text-slate-850 dark:text-white shadow' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            Daily Report
          </button>
          <button
            onClick={() => setTimeframe('weekly')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              timeframe === 'weekly' ? 'bg-white dark:bg-slate-800 text-slate-850 dark:text-white shadow' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            Weekly Report
          </button>
          <button
            onClick={() => setTimeframe('monthly')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              timeframe === 'monthly' ? 'bg-white dark:bg-slate-800 text-slate-850 dark:text-white shadow' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            Monthly Report
          </button>
        </div>

        <div className="flex gap-2.5">
          <button
            onClick={() => handleExportCSV('goals')}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-850 text-white rounded-xl text-xs font-semibold transition-all shadow-sm"
          >
            <Download className="w-3.5 h-3.5" /> Export Goals CSV
          </button>
          {user.role === 'admin' && (
            <button
              onClick={() => handleExportCSV('users')}
              className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold transition-all shadow-sm"
            >
              <Download className="w-3.5 h-3.5" /> Export Users CSV
            </button>
          )}
        </div>
      </div>

      {/* Main Stats Summary Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card p-5 rounded-2xl shadow-sm text-center">
          <div className="w-12 h-12 bg-blue-100 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
            <Target className="w-6 h-6" />
          </div>
          <h4 className="text-2xl font-black text-slate-850 dark:text-white">{metrics?.totalGoals || 0}</h4>
          <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold block mt-1 uppercase tracking-wider">Total Goals Managed</span>
          <span className="text-[10px] text-emerald-500 font-bold block mt-2">{metrics?.completedGoals || 0} completed successfully</span>
        </div>

        <div className="glass-card p-5 rounded-2xl shadow-sm text-center">
          <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
            <CheckCircle className="w-6 h-6" />
          </div>
          <h4 className="text-2xl font-black text-slate-850 dark:text-white">{metrics?.completedTasks || 0}</h4>
          <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold block mt-1 uppercase tracking-wider">Completed Tasks</span>
          <span className="text-[10px] text-amber-500 font-bold block mt-2">{metrics?.pendingTasks || 0} tasks currently pending</span>
        </div>

        <div className="glass-card p-5 rounded-2xl shadow-sm text-center">
          <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
            <TrendingUp className="w-6 h-6" />
          </div>
          <h4 className="text-2xl font-black text-slate-850 dark:text-white">{metrics?.overallProgress || 0}%</h4>
          <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold block mt-1 uppercase tracking-wider">Completion Percentage</span>
          <div className="w-24 bg-slate-100 dark:bg-slate-850 h-1.5 rounded-full mx-auto mt-3 overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-blue-500 to-emerald-500" 
              style={{ width: `${metrics?.overallProgress || 0}%` }}
            />
          </div>
        </div>
      </div>

      {/* Complex charts area */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Progress activities area chart */}
        <div className="glass-card p-5 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-bold text-slate-850 dark:text-white text-sm tracking-tight">System Milestone Trends</h4>
            <span className="text-[10px] text-slate-400 font-extrabold uppercase">Milestone Delta activities</span>
          </div>
          <div className="h-64">
            {timeframeData ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={timeframeData}>
                  <defs>
                    <linearGradient id="colorTasks" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.1} />
                  <XAxis dataKey="day" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.8)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '12px' }}
                    itemStyle={{ color: '#fff', fontSize: '12px' }}
                  />
                  <Area type="monotone" dataKey="completedTasks" stroke="#10B981" fillOpacity={1} fill="url(#colorTasks)" name="Tasks Completed" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-slate-400 text-xs text-center py-12">No trend metrics found.</p>
            )}
          </div>
        </div>

        {/* Priority distribution pie chart */}
        <div className="glass-card p-5 rounded-2xl shadow-sm">
          <h4 className="font-bold text-slate-850 dark:text-white text-sm tracking-tight mb-4">Task Priority Breakdown</h4>
          <div className="h-64 flex flex-col md:flex-row items-center justify-around gap-4">
            <div className="w-48 h-48 shrink-0">
              {analyticsData?.priorityDistribution && analyticsData.priorityDistribution.some((p: any) => p.value > 0) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analyticsData.priorityDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {analyticsData.priorityDistribution.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.8)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '12px' }}
                      itemStyle={{ color: '#fff', fontSize: '11px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-slate-400 text-xs">No tasks.</div>
              )}
            </div>

            <div className="space-y-3 flex-1">
              {analyticsData?.priorityDistribution?.map((p: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between text-xs font-semibold p-2.5 bg-black/10 dark:bg-black/20 rounded-xl border border-black/5 dark:border-white/5">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                    <span className="text-slate-700 dark:text-slate-300">{p.name}</span>
                  </div>
                  <span className="text-slate-800 dark:text-white font-bold">{p.value} goals</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* Goal completion history table */}
      <div className="glass-card p-5 rounded-2xl shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-bold text-slate-850 dark:text-white text-sm tracking-tight flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-500 shrink-0" />
            Goal Completion History
          </h4>
          <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">Accomplished Hall of fame</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">Goal Title</th>
                <th className="py-3 px-4">Owner Member</th>
                <th className="py-3 px-4">Priority Level</th>
                <th className="py-3 px-4">Target Due Date</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
              {analyticsData?.completedGoalsHistory?.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-6 text-slate-400">
                    No completed goals in system archives yet. Let's finish some milestone tasks!
                  </td>
                </tr>
              ) : (
                analyticsData?.completedGoalsHistory?.map((hist: any, idx: number) => (
                  <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/10 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-200">{hist.title}</td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{hist.assignedTo}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold border ${
                        hist.priority === 'High' ? 'text-rose-500 border-rose-500/10' : 'text-amber-500 border-amber-500/10'
                      }`}>
                        {hist.priority}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500">{hist.completedAt}</td>
                    <td className="py-3 px-4 text-right">
                      <span className="text-xs text-emerald-500 font-bold">Completed 🎉</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
