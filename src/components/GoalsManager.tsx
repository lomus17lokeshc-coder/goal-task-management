import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Edit, 
  Target, 
  PlusCircle, 
  Calendar, 
  FolderPlus, 
  User, 
  X, 
  Paperclip,
  CheckCircle,
  FileUp,
  AlertCircle,
  Save,
  Check,
  ChevronRight,
  ChevronDown
} from 'lucide-react';
import { Goal, Objective, Task, User as SystemUser, PriorityLevel } from '../types';

interface GoalsManagerProps {
  user: any;
  goals: Goal[];
  onGoalCreated: () => void;
}

export default function GoalsManager({ user, goals, onGoalCreated }: GoalsManagerProps) {
  const [usersList, setUsersList] = useState<SystemUser[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAddObjModal, setShowAddObjModal] = useState<string | null>(null); // contains Goal ID
  const [showAddTaskModal, setShowAddTaskModal] = useState<string | null>(null); // contains Objective ID

  // Create Goal fields
  const [goalTitle, setGoalTitle] = useState('');
  const [goalDesc, setGoalDesc] = useState('');
  const [goalPriority, setGoalPriority] = useState<PriorityLevel>('Medium');
  const [goalAssignee, setGoalAssignee] = useState('');
  const [goalDueDate, setGoalDueDate] = useState('');
  const [goalObjectives, setGoalObjectives] = useState<{ title: string; tasks: { title: string; priority: PriorityLevel; dueDate: string }[] }[]>([]);

  // Add Objective fields
  const [newObjTitle, setNewObjTitle] = useState('');

  // Add Task fields
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<PriorityLevel>('Medium');
  const [newTaskDueDate, setNewTaskDueDate] = useState('');
  const [selectedGoalId, setSelectedGoalId] = useState('');

  // Attachment upload helper state
  const [uploadingFile, setUploadingFile] = useState(false);
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [dragActive, setDragActive] = useState(false);

  // Goal list expanded states
  const [expandedGoals, setExpandedGoals] = useState<Record<string, boolean>>({});
  const [goalObjectivesMap, setGoalObjectivesMap] = useState<Record<string, Objective[]>>({});
  const [goalTasksMap, setGoalTasksMap] = useState<Record<string, Task[]>>({});

  // Fetch users list for assignee selection
  useEffect(() => {
    async function loadUsers() {
      try {
        const res = await fetch('/api/users', {
          headers: { 'Authorization': `Bearer ${user.id}` }
        });
        const data = await res.json();
        setUsersList(data.filter((u: any) => u.role !== 'admin'));
      } catch (err) {
        console.error('Failed to load users for assignment selection:', err);
      }
    }
    if (user.role === 'admin') {
      loadUsers();
    }
  }, [user.role, user.id]);

  // Load details for a goal
  const loadGoalDetails = async (goalId: string) => {
    try {
      const objRes = await fetch(`/api/objectives?goalId=${goalId}`, {
        headers: { 'Authorization': `Bearer ${user.id}` }
      });
      const objs: Objective[] = await objRes.json();
      setGoalObjectivesMap(prev => ({ ...prev, [goalId]: objs }));

      const taskRes = await fetch(`/api/tasks?goalId=${goalId}`, {
        headers: { 'Authorization': `Bearer ${user.id}` }
      });
      const ts: Task[] = await taskRes.json();
      setGoalTasksMap(prev => ({ ...prev, [goalId]: ts }));
    } catch (err) {
      console.error('Failed to load goal details:', err);
    }
  };

  const handleToggleGoal = async (goalId: string) => {
    const isExpanded = !expandedGoals[goalId];
    setExpandedGoals(prev => ({ ...prev, [goalId]: isExpanded }));
    if (isExpanded) {
      await loadGoalDetails(goalId);
    }
  };

  // Drag and drop attachment uploading
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await uploadFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      await uploadFile(e.target.files[0]);
    }
  };

  const uploadFile = async (file: File) => {
    setUploadingFile(true);
    try {
      // Read file as Base64
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onloadend = async () => {
        const base64Data = reader.result as string;
        
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${user.id}`
          },
          body: JSON.stringify({ base64Data, fileName: file.name }),
        });

        const data = await res.json();
        if (res.ok) {
          setAttachmentUrl(data.url);
          setAttachmentName(data.name);
        } else {
          alert(`Upload failed: ${data.error}`);
        }
      };
    } catch (err) {
      console.error('File upload error:', err);
    } finally {
      setUploadingFile(false);
    }
  };

  // Form Submissions
  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle || !goalDesc || !goalAssignee || !goalDueDate) {
      alert('Please fill out all required goal fields.');
      return;
    }

    try {
      const res = await fetch('/api/goals', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.id}`
        },
        body: JSON.stringify({
          title: goalTitle,
          description: goalDesc,
          priority: goalPriority,
          assignedTo: goalAssignee,
          dueDate: goalDueDate,
          objectives: goalObjectives,
        }),
      });

      if (res.ok) {
        setShowCreateModal(false);
        // Reset state
        setGoalTitle('');
        setGoalDesc('');
        setGoalPriority('Medium');
        setGoalAssignee('');
        setGoalDueDate('');
        setGoalObjectives([]);
        onGoalCreated();
      } else {
        const data = await res.json();
        alert(`Failed to create goal: ${data.error}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddObjective = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showAddObjModal || !newObjTitle) return;

    try {
      const res = await fetch('/api/objectives', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.id}`
        },
        body: JSON.stringify({ goalId: showAddObjModal, title: newObjTitle }),
      });

      if (res.ok) {
        setNewObjTitle('');
        const gId = showAddObjModal;
        setShowAddObjModal(null);
        await loadGoalDetails(gId);
        onGoalCreated();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showAddTaskModal || !newTaskTitle || !selectedGoalId) return;

    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.id}`
        },
        body: JSON.stringify({
          objectiveId: showAddTaskModal,
          goalId: selectedGoalId,
          title: newTaskTitle,
          priority: newTaskPriority,
          dueDate: newTaskDueDate || undefined,
          assignedTo: goals.find(g => g.id === selectedGoalId)?.assignedTo, // assign to the goal's owner
        }),
      });

      if (res.ok) {
        const taskData = await res.json();
        
        // If we uploaded an attachment, associate it with the newly created task details
        if (attachmentUrl) {
          await fetch(`/api/tasks/${taskData.id}/edit`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${user.id}`
            },
            body: JSON.stringify({
              attachmentUrl,
              attachmentName,
            }),
          });
        }

        // Reset fields
        setNewTaskTitle('');
        setNewTaskPriority('Medium');
        setNewTaskDueDate('');
        setAttachmentUrl('');
        setAttachmentName('');
        
        const gId = selectedGoalId;
        setShowAddTaskModal(null);
        await loadGoalDetails(gId);
        onGoalCreated();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete Handlers
  const handleDeleteGoal = async (goalId: string) => {
    if (!window.confirm('Delete this Goal and all its milestones?')) return;
    try {
      const res = await fetch(`/api/goals/${goalId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${user.id}` }
      });
      if (res.ok) {
        onGoalCreated();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteObjective = async (objId: string, goalId: string) => {
    if (!window.confirm('Delete this milestone objective?')) return;
    try {
      const res = await fetch(`/api/objectives/${objId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${user.id}` }
      });
      if (res.ok) {
        await loadGoalDetails(goalId);
        onGoalCreated();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTask = async (taskId: string, goalId: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${user.id}` }
      });
      if (res.ok) {
        await loadGoalDetails(goalId);
        onGoalCreated();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const addEmptyObjectiveToForm = () => {
    setGoalObjectives(prev => [...prev, { title: '', tasks: [] }]);
  };

  const removeObjectiveFromForm = (idx: number) => {
    setGoalObjectives(prev => prev.filter((_, i) => i !== idx));
  };

  const updateObjectiveTitleInForm = (idx: number, title: string) => {
    setGoalObjectives(prev => prev.map((o, i) => i === idx ? { ...o, title } : o));
  };

  const addTaskToObjectiveInForm = (objIdx: number) => {
    setGoalObjectives(prev => prev.map((o, i) => {
      if (i === objIdx) {
        return {
          ...o,
          tasks: [...o.tasks, { title: '', priority: 'Medium', dueDate: goalDueDate }]
        };
      }
      return o;
    }));
  };

  const updateTaskInForm = (objIdx: number, taskIdx: number, field: string, value: any) => {
    setGoalObjectives(prev => prev.map((o, i) => {
      if (i === objIdx) {
        const updatedTasks = o.tasks.map((t, j) => {
          if (j === taskIdx) {
            return { ...t, [field]: value };
          }
          return t;
        });
        return { ...o, tasks: updatedTasks };
      }
      return o;
    }));
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'High': return 'text-rose-500 bg-rose-500/10 border-rose-500/20';
      case 'Medium': return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
      default: return 'text-blue-500 bg-blue-500/10 border-blue-500/20';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in" id="goals_manager">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-extrabold text-slate-800 dark:text-white text-base tracking-tight">System Goals Matrix</h3>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Define structured master goals, milestones, and task requirements</p>
        </div>
        {user.role === 'admin' && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-blue-600 hover:bg-blue-500 text-white font-semibold py-2.5 px-4 rounded-xl text-xs transition-all shadow-md shadow-blue-500/15 flex items-center gap-1.5 self-start sm:self-auto"
            id="create_goal_btn"
          >
            <Plus className="w-4.5 h-4.5" />
            Create Master Goal
          </button>
        )}
      </div>

      {/* Goals accordion tree structure */}
      <div className="space-y-4" id="goals_manager_tree">
        {goals.length === 0 ? (
          <div className="p-12 text-center glass-card rounded-2xl text-slate-400 dark:text-slate-500">
            <Target className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-700 mb-3" />
            <p className="font-medium text-sm">No goals in the system yet.</p>
            {user.role === 'admin' && <p className="text-xs mt-1 text-slate-400">Get started by creating your first master goal.</p>}
          </div>
        ) : (
          goals.map(goal => {
            const isExpanded = !!expandedGoals[goal.id];
            const objectives = goalObjectivesMap[goal.id] || [];
            const tasks = goalTasksMap[goal.id] || [];

            return (
              <div 
                key={goal.id}
                className="glass-card rounded-2xl overflow-hidden shadow-sm"
              >
                {/* Accordion header */}
                <div 
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/50 dark:hover:bg-slate-850/30 transition-all"
                  onClick={() => handleToggleGoal(goal.id)}
                >
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className="mt-1">
                      {isExpanded ? (
                        <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
                      )}
                    </div>
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 border rounded-md shrink-0 ${getPriorityColor(goal.priority)}`}>
                          {goal.priority}
                        </span>
                        {goal.isCompleted ? (
                          <span className="text-[9px] font-extrabold uppercase tracking-wider bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-md border border-emerald-500/10 shrink-0">
                            Completed 🎉
                          </span>
                        ) : (
                          <span className="text-[9px] font-extrabold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded-md shrink-0">
                            Active Progress
                          </span>
                        )}
                        {user.role === 'admin' && (
                          <span className="text-[10px] bg-blue-500/10 text-blue-500 border border-blue-500/10 px-2 py-0.2 rounded-md shrink-0">
                            Assigned to: {usersList.find(u => u.id === goal.assignedTo)?.name || goal.assignedTo}
                          </span>
                        )}
                      </div>
                      <h4 className="font-extrabold text-slate-800 dark:text-white text-base tracking-tight truncate pt-1">
                        {goal.title}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 leading-relaxed">
                        {goal.description}
                      </p>
                    </div>
                  </div>

                  {/* Actions & stats */}
                  <div className="flex items-center gap-4 shrink-0 justify-between md:justify-end border-t md:border-none pt-3 md:pt-0">
                    <div className="text-left md:text-right">
                      <span className="text-slate-400 dark:text-slate-500 text-xs flex items-center gap-1 font-medium md:justify-end">
                        <Calendar className="w-3.5 h-3.5" /> Due {goal.dueDate}
                      </span>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block mt-1">
                        {goal.progress}% Completed
                      </span>
                    </div>

                    {user.role === 'admin' && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowAddObjModal(goal.id);
                          }}
                          className="p-2 text-slate-500 hover:text-blue-500 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all"
                          title="Add milestone objective"
                        >
                          <FolderPlus className="w-4.5 h-4.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteGoal(goal.id);
                          }}
                          className="p-2 text-slate-400 hover:text-red-500 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all"
                          title="Delete Goal"
                        >
                          <Trash2 className="w-4.5 h-4.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Expanded details trees */}
                {isExpanded && (
                  <div className="border-t border-black/5 dark:border-white/5 p-5 bg-black/10 dark:bg-black/20 space-y-5 animate-fade-in">
                    {objectives.length === 0 ? (
                      <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-4">No milestone objectives created for this goal yet.</p>
                    ) : (
                      objectives.map(obj => {
                        const objTasks = tasks.filter(t => t.objectiveId === obj.id);

                        return (
                          <div key={obj.id} className="space-y-3 glass-card rounded-xl p-4">
                            {/* Objective banner */}
                            <div className="flex items-center justify-between border-b border-black/5 dark:border-white/5 pb-2 flex-wrap gap-2">
                              <div className="flex items-center gap-2">
                                <CheckCircle className={`w-4 h-4 ${obj.isCompleted ? 'text-emerald-500' : 'text-slate-300'}`} />
                                <h5 className="text-xs font-extrabold text-slate-700 dark:text-slate-200">{obj.title}</h5>
                                <span className="text-[10px] bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full text-slate-400">{obj.progress}%</span>
                              </div>
                              
                              {user.role === 'admin' && (
                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => {
                                      setSelectedGoalId(goal.id);
                                      setShowAddTaskModal(obj.id);
                                    }}
                                    className="p-1 text-blue-500 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg text-[10px] font-bold flex items-center gap-1"
                                  >
                                    <Plus className="w-3.5 h-3.5" /> Add Task
                                  </button>
                                  <button
                                    onClick={() => handleDeleteObjective(obj.id, goal.id)}
                                    className="p-1 text-slate-400 hover:text-red-500 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* Tasks checklist */}
                            <div className="space-y-2">
                              {objTasks.length === 0 ? (
                                <p className="text-[11px] text-slate-400 dark:text-slate-500 py-1 text-center">No tasks assigned.</p>
                              ) : (
                                objTasks.map(task => (
                                  <div 
                                    key={task.id} 
                                    className="flex items-center justify-between gap-4 p-2.5 bg-black/10 dark:bg-black/20 rounded-lg border border-black/5 dark:border-white/5"
                                  >
                                    <div className="flex items-start gap-2.5 min-w-0">
                                      <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${task.isCompleted ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'}`} />
                                      <div className="min-w-0">
                                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">{task.title}</p>
                                        <div className="flex items-center gap-2 mt-0.5 text-[10px] text-slate-400 flex-wrap">
                                          <span>Due {task.dueDate}</span>
                                          <span>•</span>
                                          <span className="capitalize">Priority: {task.priority}</span>
                                          {task.attachmentUrl && (
                                            <>
                                              <span>•</span>
                                              <a 
                                                href={task.attachmentUrl} 
                                                target="_blank" 
                                                rel="noreferrer" 
                                                className="text-blue-500 hover:underline inline-flex items-center gap-0.5"
                                              >
                                                <Paperclip className="w-2.5 h-2.5" /> Attachment
                                              </a>
                                            </>
                                          )}
                                        </div>
                                      </div>
                                    </div>

                                    {user.role === 'admin' && (
                                      <button
                                        onClick={() => handleDeleteTask(task.id, goal.id)}
                                        className="p-1 text-slate-400 hover:text-red-500 rounded-lg transition-colors shrink-0"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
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
          })
        )}
      </div>

      {/* CREATE MASTER GOAL MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl relative animate-fade-in">
            <button 
              onClick={() => setShowCreateModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-200 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-850"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-6 text-blue-500">
              <FolderPlus className="w-5.5 h-5.5" />
              <h3 className="font-extrabold text-slate-800 dark:text-white text-base">Create Master Assignment Goal</h3>
            </div>

            <form onSubmit={handleCreateGoal} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Goal Title *</label>
                  <input
                    type="text"
                    required
                    value={goalTitle}
                    onChange={(e) => setGoalTitle(e.target.value)}
                    placeholder="Become a Python Developer"
                    className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-white outline-none focus:border-blue-500/50"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Assign To User *</label>
                  <select
                    required
                    value={goalAssignee}
                    onChange={(e) => setGoalAssignee(e.target.value)}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-white outline-none focus:border-blue-500/50"
                  >
                    <option value="">Select Assignee...</option>
                    {usersList.map(u => (
                      <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Priority</label>
                  <select
                    value={goalPriority}
                    onChange={(e) => setGoalPriority(e.target.value as PriorityLevel)}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-white outline-none focus:border-blue-500/50"
                  >
                    <option value="Low">Low Priority</option>
                    <option value="Medium">Medium Priority</option>
                    <option value="High">High Priority</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Due Date *</label>
                  <input
                    type="date"
                    required
                    value={goalDueDate}
                    onChange={(e) => setGoalDueDate(e.target.value)}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-white outline-none focus:border-blue-500/50"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Goal Description *</label>
                <textarea
                  required
                  rows={2}
                  value={goalDesc}
                  onChange={(e) => setGoalDesc(e.target.value)}
                  placeholder="Describe what accomplishments and deliverables form part of this goal..."
                  className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-white outline-none focus:border-blue-500/50 resize-none"
                />
              </div>

              {/* Dynamic Objectives Sub-form */}
              <div className="border-t border-slate-100 dark:border-slate-850 pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Milestone Objectives & Tasks (Optional)</span>
                  <button
                    type="button"
                    onClick={addEmptyObjectiveToForm}
                    className="text-xs text-blue-500 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Objective Milestone
                  </button>
                </div>

                <div className="space-y-4 max-h-56 overflow-y-auto pr-1">
                  {goalObjectives.map((obj, objIdx) => (
                    <div key={objIdx} className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl space-y-3 relative">
                      <button
                        type="button"
                        onClick={() => removeObjectiveFromForm(objIdx)}
                        className="absolute top-2 right-2 text-slate-400 hover:text-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>

                      <div className="space-y-1.5 max-w-[90%]">
                        <label className="text-[10px] font-bold text-slate-400">Objective {objIdx + 1} Title</label>
                        <input
                          type="text"
                          required
                          value={obj.title}
                          onChange={(e) => updateObjectiveTitleInForm(objIdx, e.target.value)}
                          placeholder="e.g. Master Backend basics"
                          className="w-full text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-800 dark:text-white outline-none focus:border-blue-500"
                        />
                      </div>

                      {/* Tasks of this form objective */}
                      <div className="pl-4 border-l-2 border-blue-500/20 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-slate-400">Milestone Tasks Checklist</span>
                          <button
                            type="button"
                            onClick={() => addTaskToObjectiveInForm(objIdx)}
                            className="text-[10px] text-emerald-500 hover:underline flex items-center gap-0.5"
                          >
                            <Plus className="w-3 h-3" /> Add Task
                          </button>
                        </div>

                        {obj.tasks.map((task, taskIdx) => (
                          <div key={taskIdx} className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-100 dark:border-slate-800">
                            <input
                              type="text"
                              required
                              value={task.title}
                              onChange={(e) => updateTaskInForm(objIdx, taskIdx, 'title', e.target.value)}
                              placeholder="e.g. Variables and functions"
                              className="text-[11px] bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded px-2 py-1 text-slate-800 dark:text-white"
                            />
                            <select
                              value={task.priority}
                              onChange={(e) => updateTaskInForm(objIdx, taskIdx, 'priority', e.target.value)}
                              className="text-[11px] bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded px-2 py-1 text-slate-800 dark:text-white"
                            >
                              <option value="Low">Low</option>
                              <option value="Medium">Medium</option>
                              <option value="High">High</option>
                            </select>
                            <input
                              type="date"
                              required
                              value={task.dueDate}
                              onChange={(e) => updateTaskInForm(objIdx, taskIdx, 'dueDate', e.target.value)}
                              className="text-[11px] bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded px-2 py-1 text-slate-800 dark:text-white"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-850">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold py-2.5 px-4 rounded-xl text-xs transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 text-white font-semibold py-2.5 px-5 rounded-xl text-xs transition-all shadow-md shadow-blue-500/15"
                >
                  Create Master Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD OBJECTIVE MODAL */}
      {showAddObjModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl relative animate-fade-in">
            <button 
              onClick={() => setShowAddObjModal(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-200 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-850"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-extrabold text-slate-800 dark:text-white text-base mb-4 flex items-center gap-2 text-blue-500">
              <FolderPlus className="w-5 h-5" />
              Add Milestone Objective
            </h3>

            <form onSubmit={handleAddObjective} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Milestone Title</label>
                <input
                  type="text"
                  required
                  value={newObjTitle}
                  onChange={(e) => setNewObjTitle(e.target.value)}
                  placeholder="e.g. Setup deployment pipelines"
                  className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-white outline-none focus:border-blue-500/50"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddObjModal(null)}
                  className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold py-2 px-3 rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 text-white font-semibold py-2 px-4 rounded-xl text-xs"
                >
                  Add Milestone
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD TASK MODAL (With Drag and Drop Attachment Zones) */}
      {showAddTaskModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative animate-fade-in">
            <button 
              onClick={() => {
                setShowAddTaskModal(null);
                setAttachmentUrl('');
                setAttachmentName('');
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-200 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-850"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-extrabold text-slate-800 dark:text-white text-base mb-4 flex items-center gap-2 text-blue-500">
              <PlusCircle className="w-5 h-5" />
              Add Task Deliverable
            </h3>

            <form onSubmit={handleAddTask} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Task Title *</label>
                <input
                  type="text"
                  required
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="e.g. Implement WebSocket gateway routes"
                  className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-white outline-none focus:border-blue-500/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Priority</label>
                  <select
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value as PriorityLevel)}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-white outline-none focus:border-blue-500/50"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Due Date (Optional)</label>
                  <input
                    type="date"
                    value={newTaskDueDate}
                    onChange={(e) => setNewTaskDueDate(e.target.value)}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-white outline-none focus:border-blue-500/50"
                  />
                </div>
              </div>

              {/* Task File Attachment upload zone (Drag & Drop + Click) */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Task Attachment (Drag & Drop or click)</label>
                
                {attachmentUrl ? (
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-emerald-500/30 rounded-xl flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                    <span className="flex items-center gap-1.5 truncate max-w-[80%]">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                      {attachmentName}
                    </span>
                    <button
                      type="button"
                      onClick={() => { setAttachmentUrl(''); setAttachmentName(''); }}
                      className="text-slate-400 hover:text-rose-500 font-bold hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div 
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDrop}
                    className={`border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer relative ${
                      dragActive 
                        ? 'border-blue-500 bg-blue-50/20 dark:bg-blue-950/20' 
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-750'
                    }`}
                  >
                    <input
                      type="file"
                      id="attachment-file-input"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <label htmlFor="attachment-file-input" className="cursor-pointer flex flex-col items-center justify-center space-y-2 w-full h-full">
                      <FileUp className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                      {uploadingFile ? (
                        <span className="text-xs text-slate-500">Uploading and encoding file attachment...</span>
                      ) : (
                        <>
                          <span className="text-xs text-slate-600 dark:text-slate-300 font-semibold block">Drag & Drop file here or <span className="text-blue-500 hover:underline">browse files</span></span>
                          <span className="text-[10px] text-slate-400 block mt-1">Supports images, pdfs, sheets or code (Max 10MB)</span>
                        </>
                      )}
                    </label>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-850">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddTaskModal(null);
                    setAttachmentUrl('');
                    setAttachmentName('');
                  }}
                  className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold py-2 px-3 rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 text-white font-semibold py-2 px-4 rounded-xl text-xs"
                >
                  Add Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
