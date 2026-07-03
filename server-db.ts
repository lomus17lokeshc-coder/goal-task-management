import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { User, Goal, Objective, Task, Message, Notification, ActivityLog } from './src/types';

const DB_FILE = path.join(process.cwd(), 'database.json');

// Interface for database schema
export interface DatabaseSchema {
  users: (User & { passwordHash: string; salt: string })[];
  goals: Goal[];
  objectives: Objective[];
  tasks: Task[];
  messages: Message[];
  notifications: Notification[];
  activityLogs: ActivityLog[];
}

// Secure hash function using Node's crypto
export function hashPassword(password: string, salt: string): string {
  return crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
}

export function generateSalt(): string {
  return crypto.randomBytes(16).toString('hex');
}

// Safe initial state of the database
const INITIAL_DB: DatabaseSchema = {
  users: [],
  goals: [],
  objectives: [],
  tasks: [],
  messages: [],
  notifications: [],
  activityLogs: [],
};

// Seed initial users if database is empty
function seedDatabase(db: DatabaseSchema) {
  if (db.users.length === 0) {
    const adminSalt = generateSalt();
    const adminUser = {
      id: 'admin-1',
      name: 'System Admin',
      email: 'admin@goalflow.com',
      role: 'admin' as const,
      avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=admin',
      badges: ['pioneer', 'leader'],
      achievements: ['First Login', 'System Bootstrapped'],
      createdAt: new Date().toISOString(),
      salt: adminSalt,
      passwordHash: hashPassword('admin123', adminSalt),
    };

    const userSalt = generateSalt();
    const normalUser = {
      id: 'user-1',
      name: 'Alex Johnson',
      email: 'user@goalflow.com',
      role: 'user' as const,
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex',
      badges: ['explorer'],
      achievements: ['Welcome Board', 'First Step'],
      createdAt: new Date().toISOString(),
      salt: userSalt,
      passwordHash: hashPassword('user123', userSalt),
    };

    db.users.push(adminUser, normalUser);

    // Let's seed an initial Goal, Objective and Tasks
    const goalId = 'goal-seed-1';
    const obj1Id = 'obj-seed-1';
    const obj2Id = 'obj-seed-2';

    db.goals.push({
      id: goalId,
      title: 'Master Full Stack Development',
      description: 'Learn the principles of Node.js, React, Express, and WebSocket routing for real-time dashboards.',
      priority: 'High',
      createdBy: 'admin-1',
      assignedTo: 'user-1',
      progress: 0,
      isCompleted: false,
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 14 days later
      createdAt: new Date().toISOString(),
    });

    db.objectives.push(
      {
        id: obj1Id,
        goalId: goalId,
        title: 'Learn React Fundamentals',
        progress: 0,
        isCompleted: false,
        createdAt: new Date().toISOString(),
      },
      {
        id: obj2Id,
        goalId: goalId,
        title: 'Build Express REST API',
        progress: 0,
        isCompleted: false,
        createdAt: new Date().toISOString(),
      }
    );

    db.tasks.push(
      {
        id: 'task-seed-1',
        objectiveId: obj1Id,
        goalId: goalId,
        title: 'Understand JSX and virtual DOM structure',
        isCompleted: false,
        assignedTo: 'user-1',
        priority: 'High',
        dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        createdAt: new Date().toISOString(),
      },
      {
        id: 'task-seed-2',
        objectiveId: obj1Id,
        goalId: goalId,
        title: 'Implement modular folder architecture & hooks',
        isCompleted: false,
        assignedTo: 'user-1',
        priority: 'Medium',
        dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        createdAt: new Date().toISOString(),
      },
      {
        id: 'task-seed-3',
        objectiveId: obj2Id,
        goalId: goalId,
        title: 'Configure custom server routes and WebSocket channels',
        isCompleted: false,
        assignedTo: 'user-1',
        priority: 'High',
        dueDate: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        createdAt: new Date().toISOString(),
      }
    );

    // Initial message
    db.messages.push({
      id: 'msg-seed-1',
      senderId: 'admin-1',
      receiverId: 'user-1',
      message: 'Hello Alex! Welcome to GoalFlow. I have assigned you your first goal: Master Full Stack Development. Let me know if you have any questions!',
      timestamp: new Date().toISOString(),
      isRead: false,
    });

    // Initial Notification
    db.notifications.push({
      id: 'notif-seed-1',
      userId: 'user-1',
      title: 'New Goal Assigned',
      message: 'Admin has assigned you: "Master Full Stack Development"',
      type: 'task_assigned',
      isRead: false,
      createdAt: new Date().toISOString(),
    });

    // Initial activity logs
    db.activityLogs.push({
      id: 'log-seed-1',
      userId: 'admin-1',
      userName: 'System Admin',
      action: 'Seeded system database with default structures and goals.',
      timestamp: new Date().toISOString(),
    });
  }
}

export class DBManager {
  public data: DatabaseSchema = { ...INITIAL_DB };

  constructor() {
    this.load();
  }

  // Load database from file
  public load(): DatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, 'utf8');
        this.data = JSON.parse(fileContent);
      } else {
        this.data = { ...INITIAL_DB };
        this.save();
      }
    } catch (err) {
      console.error('Error loading database, resetting to empty state:', err);
      this.data = { ...INITIAL_DB };
    }
    // Always check/seed database
    seedDatabase(this.data);
    this.save();
    return this.data;
  }

  // Save database back to file atomically
  public save(): void {
    try {
      const tempPath = `${DB_FILE}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(this.data, null, 2), 'utf8');
      fs.renameSync(tempPath, DB_FILE);
    } catch (err) {
      console.error('Failed to save database atomically:', err);
    }
  }

  // Get data methods
  public getUsers() { return this.data.users; }
  public getGoals() { return this.data.goals; }
  public getObjectives() { return this.data.objectives; }
  public getTasks() { return this.data.tasks; }
  public getMessages() { return this.data.messages; }
  public getNotifications() { return this.data.notifications; }
  public getActivityLogs() { return this.data.activityLogs; }

  // Action helpers
  public addActivity(userId: string, userName: string, action: string) {
    const log: ActivityLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      userId,
      userName,
      action,
      timestamp: new Date().toISOString(),
    };
    this.data.activityLogs.unshift(log);
    // Keep logs size reasonable (e.g., last 100 logs)
    if (this.data.activityLogs.length > 100) {
      this.data.activityLogs = this.data.activityLogs.slice(0, 100);
    }
    this.save();
    return log;
  }

  public addNotification(userId: string, title: string, message: string, type: Notification['type']) {
    const notification: Notification = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      userId,
      title,
      message,
      type,
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    this.data.notifications.unshift(notification);
    this.save();
    return notification;
  }

  // Propagates task status to objectives and goals
  public updateCompletionHierarchy(goalId: string) {
    const goalTasks = this.data.tasks.filter(t => t.goalId === goalId);
    const goalObjectives = this.data.objectives.filter(o => o.goalId === goalId);

    // 1. Update objectives
    goalObjectives.forEach(obj => {
      const objTasks = goalTasks.filter(t => t.objectiveId === obj.id);
      if (objTasks.length === 0) {
        obj.isCompleted = false;
        obj.progress = 0;
      } else {
        const completedCount = objTasks.filter(t => t.isCompleted).length;
        obj.isCompleted = completedCount === objTasks.length;
        obj.progress = Math.round((completedCount / objTasks.length) * 100);
      }
    });

    // 2. Update goal completion & progress
    const goal = this.data.goals.find(g => g.id === goalId);
    if (goal) {
      if (goalObjectives.length === 0) {
        goal.isCompleted = false;
        goal.progress = 0;
      } else {
        const completedObjectivesCount = goalObjectives.filter(o => o.isCompleted).length;
        goal.isCompleted = completedObjectivesCount === goalObjectives.length;
        
        // Let's compute average progress of objectives
        const totalProgress = goalObjectives.reduce((sum, o) => sum + o.progress, 0);
        goal.progress = Math.round(totalProgress / goalObjectives.length);
      }

      // If the goal was completed just now and was not marked completed, add achievement/notification
      if (goal.isCompleted && !this.data.notifications.some(n => n.userId === goal.assignedTo && n.type === 'goal_completed' && n.message.includes(goal.title))) {
        this.addNotification(
          goal.assignedTo,
          'Goal Completed! 🎉',
          `Congratulations! You have completed the goal: "${goal.title}"`,
          'goal_completed'
        );

        // Add achievement badge
        const user = this.data.users.find(u => u.id === goal.assignedTo);
        if (user) {
          if (!user.achievements.includes('Goal Master')) {
            user.achievements.push('Goal Master');
            user.badges.push('gold-medal');
          }
        }
      }
    }

    this.save();
  }
}

export const db = new DBManager();
