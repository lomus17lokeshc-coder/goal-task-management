import React, { useEffect, useState } from 'react';
import { Activity, Clock, User, ArrowRight, ShieldCheck } from 'lucide-react';
import { ActivityLog } from '../types';

interface ActivityLogsProps {
  user: any;
}

export default function ActivityLogs({ user }: ActivityLogsProps) {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  const loadLogs = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/activity-logs', {
        headers: { 'Authorization': `Bearer ${user.id}` }
      });
      const data = await res.json();
      setLogs(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [user.id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 min-h-[50vh]">
        <div className="w-10 h-10 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
        <p className="text-slate-400 dark:text-slate-500 text-xs mt-4">Streaming audit trails...</p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 p-5 rounded-2xl shadow-sm space-y-4 animate-fade-in" id="activity_logs_panel">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 flex-wrap gap-2">
        <div className="flex items-center gap-2.5 text-blue-500">
          <Activity className="w-5.5 h-5.5" />
          <h4 className="font-extrabold text-slate-850 dark:text-white text-base">System Audit Trail</h4>
        </div>
        <button
          onClick={loadLogs}
          className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 text-xs rounded-xl font-semibold transition-all border border-slate-200 dark:border-slate-800"
        >
          Refresh Logs
        </button>
      </div>

      <p className="text-xs text-slate-400 dark:text-slate-500 max-w-xl leading-relaxed">
        This is an administrative audit trail log of user sign-ins, password updates, task checklist completions, new assignments, and overall system state changes.
      </p>

      <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
        {logs.length === 0 ? (
          <p className="text-center py-8 text-slate-400 text-xs">No activity logs recorded yet.</p>
        ) : (
          logs.map(log => (
            <div 
              key={log.id} 
              className="p-3.5 bg-slate-50/60 dark:bg-slate-950/40 rounded-xl border border-slate-100 dark:border-slate-850/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="p-1.5 bg-blue-100/40 dark:bg-blue-950/40 text-blue-500 rounded-lg shrink-0 mt-0.5">
                  <User className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-slate-800 dark:text-slate-200">
                    {log.userName} <span className="text-slate-400 font-medium font-mono text-[10px]">({log.userId})</span>
                  </p>
                  <p className="text-slate-600 dark:text-slate-400 mt-1 font-medium">{log.action}</p>
                </div>
              </div>

              <span className="text-[10px] text-slate-400 flex items-center gap-1 shrink-0 font-mono font-bold">
                <Clock className="w-3.5 h-3.5 text-slate-300" />
                {new Date(log.timestamp).toLocaleString()}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
