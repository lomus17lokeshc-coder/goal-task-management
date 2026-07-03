export type UserRole = 'admin' | 'user';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  badges: string[];
  achievements: string[];
  createdAt: string;
}

export type PriorityLevel = 'Low' | 'Medium' | 'High';

export interface Goal {
  id: string;
  title: string;
  description: string;
  priority: PriorityLevel;
  createdBy: string;
  assignedTo: string; // User ID
  progress: number; // 0 to 100
  isCompleted: boolean;
  dueDate: string;
  createdAt: string;
}

export interface Objective {
  id: string;
  goalId: string;
  title: string;
  progress: number; // 0 or 100
  isCompleted: boolean;
  createdAt: string;
}

export interface Task {
  id: string;
  objectiveId: string;
  goalId: string;
  title: string;
  isCompleted: boolean;
  assignedTo: string; // User ID
  priority: PriorityLevel;
  dueDate: string;
  attachmentUrl?: string;
  attachmentName?: string;
  createdAt: string;
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  message: string;
  timestamp: string;
  isRead: boolean;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'task_assigned' | 'task_due' | 'goal_completed' | 'new_message' | 'system';
  isRead: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  timestamp: string;
}

export interface DashboardMetrics {
  totalGoals: number;
  completedGoals: number;
  pendingGoals: number;
  totalObjectives: number;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  overallProgress: number;
}
