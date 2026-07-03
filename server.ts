import express from 'express';
import path from 'path';
import http from 'http';
import fs from 'fs';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { db, hashPassword, generateSalt } from './server-db';
import { Goal, Objective, Task, Message, User } from './src/types';

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Use increased limits for base64 uploads
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ limit: '10mb', extended: true }));

  // Static uploads directory serving
  app.use('/uploads', express.static(uploadsDir));

  // Middleware to authenticate via custom Authorization header (Bearer <user-id>)
  const authenticateUser = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Unauthorized: No token provided' });
      return;
    }
    const userId = authHeader.split(' ')[1];
    const user = db.getUsers().find(u => u.id === userId);
    if (!user) {
      res.status(401).json({ error: 'Unauthorized: Invalid user session' });
      return;
    }
    (req as any).user = user;
    next();
  };

  // Helper middleware for admin-only routes
  const requireAdmin = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const user = (req as any).user;
    if (!user || user.role !== 'admin') {
      res.status(403).json({ error: 'Forbidden: Admin role required' });
      return;
    }
    next();
  };

  // --------------------------------------------------------
  // AUTH API ENDPOINTS
  // --------------------------------------------------------

  // Register
  app.post('/api/auth/register', (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      res.status(400).json({ error: 'All fields are required' });
      return;
    }

    const emailLower = email.toLowerCase().trim();
    const existingUser = db.getUsers().find(u => u.email.toLowerCase() === emailLower);
    if (existingUser) {
      res.status(400).json({ error: 'Email is already registered' });
      return;
    }

    const salt = generateSalt();
    const userId = `user-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    const newUser = {
      id: userId,
      name,
      email: emailLower,
      role: 'user' as const,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`,
      badges: ['explorer'],
      achievements: ['First Login'],
      createdAt: new Date().toISOString(),
      salt,
      passwordHash: hashPassword(password, salt),
    };

    db.getUsers().push(newUser);
    db.addActivity(userId, name, 'Registered a new user account.');
    db.addNotification(userId, 'Welcome to GoalFlow! 🎉', 'Start by viewing assigned goals or create your personal ones.', 'system');
    db.save();

    // Do not send hash or salt back to the client
    const { passwordHash, salt: _, ...clientUser } = newUser;
    res.status(201).json({ user: clientUser });
  });

  // Login
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    const emailLower = email.toLowerCase().trim();
    const user = db.getUsers().find(u => u.email.toLowerCase() === emailLower);
    if (!user) {
      res.status(400).json({ error: 'Invalid email or password' });
      return;
    }

    const calculatedHash = hashPassword(password, user.salt);
    if (calculatedHash !== user.passwordHash) {
      res.status(400).json({ error: 'Invalid email or password' });
      return;
    }

    db.addActivity(user.id, user.name, 'Logged in securely.');
    db.save();

    const { passwordHash, salt, ...clientUser } = user;
    res.json({ user: clientUser });
  });

  // Forgot Password
  app.post('/api/auth/forgot-password', (req, res) => {
    const { email } = req.body;
    if (!email) {
      res.status(400).json({ error: 'Email is required' });
      return;
    }

    const emailLower = email.toLowerCase().trim();
    const user = db.getUsers().find(u => u.email.toLowerCase() === emailLower);
    if (!user) {
      res.status(400).json({ error: 'Email address not found' });
      return;
    }

    // Generate a temporary 6-digit pin password
    const tempPassword = Math.floor(100000 + Math.random() * 900000).toString();
    const salt = generateSalt();
    user.salt = salt;
    user.passwordHash = hashPassword(tempPassword, salt);
    
    db.addActivity(user.id, user.name, 'Requested a password reset. Temporary password assigned.');
    db.addNotification(user.id, 'Temporary Password Issued', 'Your password has been reset. Please update it in your profile.', 'system');
    db.save();

    res.json({
      message: 'Password reset successful. For development purposes, we have generated a temporary password for you.',
      tempPassword,
    });
  });

  // Get current user profile
  app.get('/api/auth/session', authenticateUser, (req, res) => {
    const user = (req as any).user;
    const { passwordHash, salt, ...clientUser } = user;
    res.json({ user: clientUser });
  });

  // Update profile
  app.post('/api/auth/profile', authenticateUser, (req, res) => {
    const currentUser = (req as any).user;
    const { name, email, avatar } = req.body;

    if (name) currentUser.name = name;
    if (email) {
      const emailLower = email.toLowerCase().trim();
      const duplicate = db.getUsers().find(u => u.email.toLowerCase() === emailLower && u.id !== currentUser.id);
      if (duplicate) {
        res.status(400).json({ error: 'Email is already taken' });
        return;
      }
      currentUser.email = emailLower;
    }
    if (avatar) currentUser.avatar = avatar;

    db.addActivity(currentUser.id, currentUser.name, 'Updated profile details.');
    db.save();

    const { passwordHash, salt, ...clientUser } = currentUser;
    res.json({ user: clientUser });
  });

  // Change password
  app.post('/api/auth/change-password', authenticateUser, (req, res) => {
    const currentUser = (req as any).user;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      res.status(400).json({ error: 'Current and new passwords are required' });
      return;
    }

    const currentHash = hashPassword(currentPassword, currentUser.salt);
    if (currentHash !== currentUser.passwordHash) {
      res.status(400).json({ error: 'Incorrect current password' });
      return;
    }

    const salt = generateSalt();
    currentUser.salt = salt;
    currentUser.passwordHash = hashPassword(newPassword, salt);
    
    db.addActivity(currentUser.id, currentUser.name, 'Changed account password.');
    db.save();

    res.json({ message: 'Password changed successfully' });
  });

  // --------------------------------------------------------
  // USERS MANAGEMENT (Admin Only)
  // --------------------------------------------------------
  app.get('/api/users', authenticateUser, requireAdmin, (req, res) => {
    const clientUsers = db.getUsers().map(({ passwordHash, salt, ...user }) => user);
    res.json(clientUsers);
  });

  app.delete('/api/users/:id', authenticateUser, requireAdmin, (req, res) => {
    const userId = req.params.id;
    const userIndex = db.getUsers().findIndex(u => u.id === userId);
    
    if (userIndex === -1) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const admin = (req as any).user;
    const deletedUser = db.getUsers()[userIndex];
    db.getUsers().splice(userIndex, 1);

    // Clean up related goals, messages, notifications, etc.
    db.addActivity(admin.id, admin.name, `Deleted user account "${deletedUser.name}".`);
    db.save();
    res.json({ message: 'User deleted successfully' });
  });

  // --------------------------------------------------------
  // GOALS, OBJECTIVES, TASKS APIS
  // --------------------------------------------------------

  // Get goals
  app.get('/api/goals', authenticateUser, (req, res) => {
    const user = (req as any).user;
    let goals = db.getGoals();

    if (user.role !== 'admin') {
      goals = goals.filter(g => g.assignedTo === user.id);
    }
    res.json(goals);
  });

  // Create Goal (Admin only)
  app.post('/api/goals', authenticateUser, requireAdmin, (req, res) => {
    const admin = (req as any).user;
    const { title, description, priority, assignedTo, dueDate, objectives } = req.body;

    if (!title || !description || !assignedTo || !dueDate) {
      res.status(400).json({ error: 'Goal title, description, assignedTo, and dueDate are required' });
      return;
    }

    const goalId = `goal-${Date.now()}`;
    const newGoal: Goal = {
      id: goalId,
      title,
      description,
      priority: priority || 'Medium',
      createdBy: admin.id,
      assignedTo,
      progress: 0,
      isCompleted: false,
      dueDate,
      createdAt: new Date().toISOString(),
    };

    db.getGoals().push(newGoal);

    // Create Objectives & Tasks if provided
    if (Array.isArray(objectives)) {
      objectives.forEach((objData: any, objIndex: number) => {
        const objId = `obj-${goalId}-${objIndex}`;
        const newObj: Objective = {
          id: objId,
          goalId,
          title: objData.title,
          progress: 0,
          isCompleted: false,
          createdAt: new Date().toISOString(),
        };
        db.getObjectives().push(newObj);

        if (Array.isArray(objData.tasks)) {
          objData.tasks.forEach((taskData: any, taskIndex: number) => {
            const taskId = `task-${objId}-${taskIndex}`;
            const newTask: Task = {
              id: taskId,
              objectiveId: objId,
              goalId,
              title: taskData.title,
              isCompleted: false,
              assignedTo,
              priority: taskData.priority || 'Medium',
              dueDate: taskData.dueDate || dueDate,
              createdAt: new Date().toISOString(),
            };
            db.getTasks().push(newTask);
          });
        }
      });
    }

    // Trigger Notifications & Activities
    db.addNotification(
      assignedTo,
      'New Goal Assigned 🎯',
      `Admin assigned you a new goal: "${title}"`,
      'task_assigned'
    );
    db.addActivity(admin.id, admin.name, `Assigned goal "${title}" to user.`);
    db.save();

    res.status(201).json(newGoal);
  });

  // Edit Goal (Admin only)
  app.put('/api/goals/:id', authenticateUser, requireAdmin, (req, res) => {
    const admin = (req as any).user;
    const goalId = req.params.id;
    const goal = db.getGoals().find(g => g.id === goalId);

    if (!goal) {
      res.status(404).json({ error: 'Goal not found' });
      return;
    }

    const { title, description, priority, assignedTo, dueDate } = req.body;
    const oldAssignee = goal.assignedTo;

    if (title) goal.title = title;
    if (description) goal.description = description;
    if (priority) goal.priority = priority;
    if (assignedTo) goal.assignedTo = assignedTo;
    if (dueDate) goal.dueDate = dueDate;

    // Send notification if reassigned
    if (assignedTo && assignedTo !== oldAssignee) {
      db.addNotification(
        assignedTo,
        'Goal Assigned to You 🎯',
        `Admin reassigned goal: "${goal.title}" to you`,
        'task_assigned'
      );
    }

    db.addActivity(admin.id, admin.name, `Updated goal "${goal.title}" details.`);
    db.save();
    res.json(goal);
  });

  // Delete Goal (Admin only)
  app.delete('/api/goals/:id', authenticateUser, requireAdmin, (req, res) => {
    const admin = (req as any).user;
    const goalId = req.params.id;
    const goalIndex = db.getGoals().findIndex(g => g.id === goalId);

    if (goalIndex === -1) {
      res.status(404).json({ error: 'Goal not found' });
      return;
    }

    const deletedGoal = db.getGoals()[goalIndex];
    db.getGoals().splice(goalIndex, 1);

    // Clean up related objectives and tasks
    db.data.objectives = db.getObjectives().filter(o => o.goalId !== goalId);
    db.data.tasks = db.getTasks().filter(t => t.goalId !== goalId);

    db.addActivity(admin.id, admin.name, `Deleted goal "${deletedGoal.title}" and its milestones.`);
    db.save();
    res.json({ message: 'Goal and related items deleted successfully' });
  });

  // Get objectives for a goal
  app.get('/api/objectives', authenticateUser, (req, res) => {
    const { goalId } = req.query;
    let objectives = db.getObjectives();
    if (goalId) {
      objectives = objectives.filter(o => o.goalId === goalId);
    }
    res.json(objectives);
  });

  // Create objective for a goal (Admin only)
  app.post('/api/objectives', authenticateUser, requireAdmin, (req, res) => {
    const admin = (req as any).user;
    const { goalId, title } = req.body;

    if (!goalId || !title) {
      res.status(400).json({ error: 'GoalId and title are required' });
      return;
    }

    const goal = db.getGoals().find(g => g.id === goalId);
    if (!goal) {
      res.status(404).json({ error: 'Goal not found' });
      return;
    }

    const newObj: Objective = {
      id: `obj-${Date.now()}`,
      goalId,
      title,
      progress: 0,
      isCompleted: false,
      createdAt: new Date().toISOString(),
    };

    db.getObjectives().push(newObj);
    db.updateCompletionHierarchy(goalId);
    db.addActivity(admin.id, admin.name, `Added objective "${title}" to goal "${goal.title}".`);
    db.save();

    res.status(201).json(newObj);
  });

  // Delete Objective (Admin only)
  app.delete('/api/objectives/:id', authenticateUser, requireAdmin, (req, res) => {
    const admin = (req as any).user;
    const objId = req.params.id;
    const objIndex = db.getObjectives().findIndex(o => o.id === objId);

    if (objIndex === -1) {
      res.status(404).json({ error: 'Objective not found' });
      return;
    }

    const deletedObj = db.getObjectives()[objIndex];
    const goalId = deletedObj.goalId;

    db.getObjectives().splice(objIndex, 1);
    // Remove tasks associated with objective
    db.data.tasks = db.getTasks().filter(t => t.objectiveId !== objId);

    db.updateCompletionHierarchy(goalId);
    db.addActivity(admin.id, admin.name, `Deleted objective "${deletedObj.title}".`);
    db.save();

    res.json({ message: 'Objective deleted successfully' });
  });

  // Get tasks
  app.get('/api/tasks', authenticateUser, (req, res) => {
    const { goalId, objectiveId } = req.query;
    let tasks = db.getTasks();

    if (goalId) {
      tasks = tasks.filter(t => t.goalId === goalId);
    }
    if (objectiveId) {
      tasks = tasks.filter(t => t.objectiveId === objectiveId);
    }
    res.json(tasks);
  });

  // Create Task (Admin only)
  app.post('/api/tasks', authenticateUser, requireAdmin, (req, res) => {
    const admin = (req as any).user;
    const { objectiveId, goalId, title, priority, dueDate, assignedTo } = req.body;

    if (!objectiveId || !goalId || !title || !assignedTo) {
      res.status(400).json({ error: 'ObjectiveId, GoalId, Title, and AssignedTo are required' });
      return;
    }

    const goal = db.getGoals().find(g => g.id === goalId);
    if (!goal) {
      res.status(404).json({ error: 'Goal not found' });
      return;
    }

    const newTask: Task = {
      id: `task-${Date.now()}`,
      objectiveId,
      goalId,
      title,
      isCompleted: false,
      assignedTo,
      priority: priority || 'Medium',
      dueDate: dueDate || goal.dueDate,
      createdAt: new Date().toISOString(),
    };

    db.getTasks().push(newTask);
    db.updateCompletionHierarchy(goalId);
    db.addNotification(
      assignedTo,
      'New Task Assigned 📋',
      `You have been assigned: "${title}" under "${goal.title}"`,
      'task_assigned'
    );
    db.addActivity(admin.id, admin.name, `Added task "${title}" to goal "${goal.title}".`);
    db.save();

    res.status(201).json(newTask);
  });

  // Update Task Completion checkbox (User & Admin)
  app.put('/api/tasks/:id', authenticateUser, (req, res) => {
    const user = (req as any).user;
    const taskId = req.params.id;
    const task = db.getTasks().find(t => t.id === taskId);

    if (!task) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }

    // Allow user if they are assigned to the task, or are admin
    if (user.role !== 'admin' && task.assignedTo !== user.id) {
      res.status(403).json({ error: 'Forbidden: You cannot modify this task' });
      return;
    }

    const { isCompleted } = req.body;
    if (typeof isCompleted === 'boolean') {
      task.isCompleted = isCompleted;
      db.updateCompletionHierarchy(task.goalId);
      db.addActivity(
        user.id,
        user.name,
        `Marked task "${task.title}" as ${isCompleted ? 'Completed' : 'Pending'}.`
      );
      db.save();
    }

    res.json(task);
  });

  // Edit Task Details (Admin only)
  app.put('/api/tasks/:id/edit', authenticateUser, requireAdmin, (req, res) => {
    const admin = (req as any).user;
    const taskId = req.params.id;
    const task = db.getTasks().find(t => t.id === taskId);

    if (!task) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }

    const { title, priority, dueDate, assignedTo, attachmentUrl, attachmentName } = req.body;

    if (title) task.title = title;
    if (priority) task.priority = priority;
    if (dueDate) task.dueDate = dueDate;
    if (assignedTo) task.assignedTo = assignedTo;
    if (attachmentUrl !== undefined) task.attachmentUrl = attachmentUrl;
    if (attachmentName !== undefined) task.attachmentName = attachmentName;

    db.addActivity(admin.id, admin.name, `Edited details of task "${task.title}".`);
    db.save();
    res.json(task);
  });

  // Upload File Attachment (for Task)
  app.post('/api/upload', authenticateUser, (req, res) => {
    const { base64Data, fileName } = req.body;
    if (!base64Data || !fileName) {
      res.status(400).json({ error: 'base64Data and fileName are required' });
      return;
    }

    try {
      // Decode base64 and save to uploads folder
      const matches = base64Data.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      let buffer: Buffer;
      let finalFileName = `${Date.now()}-${fileName.replace(/[^a-zA-Z0-9.\-_]/g, '_')}`;

      if (matches && matches.length === 3) {
        buffer = Buffer.from(matches[2], 'base64');
      } else {
        buffer = Buffer.from(base64Data, 'base64');
      }

      const filePath = path.join(uploadsDir, finalFileName);
      fs.writeFileSync(filePath, buffer);

      const fileUrl = `/uploads/${finalFileName}`;
      res.json({ url: fileUrl, name: fileName });
    } catch (err: any) {
      res.status(500).json({ error: `File upload failed: ${err.message}` });
    }
  });

  // Delete Task (Admin only)
  app.delete('/api/tasks/:id', authenticateUser, requireAdmin, (req, res) => {
    const admin = (req as any).user;
    const taskId = req.params.id;
    const taskIndex = db.getTasks().findIndex(t => t.id === taskId);

    if (taskIndex === -1) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }

    const deletedTask = db.getTasks()[taskIndex];
    const goalId = deletedTask.goalId;

    db.getTasks().splice(taskIndex, 1);
    db.updateCompletionHierarchy(goalId);

    db.addActivity(admin.id, admin.name, `Deleted task "${deletedTask.title}".`);
    db.save();

    res.json({ message: 'Task deleted successfully' });
  });

  // --------------------------------------------------------
  // NOTIFICATIONS APIS
  // --------------------------------------------------------
  app.get('/api/notifications', authenticateUser, (req, res) => {
    const user = (req as any).user;
    const userNotifications = db.getNotifications().filter(n => n.userId === user.id);
    res.json(userNotifications);
  });

  app.put('/api/notifications/:id/read', authenticateUser, (req, res) => {
    const user = (req as any).user;
    const notifId = req.params.id;
    const notification = db.getNotifications().find(n => n.id === notifId && n.userId === user.id);

    if (notification) {
      notification.isRead = true;
      db.save();
    }
    res.json({ success: true });
  });

  // Send System announcement (Admin only)
  app.post('/api/notifications/announcement', authenticateUser, requireAdmin, (req, res) => {
    const admin = (req as any).user;
    const { title, message } = req.body;

    if (!title || !message) {
      res.status(400).json({ error: 'Announcement title and message are required' });
      return;
    }

    db.getUsers().forEach(user => {
      // Do not send announcement to admin themselves unless desired
      db.addNotification(user.id, title, message, 'system');
    });

    db.addActivity(admin.id, admin.name, `Sent system announcement: "${title}".`);
    db.save();
    res.json({ message: 'Announcement sent to all users successfully.' });
  });

  // --------------------------------------------------------
  // CHAT SYSTEM HISTORIES
  // --------------------------------------------------------
  app.get('/api/chat/history/:partnerId', authenticateUser, (req, res) => {
    const user = (req as any).user;
    const partnerId = req.params.partnerId;

    const history = db.getMessages().filter(
      m => (m.senderId === user.id && m.receiverId === partnerId) ||
           (m.senderId === partnerId && m.receiverId === user.id)
    ).sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    res.json(history);
  });

  app.get('/api/chat/conversations', authenticateUser, (req, res) => {
    const user = (req as any).user;
    const allMessages = db.getMessages();
    const allUsers = db.getUsers();

    // Map to track conversations: partnerId -> { lastMessage, unreadCount, partnerName, partnerAvatar }
    const convMap = new Map<string, { lastMessage: Message; unreadCount: number; partner: any }>();

    allMessages.forEach(m => {
      let partnerId: string | null = null;
      if (m.senderId === user.id) {
        partnerId = m.receiverId;
      } else if (m.receiverId === user.id) {
        partnerId = m.senderId;
      }

      if (partnerId) {
        const existing = convMap.get(partnerId);
        const isNewer = !existing || new Date(m.timestamp) > new Date(existing.lastMessage.timestamp);
        
        let unreadCount = existing ? existing.unreadCount : 0;
        if (m.receiverId === user.id && !m.isRead) {
          unreadCount++;
        }

        const partnerUser = allUsers.find(u => u.id === partnerId);
        if (partnerUser) {
          convMap.set(partnerId, {
            lastMessage: isNewer ? m : (existing?.lastMessage || m),
            unreadCount: m.receiverId === user.id && !m.isRead && isNewer ? unreadCount : unreadCount,
            partner: {
              id: partnerUser.id,
              name: partnerUser.name,
              avatar: partnerUser.avatar,
              role: partnerUser.role,
            }
          });
        }
      }
    });

    // Make sure all users show up in the conversations directory so they can click and chat
    allUsers.forEach(u => {
      if (u.id !== user.id && !convMap.has(u.id)) {
        convMap.set(u.id, {
          lastMessage: {
            id: '',
            senderId: '',
            receiverId: '',
            message: 'No messages yet. Click to start chatting.',
            timestamp: u.createdAt,
            isRead: true
          },
          unreadCount: 0,
          partner: {
            id: u.id,
            name: u.name,
            avatar: u.avatar,
            role: u.role
          }
        });
      }
    });

    const conversationList = Array.from(convMap.values()).sort((a, b) => {
      if (!a.lastMessage.id) return 1;
      if (!b.lastMessage.id) return -1;
      return new Date(b.lastMessage.timestamp).getTime() - new Date(a.lastMessage.timestamp).getTime();
    });

    res.json(conversationList);
  });

  // Mark messages from a partner as read
  app.put('/api/chat/read/:partnerId', authenticateUser, (req, res) => {
    const user = (req as any).user;
    const partnerId = req.params.partnerId;

    db.getMessages().forEach(m => {
      if (m.senderId === partnerId && m.receiverId === user.id) {
        m.isRead = true;
      }
    });
    db.save();
    res.json({ success: true });
  });

  // --------------------------------------------------------
  // REPORTS AND ANALYTICS
  // --------------------------------------------------------
  app.get('/api/reports/summary', authenticateUser, (req, res) => {
    const user = (req as any).user;
    const goals = db.getGoals().filter(g => user.role === 'admin' || g.assignedTo === user.id);
    const objectives = db.getObjectives().filter(o => user.role === 'admin' || goals.some(g => g.id === o.goalId));
    const tasks = db.getTasks().filter(t => user.role === 'admin' || t.assignedTo === user.id);

    const totalGoals = goals.length;
    const completedGoals = goals.filter(g => g.isCompleted).length;
    const pendingGoals = totalGoals - completedGoals;

    const totalObjectives = objectives.length;
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.isCompleted).length;
    const pendingTasks = totalTasks - completedTasks;

    const overallProgress = totalGoals > 0 
      ? Math.round(goals.reduce((sum, g) => sum + g.progress, 0) / totalGoals) 
      : 0;

    res.json({
      totalGoals,
      completedGoals,
      pendingGoals,
      totalObjectives,
      totalTasks,
      completedTasks,
      pendingTasks,
      overallProgress,
    });
  });

  app.get('/api/reports/analytics', authenticateUser, (req, res) => {
    const user = (req as any).user;
    const allGoals = db.getGoals();
    const allTasks = db.getTasks();
    const allUsers = db.getUsers();

    // 1. Weekly activity report
    const now = new Date();
    const last7Days = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date();
      d.setDate(now.getDate() - i);
      return d.toISOString().split('T')[0];
    }).reverse();

    const weeklyActivity = last7Days.map(date => {
      const createdCount = allGoals.filter(g => g.createdAt.startsWith(date) && (user.role === 'admin' || g.assignedTo === user.id)).length;
      const completedCount = allTasks.filter(t => t.isCompleted && t.createdAt.startsWith(date) && (user.role === 'admin' || t.assignedTo === user.id)).length;
      
      const dayName = new Date(date).toLocaleDateString('en-US', { weekday: 'short' });
      return {
        date,
        day: dayName,
        createdGoals: createdCount,
        completedTasks: completedCount,
      };
    });

    // 2. User performance comparison (Admin view)
    let userPerformance: any[] = [];
    if (user.role === 'admin') {
      const normalUsers = allUsers.filter(u => u.role !== 'admin');
      userPerformance = normalUsers.map(u => {
        const uGoals = allGoals.filter(g => g.assignedTo === u.id);
        const uTasks = allTasks.filter(t => t.assignedTo === u.id);
        const completedG = uGoals.filter(g => g.isCompleted).length;
        const completedT = uTasks.filter(t => t.isCompleted).length;

        return {
          id: u.id,
          name: u.name,
          totalGoals: uGoals.length,
          completedGoals: completedG,
          totalTasks: uTasks.length,
          completedTasks: completedT,
          progress: uGoals.length > 0 ? Math.round(uGoals.reduce((sum, g) => sum + g.progress, 0) / uGoals.length) : 0,
        };
      });
    }

    // 3. Goal Completion History (History of completed goals)
    const completedGoalsHistory = allGoals
      .filter(g => g.isCompleted && (user.role === 'admin' || g.assignedTo === user.id))
      .map(g => ({
        id: g.id,
        title: g.title,
        completedAt: g.dueDate, // using due date as completion target placeholder
        assignedTo: allUsers.find(u => u.id === g.assignedTo)?.name || 'Unknown',
        priority: g.priority,
      }))
      .slice(0, 10);

    // 4. Monthly Distribution (Priority levels)
    const priorityStats = {
      Low: allGoals.filter(g => g.priority === 'Low' && (user.role === 'admin' || g.assignedTo === user.id)).length,
      Medium: allGoals.filter(g => g.priority === 'Medium' && (user.role === 'admin' || g.assignedTo === user.id)).length,
      High: allGoals.filter(g => g.priority === 'High' && (user.role === 'admin' || g.assignedTo === user.id)).length,
    };

    res.json({
      weeklyActivity,
      userPerformance,
      completedGoalsHistory,
      priorityDistribution: [
        { name: 'Low Priority', value: priorityStats.Low, color: '#3B82F6' },
        { name: 'Medium Priority', value: priorityStats.Medium, color: '#F59E0B' },
        { name: 'High Priority', value: priorityStats.High, color: '#EF4444' },
      ],
    });
  });

  // Get Activity Logs (Admin only)
  app.get('/api/activity-logs', authenticateUser, requireAdmin, (req, res) => {
    res.json(db.getActivityLogs());
  });

  // --------------------------------------------------------
  // INTEGRATE VITE DEVELOPMENT MIDDLEWARE OR SERVE PRODUCTION
  // --------------------------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Create HTTP Server
  const server = http.createServer(app);

  // --------------------------------------------------------
  // REAL-TIME WEBSOCKET CHAT ENGINE (WS)
  // --------------------------------------------------------
  const wss = new WebSocketServer({ noServer: true });

  // Map to store connected clients: userId -> WebSocket
  const clients = new Map<string, WebSocket>();

  // Safe helper to send data through websocket without crashing on connection drop
  const safeSend = (socket: WebSocket, data: any) => {
    try {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(data));
      }
    } catch (err) {
      console.error('WebSocket safeSend failed:', err);
    }
  };

  wss.on('connection', (ws: WebSocket) => {
    let currentUserId: string | null = null;

    ws.on('message', (messageString: string) => {
      try {
        const payload = JSON.parse(messageString);

        if (payload.type === 'register') {
          // Register user's active socket
          currentUserId = payload.userId;
          if (currentUserId) {
            clients.set(currentUserId, ws);

            // Broadcast to other users that this user is now ONLINE
            clients.forEach((clientSocket, uId) => {
              if (uId !== currentUserId) {
                safeSend(clientSocket, {
                  type: 'user_status',
                  userId: currentUserId,
                  status: 'online',
                });
              }
            });

            // Send full list of currently online users back to the registrant
            const onlineUsers = Array.from(clients.keys());
            safeSend(ws, {
              type: 'online_list',
              onlineUsers,
            });
          }
        }

        else if (payload.type === 'message') {
          const { senderId, receiverId, message } = payload;
          if (!senderId || !receiverId || !message) return;

          // Save message to database file
          const msgId = `msg-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
          const newMessage: Message = {
            id: msgId,
            senderId,
            receiverId,
            message,
            timestamp: new Date().toISOString(),
            isRead: false,
          };

          db.getMessages().push(newMessage);
          db.save();

          // Send to receiver if online
          const receiverSocket = clients.get(receiverId);
          if (receiverSocket) {
            safeSend(receiverSocket, {
              type: 'message',
              message: newMessage,
            });
          }

          // Send confirmation back to sender
          safeSend(ws, {
            type: 'message_sent',
            message: newMessage,
          });

          // Trigger dynamic realtime notifications for new message
          const senderUser = db.getUsers().find(u => u.id === senderId);
          if (senderUser) {
            db.addNotification(
              receiverId,
              'New Chat Message 💬',
              `You have a new message from ${senderUser.name}: "${message.substring(0, 40)}${message.length > 40 ? '...' : ''}"`,
              'new_message'
            );
            
            // Send live notification update to receiver
            if (receiverSocket) {
              safeSend(receiverSocket, {
                type: 'notification',
                notification: db.getNotifications()[0],
              });
            }
          }
        }

        else if (payload.type === 'typing') {
          const { senderId, receiverId, isTyping } = payload;
          const receiverSocket = clients.get(receiverId);
          if (receiverSocket) {
            safeSend(receiverSocket, {
              type: 'typing',
              senderId,
              isTyping,
            });
          }
        }
      } catch (err) {
        console.error('Failed to process WebSocket message:', err);
      }
    });

    ws.on('close', () => {
      if (currentUserId) {
        clients.delete(currentUserId);

        // Broadcast OFFLINE status to others
        clients.forEach((clientSocket, uId) => {
          safeSend(clientSocket, {
            type: 'user_status',
            userId: currentUserId,
            status: 'offline',
          });
        });
      }
    });
  });

  // Handle upgrade header for ws paths
  server.on('upgrade', (request, socket, head) => {
    try {
      const url = request.url || '';
      const pathname = url.split('?')[0];
      
      if (pathname === '/ws') {
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit('connection', ws, request);
        });
      } else {
        socket.destroy();
      }
    } catch (err) {
      console.error('Error handling WebSocket upgrade:', err);
      try {
        socket.destroy();
      } catch (_) {}
    }
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
