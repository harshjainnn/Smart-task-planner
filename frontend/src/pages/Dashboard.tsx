import React from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  LinearProgress,
  Avatar,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Divider,
} from '@mui/material';
import {
  Add,
  TrendingUp,
  Assignment,
  Folder,
  CheckCircle,
  Schedule,
  Warning,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useQuery } from 'react-query';
import { projectsAPI, analyticsAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Project } from '../types';
import { GoalAnalysisDialog } from '../components/GoalAnalysisDialog';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [goalDialogOpen, setGoalDialogOpen] = React.useState(false);

  const { data: projects = [], isLoading: projectsLoading } = useQuery(
    'projects',
    () => projectsAPI.getAll().then(res => res.data)
  );

  const { data: stats } = useQuery(
    'stats',
    () => analyticsAPI.getStats().then(res => res.data)
  );

  const recentProjects = projects.slice(0, 3);
  const activeProjects = projects.filter((p: Project) => p.status === 'in_progress');
  const completedProjects = projects.filter((p: Project) => p.status === 'completed');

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

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" component="h1" gutterBottom>
          Welcome back, {user?.username}!
        </Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setGoalDialogOpen(true)}
          size="large"
        >
          Analyze New Goal
        </Button>
      </Box>

      <Grid container spacing={3}>
        {/* Stats Cards */}
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
                  <Folder />
                </Avatar>
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="body2">
                    Total Projects
                  </Typography>
                  <Typography variant="h4">
                    {projects.length}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Avatar sx={{ bgcolor: 'success.main', mr: 2 }}>
                  <CheckCircle />
                </Avatar>
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="body2">
                    Completed
                  </Typography>
                  <Typography variant="h4">
                    {completedProjects.length}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Avatar sx={{ bgcolor: 'warning.main', mr: 2 }}>
                  <Schedule />
                </Avatar>
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="body2">
                    In Progress
                  </Typography>
                  <Typography variant="h4">
                    {activeProjects.length}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Avatar sx={{ bgcolor: 'error.main', mr: 2 }}>
                  <Warning />
                </Avatar>
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="body2">
                    Blocked
                  </Typography>
                  <Typography variant="h4">
                    {projects.filter((p: Project) => p.status === 'blocked').length}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Recent Projects */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6">Recent Projects</Typography>
                <Button onClick={() => navigate('/projects')}>View All</Button>
              </Box>
              <List>
                {recentProjects.map((project: Project, index: number) => (
                  <React.Fragment key={project.id}>
                    <ListItem
                      button
                      onClick={() => navigate(`/projects/${project.id}`)}
                    >
                      <ListItemAvatar>
                        <Avatar sx={{ bgcolor: 'primary.main' }}>
                          <Folder />
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={project.title}
                        secondary={
                          <Box>
                            <Typography variant="body2" color="text.secondary">
                              {project.description}
                            </Typography>
                            <Box display="flex" gap={1} mt={1}>
                              <Chip
                                label={project.status}
                                size="small"
                                color={getStatusColor(project.status) as any}
                              />
                              <Chip
                                label={project.priority}
                                size="small"
                                color={getPriorityColor(project.priority) as any}
                              />
                            </Box>
                            <LinearProgress
                              variant="determinate"
                              value={project.completion_percentage}
                              sx={{ mt: 1 }}
                            />
                            <Typography variant="caption" color="text.secondary">
                              {project.completion_percentage.toFixed(1)}% Complete
                            </Typography>
                          </Box>
                        }
                      />
                    </ListItem>
                    {index < recentProjects.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
                {recentProjects.length === 0 && (
                  <ListItem>
                    <ListItemText
                      primary="No projects yet"
                      secondary="Create your first project by analyzing a goal"
                    />
                  </ListItem>
                )}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Quick Actions */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Quick Actions
              </Typography>
              <Box display="flex" flexDirection="column" gap={2}>
                <Button
                  variant="outlined"
                  startIcon={<Add />}
                  onClick={() => setGoalDialogOpen(true)}
                  fullWidth
                >
                  Analyze New Goal
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<Folder />}
                  onClick={() => navigate('/projects')}
                  fullWidth
                >
                  View All Projects
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<Assignment />}
                  onClick={() => navigate('/tasks')}
                  fullWidth
                >
                  Manage Tasks
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<TrendingUp />}
                  onClick={() => navigate('/analytics')}
                  fullWidth
                >
                  View Analytics
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <GoalAnalysisDialog
        open={goalDialogOpen}
        onClose={() => setGoalDialogOpen(false)}
        onSuccess={() => {
          setGoalDialogOpen(false);
          // Refresh projects
          window.location.reload();
        }}
      />
    </Box>
  );
};
