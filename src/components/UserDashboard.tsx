import React, { useEffect, useState } from 'react';
import { 
  Target, 
  CheckSquare, 
  Clock, 
  TrendingUp, 
  AlertCircle, 
  Calendar, 
  Paperclip,
  CheckCircle,
  PlayCircle,
  FileText
} from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { Goal, Objective, Task, DashboardMetrics } from '../types';

interface UserDashboardProps {
  user: any;
  goals: Goal[];
  onTaskToggle: (taskId: string, isCompleted: boolean) => void;
}

export default function UserDashboard({ user, goals, onTaskToggle }: UserDashboardProps) {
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
  const [loading, setLoading] = useState(true);
  const [expandedGoalId, setExpandedGoalId] = useState<string | null>(null);
  const [objectivesMap, setObjectivesMap] = useState<Record<string, Objective[]>>({});
  const [tasksMap, setTasksMap] = useState<Record<string, Task[]>>({});

  // Load metrics & analytics data
  useEffect(() => {
    async function loadDashboardData() {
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

        // If there is any goal, auto expand the first one
        if (goals.length > 0) {
          setExpandedGoalId(goals[0].id);
          await loadGoalDetails(goals[0].id);
        }
      } catch (err) {
        console.error('Error loading user dashboard stats:', err);
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, [goals, user.id]);

  // Load objectives and tasks for a specific expanded goal
  const loadGoalDetails = async (goalId: string) => {
    try {
      const objRes = await fetch(`/api/objectives?goalId=${goalId}`, {
        headers: { 'Authorization': `Bearer ${user.id}` }
      });
      const objs: Objective[] = await objRes.json();
      setObjectivesMap(prev => ({ ...prev, [goalId]: objs }));

      const taskRes = await fetch(`/api/tasks?goalId=${goalId}`, {
        headers: { 'Authorization': `Bearer ${user.id}` }
      });
      const ts: Task[] = await taskRes.json();
      setTasksMap(prev => ({ ...prev, [goalId]: ts }));
    } catch (err) {
      console.error('Failed to load goal details:', err);
    }
  };

  const handleGoalExpand = async (goalId: string) => {
    if (expandedGoalId === goalId) {
      setExpandedGoalId(null);
    } else {
      setExpandedGoalId(goalId);
      await loadGoalDetails(goalId);
    }
  };

  const handleCheckboxChange = async (taskId: string, currentStatus: boolean, goalId: string) => {
    // Optimistic local state update for snappy UI
    const updatedTasks = (tasksMap[goalId] || []).map(t => {
      if (t.id === taskId) {
        return { ...t, isCompleted: !currentStatus };
      }
      return t;
    });
    setTasksMap(prev => ({ ...prev, [goalId]: updatedTasks }));

    // Trigger parent callback (which syncs with DB & re-renders global goals list)
    onTaskToggle(taskId, !currentStatus);

    // Give database a tiny window to save and then reload details to reflect objective/goal completion
    setTimeout(() => {
      loadGoalDetails(goalId);
    }, 150);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'High': return 'text-rose-500 bg-rose-500/10 border-rose-500/20';
      case 'Medium': return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
      default: return 'text-blue-500 bg-blue-500/10 border-blue-500/20';
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 min-h-[50vh]">
        <div className="w-10 h-10 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
        <p className="text-slate-400 dark:text-slate-500 text-xs mt-4">Assembling your workspace analytics...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in" id="user_dashboard">
      {/* Metrics Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="metrics_cards">
        <div className="glass-card p-4 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-blue-100 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-xl">
            <Target className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold block">Assigned Goals</span>
            <span className="text-xl font-bold text-slate-800 dark:text-white mt-1 block">
              {metrics.totalGoals} <span className="text-xs font-medium text-slate-400">/ {metrics.completedGoals} done</span>
            </span>
          </div>
        </div>

        <div className="glass-card p-4 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl">
            <CheckSquare className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold block">Total Tasks</span>
            <span className="text-xl font-bold text-slate-800 dark:text-white mt-1 block">
              {metrics.totalTasks} <span className="text-xs font-medium text-slate-400">/ {metrics.completedTasks} done</span>
            </span>
          </div>
        </div>

        <div className="glass-card p-4 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-amber-100 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-xl">
            <Clock className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold block">Pending Work</span>
            <span className="text-xl font-bold text-slate-800 dark:text-white mt-1 block">
              {metrics.pendingTasks} <span className="text-xs font-medium text-slate-400">tasks left</span>
            </span>
          </div>
        </div>

        <div className="glass-card p-4 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-indigo-100 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-xl">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div className="min-w-0 w-full">
            <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold block">Overall Progress</span>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xl font-bold text-slate-800 dark:text-white">{metrics.overallProgress}%</span>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden shrink-0 max-w-[80px]">
                <div 
                  className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${metrics.overallProgress}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Goals Interactive Module */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-800 dark:text-white text-base tracking-tight">Assigned Action Goals</h3>
            <span className="text-xs text-slate-400 dark:text-slate-500">Click goal card to toggle milestone tasks</span>
          </div>

          {goals.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-slate-400 dark:text-slate-500">
              <Target className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-700 mb-3" />
              <p className="font-medium text-sm">No goals currently assigned to you</p>
              <p className="text-xs mt-1 text-slate-400">Ask the administrator to create and assign tasks to you.</p>
            </div>
          ) : (
            <div className="space-y-4" id="goals_accordion">
              {goals.map(goal => {
                const isExpanded = expandedGoalId === goal.id;
                const objectives = objectivesMap[goal.id] || [];
                const tasks = tasksMap[goal.id] || [];

                return (
                  <div 
                    key={goal.id}
                    className={`glass-card rounded-2xl overflow-hidden transition-all duration-300 shadow-sm ${
                      isExpanded 
                        ? 'ring-1 ring-blue-500/20' 
                        : ''
                    }`}
                  >
                    {/* Goal Card Header */}
                    <div 
                      onClick={() => handleGoalExpand(goal.id)}
                      className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/50 dark:hover:bg-slate-850/30 transition-all"
                    >
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 border rounded-md shrink-0 ${getPriorityColor(goal.priority)}`}>
                            {goal.priority} Priority
                          </span>
                          {goal.isCompleted ? (
                            <span className="text-[10px] uppercase font-bold tracking-wider bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-md border border-emerald-500/10">
                              Completed 🎉
                            </span>
                          ) : (
                            <span className="text-[10px] uppercase font-bold tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded-md">
                              In Progress
                            </span>
                          )}
                        </div>
                        <h4 className="font-bold text-slate-800 dark:text-white text-base tracking-tight pt-1">
                          {goal.title}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 pt-0.5 leading-relaxed">
                          {goal.description}
                        </p>
                      </div>

                      {/* Progress and due dates */}
                      <div className="flex items-center gap-6 shrink-0">
                        <div className="text-right space-y-1">
                          <span className="text-slate-400 dark:text-slate-500 text-xs flex items-center gap-1 justify-end font-medium">
                            <Calendar className="w-3.5 h-3.5" />
                            {goal.dueDate}
                          </span>
                          <div className="flex items-center gap-2 justify-end pt-0.5">
                            <span className="text-sm font-bold text-slate-800 dark:text-white">{goal.progress}%</span>
                            <div className="w-16 bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-gradient-to-r from-blue-500 to-emerald-500"
                                style={{ width: `${goal.progress}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Expandable Objectives & Tasks Area */}
                    {isExpanded && (
                      <div className="border-t border-slate-100 dark:border-slate-850 p-5 bg-slate-50/30 dark:bg-slate-950/20 space-y-5 animate-fade-in">
                        {objectives.length === 0 ? (
                          <p className="text-slate-400 dark:text-slate-500 text-xs text-center py-4">No objectives or milestones assigned for this goal.</p>
                        ) : (
                          objectives.map(obj => {
                            const objTasks = tasks.filter(t => t.objectiveId === obj.id);

                            return (
                              <div key={obj.id} className="space-y-2.5">
                                {/* Objective header */}
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${obj.isCompleted ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'}`} />
                                    <h5 className="text-xs font-bold text-slate-700 dark:text-slate-300">{obj.title}</h5>
                                  </div>
                                  <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                                    Milestone Progress: {obj.progress}%
                                  </span>
                                </div>

                                {/* Checklist of Tasks */}
                                <div className="glass-card rounded-xl divide-y divide-black/[0.04] dark:divide-white/[0.04]">
                                  {objTasks.length === 0 ? (
                                    <p className="p-3 text-[11px] text-slate-400 dark:text-slate-500 text-center">No tasks assigned for this milestone.</p>
                                  ) : (
                                    objTasks.map(task => (
                                      <div 
                                        key={task.id} 
                                        className={`p-3.5 flex items-center justify-between gap-4 group transition-colors hover:bg-slate-50/40 dark:hover:bg-slate-850/20 ${
                                          task.isCompleted ? 'bg-slate-50/20 dark:bg-slate-950/10' : ''
                                        }`}
                                      >
                                        <div className="flex items-start gap-3 flex-1 min-w-0">
                                          <input
                                            type="checkbox"
                                            checked={task.isCompleted}
                                            onChange={() => handleCheckboxChange(task.id, task.isCompleted, goal.id)}
                                            className="w-4.5 h-4.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500/40 dark:bg-slate-950 dark:border-slate-800 mt-0.5 shrink-0 transition-colors"
                                            id={`task_checkbox_${task.id}`}
                                          />
                                          <div className="min-w-0">
                                            <p className={`text-xs font-medium text-slate-800 dark:text-slate-200 transition-all ${
                                              task.isCompleted ? 'line-through text-slate-400 dark:text-slate-500' : ''
                                            }`}>
                                              {task.title}
                                            </p>
                                            <div className="flex items-center gap-3 mt-1 flex-wrap">
                                              <span className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1">
                                                <Clock className="w-3 h-3" /> Due {task.dueDate}
                                              </span>
                                              <span className={`text-[9px] uppercase font-extrabold px-1.5 py-0.2 rounded border ${getPriorityColor(task.priority)}`}>
                                                {task.priority}
                                              </span>
                                              {task.attachmentUrl && (
                                                <a 
                                                  href={task.attachmentUrl} 
                                                  target="_blank" 
                                                  rel="noreferrer"
                                                  className="text-[10px] text-blue-500 hover:underline flex items-center gap-1 font-semibold"
                                                >
                                                  <Paperclip className="w-3 h-3" /> {task.attachmentName || 'Attachment'}
                                                </a>
                                              )}
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    ))
                                  )}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right 1 Column: Charts & Analytics Summary */}
        <div className="space-y-6">
          {/* Priority Pie Distribution */}
          <div className="glass-card p-5 rounded-2xl shadow-sm">
            <h4 className="font-bold text-slate-800 dark:text-white text-sm tracking-tight mb-4">Priority Distribution</h4>
            <div className="h-56">
              {analyticsData && analyticsData.priorityDistribution && analyticsData.priorityDistribution.some((p: any) => p.value > 0) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analyticsData.priorityDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {analyticsData.priorityDistribution.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.8)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '12px' }}
                      labelStyle={{ color: '#fff' }}
                      itemStyle={{ color: '#fff', fontSize: '12px' }}
                    />
                    <Legend 
                      verticalAlign="bottom" 
                      height={36} 
                      iconSize={10} 
                      formatter={(value) => <span className="text-slate-500 dark:text-slate-400 text-xs">{value}</span>}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-slate-400 dark:text-slate-500 text-xs">
                  <TrendingUp className="w-8 h-8 text-slate-300 dark:text-slate-700 mb-2" />
                  No goals available for distribution chart.
                </div>
              )}
            </div>
          </div>

          {/* Weekly Task Completion activity */}
          <div className="glass-card p-5 rounded-2xl shadow-sm">
            <h4 className="font-bold text-slate-800 dark:text-white text-sm tracking-tight mb-4">Weekly Task Completions</h4>
            <div className="h-52">
              {analyticsData && analyticsData.weeklyActivity ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analyticsData.weeklyActivity}>
                    <XAxis dataKey="day" stroke="#64748b" fontSize={11} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.8)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '12px' }}
                      itemStyle={{ color: '#fff', fontSize: '12px' }}
                      labelStyle={{ display: 'none' }}
                    />
                    <Bar dataKey="completedTasks" fill="#10B981" radius={[4, 4, 0, 0]} name="Tasks Completed" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-slate-400 dark:text-slate-500 text-xs">
                  Loading activity logs...
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
