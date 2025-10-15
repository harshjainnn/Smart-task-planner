import React from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  TextField,
  Button,
  Grid,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useMutation, useQueryClient } from 'react-query';
import { projectsAPI } from '../services/api';
import toast from 'react-hot-toast';

const schema = yup.object({
  title: yup.string().required('Title is required'),
  description: yup.string(),
  goal: yup.string().required('Goal is required'),
});

interface NewProjectFormData {
  title: string;
  description?: string;
  goal: string;
}

export const NewProject: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<NewProjectFormData>({
    resolver: yupResolver(schema),
    defaultValues: {
      title: '',
      description: '',
      goal: '',
    },
  });

  const createProjectMutation = useMutation(
    (data: NewProjectFormData) => projectsAPI.create(data),
    {
      onSuccess: (response) => {
        toast.success('Project created successfully!');
        queryClient.invalidateQueries('projects');
        navigate(`/projects/${response.data.id}`);
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.detail || 'Failed to create project');
      },
    }
  );

  const onSubmit = (data: NewProjectFormData) => {
    createProjectMutation.mutate(data);
  };

  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom>
        New Project
      </Typography>

      <Card>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)}>
            <Grid container spacing={3}>
              <Grid item xs={12}>
                <Controller
                  name="title"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      fullWidth
                      label="Project Title"
                      error={!!errors.title}
                      helperText={errors.title?.message}
                    />
                  )}
                />
              </Grid>
              <Grid item xs={12}>
                <Controller
                  name="goal"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      fullWidth
                      multiline
                      rows={3}
                      label="Project Goal"
                      error={!!errors.goal}
                      helperText={errors.goal?.message}
                    />
                  )}
                />
              </Grid>
              <Grid item xs={12}>
                <Controller
                  name="description"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      fullWidth
                      multiline
                      rows={5}
                      label="Project Description"
                    />
                  )}
                />
              </Grid>
              <Grid item xs={12}>
                <Box display="flex" justifyContent="flex-end">
                  <Button onClick={() => navigate('/projects')} sx={{ mr: 2 }}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="contained" disabled={createProjectMutation.isLoading}>
                    {createProjectMutation.isLoading ? 'Creating...' : 'Create Project'}
                  </Button>
                </Box>
              </Grid>
            </Grid>
          </form>
        </CardContent>
      </Card>
    </Box>
  );
};
