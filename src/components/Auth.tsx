import React, { useState } from 'react';
import { Mail, Lock, User, Key, Check, AlertCircle, ArrowRight } from 'lucide-react';

interface AuthProps {
  onLoginSuccess: (user: any) => void;
}

export default function Auth({ onLoginSuccess }: AuthProps) {
  const [tab, setTab] = useState<'login' | 'register' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [tempPassword, setTempPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      if (tab === 'login') {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Login failed');
        
        localStorage.setItem('goalflow_user_id', data.user.id);
        onLoginSuccess(data.user);
      } else if (tab === 'register') {
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Registration failed');
        
        localStorage.setItem('goalflow_user_id', data.user.id);
        onLoginSuccess(data.user);
      } else if (tab === 'forgot') {
        const response = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Reset failed');
        
        setTempPassword(data.tempPassword);
        setMessage(data.message);
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleUseDemo = (role: 'admin' | 'user') => {
    setEmail(role === 'admin' ? 'admin@goalflow.com' : 'user@goalflow.com');
    setPassword(role === 'admin' ? 'admin123' : 'user123');
    setTab('login');
    setError('');
    setMessage('');
  };

  return (
    <div className="min-h-screen bg-[#0b0f19] flex flex-col items-center justify-center p-4 relative overflow-hidden" id="auth_container">
      {/* Decorative ambient background glows */}
      <div className="glow-blur w-96 h-96 bg-indigo-500/20 top-[-10%] right-[-5%]" />
      <div className="glow-blur w-96 h-96 bg-emerald-500/15 bottom-[10%] left-[-10%]" />
      <div className="glow-blur w-80 h-80 bg-blue-500/15 top-[40%] right-[15%]" />

      <div className="w-full max-w-md glass-card rounded-3xl p-8 relative z-10" id="auth_card">
        {/* Header / Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3 bg-gradient-to-br from-blue-500 to-emerald-500 rounded-2xl text-white font-black text-2xl tracking-tight shadow-lg shadow-blue-500/20 mb-3" id="app_logo">
            GF
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white font-sans">GoalFlow</h1>
          <p className="text-slate-400 text-sm mt-1">AI Goal & Task Management Platform</p>
        </div>

        {/* Tab triggers */}
        {tab !== 'forgot' && (
          <div className="flex bg-black/20 p-1 rounded-xl mb-6 border border-white/5" id="auth_tabs">
            <button
              onClick={() => { setTab('login'); setError(''); setMessage(''); }}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${
                tab === 'login'
                  ? 'bg-white/10 text-white shadow-sm border border-white/10'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              id="tab_login"
            >
              Sign In
            </button>
            <button
              onClick={() => { setTab('register'); setError(''); setMessage(''); }}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${
                tab === 'register'
                  ? 'bg-white/10 text-white shadow-sm border border-white/10'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              id="tab_register"
            >
              Register
            </button>
          </div>
        )}

        {/* Error/Message box */}
        {error && (
          <div className="mb-4 p-3 bg-red-950/50 border border-red-800/60 rounded-xl text-red-200 text-xs flex items-start gap-2 animate-fade-in" id="auth_error">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="mb-4 p-4 bg-emerald-950/50 border border-emerald-800/60 rounded-xl text-emerald-200 text-xs flex flex-col gap-2 animate-fade-in" id="auth_message">
            <div className="flex items-start gap-2">
              <Check className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
              <span>{message}</span>
            </div>
            {tempPassword && (
              <div className="mt-3 p-3 bg-slate-950 border border-emerald-500/30 rounded-lg flex flex-col gap-1 items-center justify-center">
                <span className="text-slate-400 text-[10px] uppercase font-semibold tracking-wider">Temporary Password</span>
                <span className="font-mono text-xl font-bold tracking-widest text-emerald-400">{tempPassword}</span>
                <button
                  type="button"
                  onClick={() => {
                    setPassword(tempPassword);
                    setTab('login');
                    setTempPassword('');
                    setMessage('');
                  }}
                  className="mt-2 text-[11px] text-emerald-400 hover:underline flex items-center gap-1 font-semibold"
                >
                  Apply & Log In Now <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4" id="auth_form">
          {tab === 'register' && (
            <div className="space-y-1.5">
              <label className="text-slate-300 text-xs font-semibold">Full Name</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                  className="w-full glass-input text-white text-sm rounded-xl pl-10 pr-4 py-3 outline-none transition-all"
                  id="reg_name_input"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-slate-300 text-xs font-semibold">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full glass-input text-white text-sm rounded-xl pl-10 pr-4 py-3 outline-none transition-all"
                id="email_input"
              />
            </div>
          </div>

          {tab !== 'forgot' && (
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-slate-300 text-xs font-semibold">Password</label>
                {tab === 'login' && (
                  <button
                    type="button"
                    onClick={() => { setTab('forgot'); setError(''); setMessage(''); }}
                    className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors font-medium"
                    id="btn_to_forgot"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full glass-input text-white text-sm rounded-xl pl-10 pr-4 py-3 outline-none transition-all"
                  id="password_input"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-6 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-semibold py-3 rounded-xl transition-all shadow-lg shadow-indigo-500/20 active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            id="auth_submit_btn"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
            ) : tab === 'login' ? (
              'Sign In'
            ) : tab === 'register' ? (
              'Create Account'
            ) : (
              'Reset Password'
            )}
          </button>

          {tab === 'forgot' && (
            <button
              type="button"
              onClick={() => { setTab('login'); setError(''); setMessage(''); }}
              className="w-full text-center text-xs text-slate-400 hover:text-white transition-colors mt-2"
              id="forgot_back_to_login"
            >
              Back to Sign In
            </button>
          )}
        </form>

        {/* Demo Fast Login panel */}
        <div className="mt-8 pt-6 border-t border-white/5 text-center" id="demo_accounts_panel">
          <p className="text-slate-500 text-[11px] uppercase font-bold tracking-wider mb-3">Quick Demo Access</p>
          <div className="flex gap-3">
            <button
              onClick={() => handleUseDemo('admin')}
              className="flex-1 py-2 px-3 bg-white/5 hover:bg-white/10 border border-white/5 hover:border-indigo-500/30 rounded-xl text-xs text-slate-300 font-medium transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              id="demo_admin_btn"
            >
              <Key className="w-3.5 h-3.5 text-indigo-400" />
              Demo Admin
            </button>
            <button
              onClick={() => handleUseDemo('user')}
              className="flex-1 py-2 px-3 bg-white/5 hover:bg-white/10 border border-white/5 hover:border-emerald-500/30 rounded-xl text-xs text-slate-300 font-medium transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              id="demo_user_btn"
            >
              <Key className="w-3.5 h-3.5 text-emerald-400" />
              Demo User
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
