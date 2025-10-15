import React from 'react';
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
  Select,
  MenuItem,
  FormControl,
} from '@mui/material';
import {
  ArrowBack,
  Edit,
  Assignment,
  Schedule,
  CheckCircle,
  Warning,
} from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { projectsAPI, tasksAPI } from '../services/api';
import { Project, Task } from '../types';

export const ProjectDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: project, isLoading: projectLoading } = useQuery(
    ['project', id],
    () => projectsAPI.getById(Number(id)).then(res => res.data),
    { enabled: !!id }
  );

  const { data: tasks = [], isLoading: tasksLoading } = useQuery(
    ['project-tasks', id],
    () => projectsAPI.getTasks(Number(id)).then(res => res.data),
    { enabled: !!id }
  );

  const { data: analytics } = useQuery(
    ['project-analytics', id],
    () => projectsAPI.getAnalytics(Number(id)).then(res => res.data),
    { enabled: !!id }
  );

  const updateTaskStatusMutation = useMutation(
    ({ taskId, status }: { taskId: number; status: string }) =>
      tasksAPI.updateStatus(taskId, status),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['project-tasks', id]);
        queryClient.invalidateQueries(['project-analytics', id]);
      },
    }
  );

  const handleStatusChange = (taskId: number, newStatus: string) => {
    updateTaskStatusMutation.mutate({ taskId, status: newStatus });
  };

  if (projectLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <Typography>Loading project...</Typography>
      </Box>
    );
  }

  if (!project) {
    return (
      <Box textAlign="center" py={4}>
        <Typography variant="h6">Project not found</Typography>
        <Button onClick={() => navigate('/projects')} sx={{ mt: 2 }}>
          Back to Projects
        </Button>
      </Box>
    );
  }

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

  return (
    <Box>
      <Box display="flex" alignItems="center" mb={3}>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate('/projects')}
          sx={{ mr: 2 }}
        >
          Back
        </Button>
        <Typography variant="h4" component="h1">
          {project.title}
        </Typography>
        <Button
          variant="outlined"
          startIcon={<Edit />}
          sx={{ ml: 'auto' }}
        >
          Edit Project
        </Button>
      </Box>

      <Grid container spacing={3}>
        {/* Project Overview */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Project Overview
              </Typography>
              <Typography variant="body1" paragraph>
                {project.description || 'No description provided'}
              </Typography>

              <Box display="flex" gap={1} mb={2}>
                <Chip
                  label={project.status}
                  color={getStatusColor(project.status) as any}
                />
                <Chip
                  label={project.priority}
                  color={getPriorityColor(project.priority) as any}
                />
              </Box>

              <LinearProgress
                variant="determinate"
                value={project.completion_percentage}
                sx={{ mb: 1 }}
              />
              <Typography variant="caption" color="text.secondary">
                {project.completion_percentage.toFixed(1)}% Complete
              </Typography>
            </CardContent>
          </Card>

          {/* Tasks */}
          <Card sx={{ mt: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Tasks ({tasks.length})
              </Typography>
              <List>
                {tasks.map((task: Task, index: number) => (
                  <React.Fragment key={task.id}>
                    <ListItem
                      secondaryAction={
                        <FormControl size="small">
                          <Select
                            value={task.status}
                            onChange={(e) => handleStatusChange(task.id, e.target.value)}
                          >
                            <MenuItem value="pending">Pending</MenuItem>
                            <MenuItem value="in_progress">In Progress</MenuItem>
                            <MenuItem value="completed">Completed</MenuItem>
                            <MenuItem value="blocked">Blocked</MenuItem>
                            <MenuItem value="deferred">Deferred</MenuItem>
                          </Select>
                        </FormControl>
                      }
                    >
                      <ListItemIcon>
                        {getTaskIcon(task.status)}
                      </ListItemIcon>
                      <ListItemText
                        primary={task.title}
                        secondary={
                          <Box>
                            <Typography variant="body2" color="text.secondary">
                              {task.description}
                            </Typography>
                            <Box display="flex" gap={1} mt={1}>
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
                              sx={{ mt: 1 }}
                            />
                          </Box>
                        }
                      />
                    </ListItem>
                    {index < tasks.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
                {tasks.length === 0 && (
                  <ListItem>
                    <ListItemText
                      primary="No tasks yet"
                      secondary="Add tasks to get started with this project"
                    />
                  </ListItem>
                )}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Project Stats */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Project Statistics
              </Typography>
              {analytics && (
                <Box>
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <Typography variant="body2">Total Tasks:</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {analytics.total_tasks}
                    </Typography>
                  </Box>
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <Typography variant="body2">Completed:</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {analytics.completed_tasks}
                    </Typography>
                  </Box>
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <Typography variant="body2">In Progress:</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {analytics.in_progress_tasks}
                    </Typography>
                  </Box>
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <Typography variant="body2">Blocked:</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {analytics.blocked_tasks}
                    </Typography>
                  </Box>
                  <Divider sx={{ my: 2 }} />
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <Typography variant="body2">Estimated Hours:</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {analytics.total_estimated_hours || 0}h
                    </Typography>
                  </Box>
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <Typography variant="body2">Actual Hours:</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {analytics.total_actual_hours || 0}h
                    </Typography>
                  </Box>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};


