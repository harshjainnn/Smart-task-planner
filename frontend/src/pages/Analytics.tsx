import React from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Chip,
} from '@mui/material';
import {
  TrendingUp,
  Assignment,
  Folder,
  CheckCircle,
  Schedule,
  Warning,
  Analytics as AnalyticsIcon,
} from '@mui/icons-material';
import { useQuery } from 'react-query';
import { projectsAPI, analyticsAPI } from '../services/api';
import { Project } from '../types';

export const Analytics: React.FC = () => {
  const { data: projects = [] } = useQuery(
    'projects',
    () => projectsAPI.getAll().then(res => res.data)
  );

  const { data: stats } = useQuery(
    'stats',
    () => analyticsAPI.getStats().then(res => res.data)
  );

  const activeProjects = projects.filter((p: Project) => p.status === 'in_progress');
  const completedProjects = projects.filter((p: Project) => p.status === 'completed');
  const blockedProjects = projects.filter((p: Project) => p.status === 'blocked');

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
      <Box display="flex" alignItems="center" mb={3}>
        <AnalyticsIcon sx={{ mr: 2, fontSize: 32, color: 'primary.main' }} />
        <Typography variant="h4" component="h1">
          Analytics Dashboard
        </Typography>
      </Box>

      {/* Overview Stats */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Folder sx={{ mr: 2, color: 'primary.main' }} />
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
                <CheckCircle sx={{ mr: 2, color: 'success.main' }} />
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
                <Schedule sx={{ mr: 2, color: 'warning.main' }} />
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
                <Warning sx={{ mr: 2, color: 'error.main' }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="body2">
                    Blocked
                  </Typography>
                  <Typography variant="h4">
                    {blockedProjects.length}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Project Performance */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Project Performance
              </Typography>
              <List>
                {projects.map((project: Project) => (
                  <ListItem key={project.id}>
                    <ListItemIcon>
                      <Folder color="primary" />
                    </ListItemIcon>
                    <ListItemText
                      primary={project.title}
                      secondary={
                        <Box>
                          <Box display="flex" gap={1} mb={1}>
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
                            sx={{ mb: 1 }}
                          />
                          <Typography variant="caption" color="text.secondary">
                            {project.completion_percentage.toFixed(1)}% Complete
                          </Typography>
                        </Box>
                      }
                    />
                  </ListItem>
                ))}
                {projects.length === 0 && (
                  <ListItem>
                    <ListItemText
                      primary="No projects yet"
                      secondary="Create projects to see analytics"
                    />
                  </ListItem>
                )}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* System Stats */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                System Statistics
              </Typography>
              {stats && (
                <Box>
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <Typography variant="body2">Total Users:</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {stats.total_users}
                    </Typography>
                  </Box>
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <Typography variant="body2">Total Projects:</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {stats.total_projects}
                    </Typography>
                  </Box>
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <Typography variant="body2">Total Tasks:</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {stats.total_tasks}
                    </Typography>
                  </Box>
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <Typography variant="body2">AI Analyses:</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {stats.total_analyses}
                    </Typography>
                  </Box>
                </Box>
              )}
            </CardContent>
          </Card>

          <Card sx={{ mt: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Quick Actions
              </Typography>
              <Box display="flex" flexDirection="column" gap={1}>
                <Typography variant="body2" color="text.secondary">
                  • View project details
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  • Track task progress
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  • Monitor team performance
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  • Analyze project metrics
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};


