import React, { useState } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Grid,
  Chip,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  IconButton,
  Menu,
  MenuItem,
} from '@mui/material';
import {
  Add,
  MoreVert,
  Assignment,
  Schedule,
  CheckCircle,
  Warning,
  Edit,
  Delete,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { projectsAPI, tasksAPI } from '../services/api';
import { Task, Project } from '../types';
import { TaskDialog } from '../components/TaskDialog';

export const Tasks: React.FC = () => {
  const queryClient = useQueryClient();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const { data: projects = [] } = useQuery(
    'projects',
    () => projectsAPI.getAll().then(res => res.data)
  );

  const { data: allTasks = [], isLoading } = useQuery(
    'all-tasks',
    async () => {
      const tasks: Task[] = [];
      for (const project of projects) {
        const projectTasks = await projectsAPI.getTasks(project.id).then(res => res.data);
        tasks.push(...projectTasks);
      }
      return tasks;
    },
    { enabled: projects.length > 0 }
  );

  const createTaskMutation = useMutation(
    (taskData: any) => tasksAPI.create(taskData),
    {
      onSuccess: (response) => {
        queryClient.invalidateQueries('all-tasks');
        queryClient.invalidateQueries(['project-tasks', response.data.project_id]);
      },
    }
  );

  const updateTaskMutation = useMutation(
    ({ taskId, taskData }: { taskId: number; taskData: any }) =>
      tasksAPI.update(taskId, taskData),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('all-tasks');
      },
    }
  );

  const deleteTaskMutation = useMutation(
    (taskId: number) => tasksAPI.delete(taskId),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('all-tasks');
      },
    }
  );

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, task: Task) => {
    setAnchorEl(event.currentTarget);
    setSelectedTask(task);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedTask(null);
  };

  const handleNewTask = () => {
    setSelectedTask(null);
    setIsDialogOpen(true);
  };

  const handleEditTask = () => {
    if (selectedTask) {
      setIsDialogOpen(true);
    }
    handleMenuClose();
  };

  const handleDeleteTask = () => {
    if (selectedTask) {
      if (window.confirm(`Are you sure you want to delete the task "${selectedTask.title}"?`)) {
        deleteTaskMutation.mutate(selectedTask.id);
      }
    }
    handleMenuClose();
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setSelectedTask(null);
  };

  const handleDialogSubmit = (data: any) => {
    if (selectedTask) {
      updateTaskMutation.mutate({ taskId: selectedTask.id, taskData: data });
    } else {
      createTaskMutation.mutate(data);
    }
    handleDialogClose();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'success';
      case 'in_progress': return 'primary';
      case 'blocked': return 'error';
      default: return 'default';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'error';
      case 'high': return 'warning';
      case 'medium': return 'info';
      default: return 'default';
    }
  };

  const getTaskIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle color="success" />;
      case 'in_progress': return <Schedule color="primary" />;
      case 'blocked': return <Warning color="error" />;
      default: return <Assignment color="action" />;
    }
  };

  const getStatusCounts = () => {
    const counts = {
      total: allTasks.length,
      completed: allTasks.filter((t: Task) => t.status === 'completed').length,
      in_progress: allTasks.filter((t: Task) => t.status === 'in_progress').length,
      blocked: allTasks.filter((t: Task) => t.status === 'blocked').length,
      pending: allTasks.filter((t: Task) => t.status === 'pending').length,
    };
    return counts;
  };

  const statusCounts = getStatusCounts();

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <Typography>Loading tasks...</Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" component="h1" gutterBottom>
          Tasks
        </Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          size="large"
          onClick={handleNewTask}
        >
          New Task
        </Button>
      </Box>

      {/* Task Statistics */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={2.4}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Assignment sx={{ mr: 2, color: 'primary.main' }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="body2">
                    Total Tasks
                  </Typography>
                  <Typography variant="h4">
                    {statusCounts.total}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <CheckCircle sx={{ mr: 2, color: 'success.main' }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="body2">
                    Completed
                  </Typography>
                  <Typography variant="h4">
                    {statusCounts.completed}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Schedule sx={{ mr: 2, color: 'warning.main' }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="body2">
                    In Progress
                  </Typography>
                  <Typography variant="h4">
                    {statusCounts.in_progress}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Warning sx={{ mr: 2, color: 'error.main' }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="body2">
                    Blocked
                  </Typography>
                  <Typography variant="h4">
                    {statusCounts.blocked}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Assignment sx={{ mr: 2, color: 'text.secondary' }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="body2">
                    Pending
                  </Typography>
                  <Typography variant="h4">
                    {statusCounts.pending}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Task List */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            All Tasks
          </Typography>
          <List>
            {allTasks.map((task: Task, index: number) => (
              <React.Fragment key={task.id}>
                <ListItem>
                  <ListItemIcon>
                    {getTaskIcon(task.status)}
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Box display="flex" justifyContent="space-between" alignItems="center">
                        <Typography variant="h6">
                          {task.title}
                        </Typography>
                        <IconButton
                          size="small"
                          onClick={(e) => handleMenuOpen(e, task)}
                        >
                          <MoreVert />
                        </IconButton>
                      </Box>
                    }
                    secondary={
                      <Box>
                        <Typography variant="body2" color="text.secondary" paragraph>
                          {task.description || 'No description provided'}
                        </Typography>
                        <Box display="flex" gap={1} mb={1}>
                          <Chip
                            label={task.status}
                            size="small"
                            color={getStatusColor(task.status) as any}
                          />
                          <Chip
                            label={task.priority}
                            size="small"
                            color={getPriorityColor(task.priority) as any}
                          />
                          <Chip
                            label={`${task.estimated_hours || 0}h`}
                            size="small"
                            variant="outlined"
                          />
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={task.completion_percentage}
                          sx={{ mb: 1 }}
                        />
                        <Typography variant="caption" color="text.secondary">
                          {task.completion_percentage.toFixed(1)}% Complete
                        </Typography>
                      </Box>
                    }
                  />
                </ListItem>
                {index < allTasks.length - 1 && <Divider />}
              </React.Fragment>
            ))}
            {allTasks.length === 0 && (
              <ListItem>
                <ListItemText
                  primary="No tasks found"
                  secondary="Create tasks in your projects to see them here"
                />
              </ListItem>
            )}
          </List>
        </CardContent>
      </Card>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={handleEditTask}>
          <Edit sx={{ mr: 1 }} />
          Edit
        </MenuItem>
        <MenuItem onClick={handleDeleteTask}>
          <Delete sx={{ mr: 1 }} />
          Delete
        </MenuItem>
      </Menu>

      <TaskDialog
        open={isDialogOpen}
        onClose={handleDialogClose}
        onSubmit={handleDialogSubmit}
        task={selectedTask}
        projects={projects}
      />
    </Box>
  );
};


