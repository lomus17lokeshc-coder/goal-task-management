import React, { useState, useEffect, useRef } from 'react';
import Auth from './components/Auth';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import UserDashboard from './components/UserDashboard';
import AdminDashboard from './components/AdminDashboard';
import GoalsManager from './components/GoalsManager';
import ChatRoom from './components/ChatRoom';
import ReportsView from './components/ReportsView';
import ProfileView from './components/ProfileView';
import ActivityLogs from './components/ActivityLogs';
import { User, Goal, Notification } from './types';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [goals, setGoals] = useState<Goal[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [collapsed, setCollapsed] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [loading, setLoading] = useState(true);

  const socketRef = useRef<WebSocket | null>(null);

  // Load Session and Theme on mount
  useEffect(() => {
    // Theme load
    const savedTheme = localStorage.getItem('goalflow_theme') as 'dark' | 'light' || 'dark';
    setTheme(savedTheme);

    // Session load
    const savedUserId = localStorage.getItem('goalflow_user_id');
    if (savedUserId) {
      fetch('/api/auth/session', {
        headers: { 'Authorization': `Bearer ${savedUserId}` }
      })
        .then(res => {
          if (res.ok) return res.json();
          throw new Error('Invalid session');
        })
        .then(data => {
          setUser(data.user);
        })
        .catch(() => {
          localStorage.removeItem('goalflow_user_id');
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  // Fetch goals and notifications when user is authenticated
  const fetchGoals = async () => {
    if (!user) return;
    try {
      const res = await fetch('/api/goals', {
        headers: { 'Authorization': `Bearer ${user.id}` }
      });
      const data = await res.json();
      setGoals(data);
    } catch (err) {
      console.error('Failed to fetch goals:', err);
    }
  };

  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const res = await fetch('/api/notifications', {
        headers: { 'Authorization': `Bearer ${user.id}` }
      });
      const data = await res.json();
      setNotifications(data);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    }
  };

  useEffect(() => {
    if (user) {
      fetchGoals();
      fetchNotifications();

      // Establish a global light WS channel to receive real-time notifications/chat alerts in the background!
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.host;
      const wsUrl = `${protocol}//${host}/ws`;

      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;

      socket.onopen = () => {
        socket.send(JSON.stringify({
          type: 'register',
          userId: user.id
        }));
      };

      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          
          // Re-fetch notifications and goals on completion events or messages
          if (payload.type === 'notification' || payload.type === 'message') {
            fetchNotifications();
            fetchGoals();
          }
        } catch (err) {
          console.error(err);
        }
      };

      return () => {
        if (socketRef.current) socketRef.current.close();
      };
    }
  }, [user]);

  const handleTaskToggle = async (taskId: string, isCompleted: boolean) => {
    if (!user) return;
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.id}`
        },
        body: JSON.stringify({ isCompleted }),
      });

      if (res.ok) {
        // Refresh local data streams
        await fetchGoals();
        await fetchNotifications();
      }
    } catch (err) {
      console.error('Failed to toggle task:', err);
    }
  };

  const handleMarkNotificationRead = async (id: string) => {
    if (!user) return;
    try {
      const res = await fetch(`/api/notifications/${id}/read`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${user.id}` }
      });

      if (res.ok) {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('goalflow_user_id');
    setUser(null);
    setActiveTab('dashboard');
    setGoals([]);
    setNotifications([]);
    if (socketRef.current) socketRef.current.close();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
        <p className="text-slate-400 text-xs mt-4 uppercase tracking-widest font-black">Bootstrapping Workspace Engine...</p>
      </div>
    );
  }

  // Render Login screen if not authenticated
  if (!user) {
    return <Auth onLoginSuccess={(loggedInUser) => setUser(loggedInUser)} />;
  }

  // Render appropriate components based on the active tab
  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return user.role === 'admin' 
          ? <AdminDashboard user={user} onUserDeleted={() => { fetchGoals(); }} />
          : <UserDashboard user={user} goals={goals} onTaskToggle={handleTaskToggle} />;
      case 'goals':
        return <GoalsManager user={user} goals={goals} onGoalCreated={() => { fetchGoals(); fetchNotifications(); }} />;
      case 'chat':
        return <ChatRoom user={user} />;
      case 'reports':
        return <ReportsView user={user} goals={goals} />;
      case 'users':
        return user.role === 'admin' 
          ? <AdminDashboard user={user} onUserDeleted={() => { fetchGoals(); }} />
          : <UserDashboard user={user} goals={goals} onTaskToggle={handleTaskToggle} />;
      case 'activity':
        return <ActivityLogs user={user} />;
      case 'profile':
        return <ProfileView user={user} onProfileUpdated={(updated) => setUser(updated)} />;
      default:
        return user.role === 'admin' 
          ? <AdminDashboard user={user} onUserDeleted={() => { fetchGoals(); }} />
          : <UserDashboard user={user} goals={goals} onTaskToggle={handleTaskToggle} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0b0f19] text-slate-800 dark:text-slate-100 flex transition-all duration-200 relative overflow-hidden">
      {/* Decorative ambient glass glows */}
      <div className="glow-blur w-96 h-96 bg-indigo-500/15 dark:bg-indigo-600/10 top-[-10%] right-[-5%]" />
      <div className="glow-blur w-96 h-96 bg-emerald-500/10 dark:bg-emerald-600/5 bottom-[15%] left-[-10%]" />
      <div className="glow-blur w-80 h-80 bg-blue-500/10 dark:bg-blue-600/5 top-[40%] right-[15%]" />

      {/* Sidebar Navigation */}
      <Sidebar 
        user={user} 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        onLogout={handleLogout}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
      />

      {/* Main workspace arena */}
      <div className={`flex-1 flex flex-col min-w-0 transition-all duration-300 relative z-10 ${collapsed ? 'md:pl-20' : 'md:pl-64'}`}>
        <Header 
          user={user} 
          activeTab={activeTab} 
          notifications={notifications}
          onMarkNotificationRead={handleMarkNotificationRead}
          collapsed={collapsed}
          setCollapsed={setCollapsed}
          theme={theme}
          setTheme={setTheme}
        />
        
        {/* Page content padding wrapper */}
        <main className="p-6 flex-1 overflow-y-auto relative">
          <div className="max-w-7xl mx-auto w-full h-full relative z-10">
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  );
}
