import React, { useState } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  TextField,
  Button,
  Switch,
  FormControlLabel,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Avatar,
} from '@mui/material';
import {
  Person,
  Email,
  Security,
  Notifications,
  Palette,
  Language,
  Storage,
  Api,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useMutation } from 'react-query';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';
import { ChangePasswordDialog } from '../components/ChangePasswordDialog';

export const Settings: React.FC = () => {
  const { user } = useAuth();
  const { mode, toggleTheme } = useTheme();
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);

  const changePasswordMutation = useMutation(
    (data: any) => authAPI.changePassword(data),
    {
      onSuccess: () => {
        toast.success('Password changed successfully!');
        setIsPasswordDialogOpen(false);
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.detail || 'Failed to change password');
      },
    }
  );

  const handlePasswordChange = (data: any) => {
    changePasswordMutation.mutate(data);
  };

  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom>
        Settings
      </Typography>

      <Grid container spacing={3}>
        {/* Profile Settings */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" mb={3}>
                <Person sx={{ mr: 2, color: 'primary.main' }} />
                <Typography variant="h6">
                  Profile Information
                </Typography>
              </Box>

              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Username"
                    value={user?.username || ''}
                    disabled
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Email"
                    value={user?.email || ''}
                    disabled
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Full Name"
                    value={user?.full_name || ''}
                    disabled
                  />
                </Grid>
                <Grid item xs={12}>
                  <Button variant="outlined" fullWidth>
                    Update Profile
                  </Button>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Preferences */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" mb={3}>
                <Palette sx={{ mr: 2, color: 'primary.main' }} />
                <Typography variant="h6">
                  Preferences
                </Typography>
              </Box>

              <Box>
                <FormControlLabel
                  control={
                    <Switch
                      checked={mode === 'dark'}
                      onChange={toggleTheme}
                    />
                  }
                  label="Dark Mode"
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Account Settings */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" mb={3}>
                <Security sx={{ mr: 2, color: 'primary.main' }} />
                <Typography variant="h6">
                  Account Security
                </Typography>
              </Box>

              <List>
                <ListItem>
                  <ListItemIcon>
                    <Email />
                  </ListItemIcon>
                  <ListItemText
                    primary="Change Password"
                    secondary="Update your account password"
                  />
                  <Button variant="outlined" size="small" onClick={() => setIsPasswordDialogOpen(true)}>
                    Change
                  </Button>
                </ListItem>
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* System Information */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" mb={3}>
                <Storage sx={{ mr: 2, color: 'primary.main' }} />
                <Typography variant="h6">
                  System Information
                </Typography>
              </Box>

              <List>
                <ListItem>
                  <ListItemIcon>
                    <Api />
                  </ListItemIcon>
                  <ListItemText
                    primary="API Status"
                    secondary="Backend services are running"
                  />
                  <Button variant="outlined" size="small" color="success">
                    Online
                  </Button>
                </ListItem>

                <ListItem>
                  <ListItemIcon>
                    <Storage />
                  </ListItemIcon>
                  <ListItemText
                    primary="Database"
                    secondary="SQLite database connected"
                  />
                  <Button variant="outlined" size="small" color="success">
                    Connected
                  </Button>
                </ListItem>

                <ListItem>
                  <ListItemIcon>
                    <Notifications />
                  </ListItemIcon>
                  <ListItemText
                    primary="Notifications"
                    secondary="Real-time updates enabled"
                  />
                  <Button variant="outlined" size="small" color="success">
                    Active
                  </Button>
                </ListItem>
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Save Settings */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="h6">
                    Save Changes
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Your settings will be saved automatically
                  </Typography>
                </Box>
                <Button variant="contained" size="large">
                  Save Settings
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <ChangePasswordDialog
        open={isPasswordDialogOpen}
        onClose={() => setIsPasswordDialogOpen(false)}
        onSubmit={handlePasswordChange}
      />
    </Box>
  );
};


