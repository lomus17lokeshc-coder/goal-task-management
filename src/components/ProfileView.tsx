import React, { useState } from 'react';
import { 
  User as UserIcon, 
  Mail, 
  Key, 
  Award, 
  Check, 
  AlertCircle,
  Save,
  Palette,
  ShieldCheck,
  Zap,
  Star,
  Compass
} from 'lucide-react';
import { User } from '../types';

interface ProfileViewProps {
  user: User;
  onProfileUpdated: (updatedUser: User) => void;
}

export default function ProfileView({ user, onProfileUpdated }: ProfileViewProps) {
  // Profile update state
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [avatar, setAvatar] = useState(user.avatar);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState('');

  // Password update state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loadingPassword, setLoadingPassword] = useState(false);

  // Avatar presets list
  const avatarsList = [
    `https://api.dicebear.com/7.x/avataaars/svg?seed=Alex`,
    `https://api.dicebear.com/7.x/avataaars/svg?seed=Jordan`,
    `https://api.dicebear.com/7.x/avataaars/svg?seed=Taylor`,
    `https://api.dicebear.com/7.x/avataaars/svg?seed=Casey`,
    `https://api.dicebear.com/7.x/avataaars/svg?seed=Morgan`,
    `https://api.dicebear.com/7.x/avataaars/svg?seed=Riley`,
    `https://api.dicebear.com/7.x/avataaars/svg?seed=Harper`,
    `https://api.dicebear.com/7.x/avataaars/svg?seed=Sam`
  ];

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess(false);
    setLoadingProfile(true);

    try {
      const res = await fetch('/api/auth/profile', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.id}`
        },
        body: JSON.stringify({ name, email, avatar }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update profile');

      setProfileSuccess(true);
      onProfileUpdated(data.user);
    } catch (err: any) {
      setProfileError(err.message);
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess(false);
    setLoadingPassword(true);

    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.id}`
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update password');

      setPasswordSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      setPasswordError(err.message);
    } finally {
      setLoadingPassword(false);
    }
  };

  // Badge configuration maps to help style individual badges
  const getBadgeStyle = (badge: string) => {
    switch (badge) {
      case 'pioneer':
        return {
          icon: Zap,
          title: 'System Pioneer',
          color: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
          desc: 'First users registered during early platform genesis'
        };
      case 'leader':
        return {
          icon: ShieldCheck,
          title: 'Administrative Leader',
          color: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
          desc: 'Authority controller driving core milestone vectors'
        };
      case 'gold-medal':
        return {
          icon: Star,
          title: 'Goal Master Gold',
          color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
          desc: 'Successfully finished an assigned master goal checklist'
        };
      default:
        return {
          icon: Compass,
          title: 'Explorer Merit',
          color: 'text-purple-500 bg-purple-500/10 border-purple-500/20',
          desc: 'Beginning the journey of interactive project management'
        };
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in" id="profile_view">
      
      {/* Left Column: Avatar & Dynamic Badges list */}
      <div className="space-y-6">
        <div className="glass-card p-6 rounded-2xl text-center">
          <img 
            src={avatar} 
            alt={user.name} 
            className="w-24 h-24 rounded-full mx-auto bg-slate-50 dark:bg-slate-950 border-2 border-indigo-500/20 p-1" 
            referrerPolicy="no-referrer"
          />
          <h4 className="font-extrabold text-slate-800 dark:text-white text-base mt-4">{user.name}</h4>
          <span className="text-xs text-slate-400 capitalize">{user.role} member</span>

          <div className="mt-6 pt-5 border-t border-black/5 dark:border-white/5 text-left">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-3">Quick Change Avatar Preset</span>
            <div className="grid grid-cols-4 gap-2">
              {avatarsList.map((av, idx) => (
                <button
                  key={idx}
                  onClick={() => setAvatar(av)}
                  className={`p-1 bg-white/5 hover:bg-white/10 border rounded-xl hover:border-indigo-500/30 transition-all cursor-pointer ${
                    avatar === av ? 'border-indigo-500 ring-2 ring-indigo-500/10' : 'border-white/5'
                  }`}
                >
                  <img src={av} alt="Avatar preset" className="w-10 h-10 rounded-full" referrerPolicy="no-referrer" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Gamified Achievements & Badges checklist card */}
        <div className="glass-card p-5 rounded-2xl space-y-4">
          <div className="flex items-center gap-2 text-indigo-500 border-b border-black/5 dark:border-white/5 pb-3">
            <Award className="w-5 h-5 shrink-0" />
            <h4 className="font-bold text-slate-850 dark:text-white text-sm">Achievements & Merit Badges</h4>
          </div>

          <div className="space-y-3">
            {user.badges.map((bName, idx) => {
              const bConf = getBadgeStyle(bName);
              const BadgeIcon = bConf.icon;

              return (
                <div key={idx} className={`p-3 border rounded-xl flex items-start gap-3.5 transition-colors ${bConf.color}`}>
                  <div className="p-2 bg-white/20 dark:bg-slate-900/30 rounded-lg shrink-0">
                    <BadgeIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="font-bold text-xs block">{bConf.title}</span>
                    <span className="text-[10px] opacity-80 mt-0.5 block leading-relaxed">{bConf.desc}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Column: Forms inputs for Edit Profile & Change Password */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Profile details form */}
        <div className="glass-card p-6 rounded-2xl">
          <h4 className="font-bold text-slate-800 dark:text-white text-base mb-4 border-b border-black/5 dark:border-white/5 pb-3 flex items-center gap-2">
            <UserIcon className="w-5 h-5 text-indigo-500" />
            Personal Identification details
          </h4>

          {profileSuccess && (
            <div className="mb-4 p-3 bg-emerald-950/50 border border-emerald-800/60 rounded-xl text-emerald-200 text-xs flex items-center gap-2 animate-fade-in">
              <Check className="w-4 h-4 text-emerald-400" />
              <span>Profile identification details saved successfully!</span>
            </div>
          )}

          {profileError && (
            <div className="mb-4 p-3 bg-red-950/50 border border-red-800/60 rounded-xl text-red-200 text-xs flex items-center gap-2 animate-fade-in">
              <AlertCircle className="w-4 h-4 text-red-400" />
              <span>{profileError}</span>
            </div>
          )}

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-xs glass-input rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-white outline-none focus:border-indigo-500/50"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-xs glass-input rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-white outline-none focus:border-indigo-500/50"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loadingProfile}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold py-2.5 px-4 rounded-xl transition-all shadow-md shadow-indigo-500/10 flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Save Profile identification
            </button>
          </form>
        </div>

        {/* Password details form */}
        <div className="glass-card p-6 rounded-2xl">
          <h4 className="font-bold text-slate-800 dark:text-white text-base mb-4 border-b border-black/5 dark:border-white/5 pb-3 flex items-center gap-2">
            <Key className="w-5 h-5 text-amber-500" />
            Security Password Credentials
          </h4>

          {passwordSuccess && (
            <div className="mb-4 p-3 bg-emerald-950/50 border border-emerald-800/60 rounded-xl text-emerald-200 text-xs flex items-center gap-2 animate-fade-in">
              <Check className="w-4 h-4 text-emerald-400" />
              <span>Password updated successfully!</span>
            </div>
          )}

          {passwordError && (
            <div className="mb-4 p-3 bg-red-950/50 border border-red-800/60 rounded-xl text-red-200 text-xs flex items-center gap-2 animate-fade-in">
              <AlertCircle className="w-4 h-4 text-red-400" />
              <span>{passwordError}</span>
            </div>
          )}

          <form onSubmit={handleUpdatePassword} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Current Password</label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full text-xs glass-input rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-white outline-none focus:border-indigo-500/50"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">New Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full text-xs glass-input rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-white outline-none focus:border-indigo-500/50"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loadingPassword}
              className="bg-slate-900 dark:bg-slate-800 hover:bg-slate-850 dark:hover:bg-slate-700 text-white text-xs font-semibold py-2.5 px-4 rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Update Credentials
            </button>
          </form>
        </div>

      </div>

    </div>
  );
}
