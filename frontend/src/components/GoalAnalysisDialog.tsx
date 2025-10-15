import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box,
  Typography,
  Stepper,
  Step,
  StepLabel,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Alert,
  CircularProgress,
} from '@mui/material';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useMutation } from 'react-query';
import { projectsAPI } from '../services/api';
import { GoalAnalysisResponse } from '../types';
import toast from 'react-hot-toast';

const schema = yup.object({
  goal: yup.string().required('Goal is required').min(10, 'Goal must be at least 10 characters'),
  context: yup.string(),
  constraints: yup.string(),
  preferences: yup.string(),
});

type FormData = yup.InferType<typeof schema>;

interface GoalAnalysisDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const GoalAnalysisDialog: React.FC<GoalAnalysisDialogProps> = ({
  open,
  onClose,
  onSuccess,
}) => {
  const [activeStep, setActiveStep] = useState(0);
  const [analysisResult, setAnalysisResult] = useState<GoalAnalysisResponse | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FormData>({
    resolver: yupResolver(schema),
  });

  const analyzeGoalMutation = useMutation(
    (data: FormData) => {
      const parseInput = (input: string | undefined) => {
        if (!input) return undefined;
        try {
          return JSON.parse(input);
        } catch (error) {
          return { text: input };
        }
      };

      const requestData = {
        goal: data.goal,
        context: parseInput(data.context),
        constraints: parseInput(data.constraints),
        preferences: parseInput(data.preferences),
      };
      return projectsAPI.analyzeGoal(requestData);
    },
    {
      onSuccess: (response) => {
        setAnalysisResult(response.data);
        setActiveStep(1);
        toast.success('Goal analyzed successfully!');
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.detail || 'Analysis failed');
      },
    }
  );

  const createProjectMutation = useMutation(
    () => {
      if (!analysisResult) throw new Error('No analysis result');
      return projectsAPI.create(analysisResult.project);
    },
    {
      onSuccess: () => {
        toast.success('Project created successfully!');
        onSuccess();
        handleClose();
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.detail || 'Project creation failed');
      },
    }
  );

  const handleClose = () => {
    setActiveStep(0);
    setAnalysisResult(null);
    reset();
    onClose();
  };

  const onSubmit = (data: FormData) => {
    analyzeGoalMutation.mutate(data);
  };

  const handleCreateProject = () => {
    createProjectMutation.mutate();
  };

  const steps = ['Enter Goal', 'Review Analysis'];

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Typography variant="h6">Analyze New Goal</Typography>
          <Stepper activeStep={activeStep} alternativeLabel>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>
        </Box>
      </DialogTitle>

      <DialogContent>
        {activeStep === 0 && (
          <Box component="form" onSubmit={handleSubmit(onSubmit)}>
            <TextField
              fullWidth
              multiline
              rows={4}
              label="What is your goal?"
              placeholder="e.g., Launch a new mobile app in 3 months, Organize a company retreat, Complete a certification course..."
              {...register('goal')}
              error={!!errors.goal}
              helperText={errors.goal?.message}
              sx={{ mb: 3 }}
            />

            <TextField
              fullWidth
              multiline
              rows={2}
              label="Context (Optional)"
              placeholder="e.g., My team has 5 engineers. Our budget is $50,000."
              {...register('context')}
              error={!!errors.context}
              helperText={errors.context?.message}
              sx={{ mb: 3 }}
            />

            <TextField
              fullWidth
              multiline
              rows={2}
              label="Constraints (Optional)"
              placeholder="e.g., The project must be completed by the end of the year."
              {...register('constraints')}
              error={!!errors.constraints}
              helperText={errors.constraints?.message}
              sx={{ mb: 3 }}
            />

            <TextField
              fullWidth
              multiline
              rows={2}
              label="Preferences (Optional)"
              placeholder="e.g., We prefer to use Agile methodology."
              {...register('preferences')}
              error={!!errors.preferences}
              helperText={errors.preferences?.message}
            />
          </Box>
        )}

        {activeStep === 1 && analysisResult && (
          <Box>
            <Alert severity="success" sx={{ mb: 3 }}>
              Goal analysis completed! Review the generated project plan below.
            </Alert>

            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Project: {analysisResult.project.title}
                </Typography>
                <Typography variant="body2" color="text.secondary" paragraph>
                  {analysisResult.project.description}
                </Typography>
                <Box display="flex" gap={1} mb={2}>
                  <Chip
                    label={analysisResult.project.priority}
                    color={analysisResult.project.priority === 'high' ? 'error' : 'default'}
                    size="small"
                  />
                  <Chip
                    label={`${analysisResult.project.estimated_duration_days} days`}
                    variant="outlined"
                    size="small"
                  />
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={0}
                  sx={{ mb: 1 }}
                />
                <Typography variant="caption" color="text.secondary">
                  Ready to start
                </Typography>
              </CardContent>
            </Card>

            <Typography variant="h6" gutterBottom>
              Generated Tasks ({analysisResult.tasks.length})
            </Typography>
            <Box maxHeight={300} overflow="auto">
              {analysisResult.tasks.map((task, index) => (
                <Card key={task.id} sx={{ mb: 1 }}>
                  <CardContent sx={{ py: 2 }}>
                    <Box display="flex" justifyContent="space-between" alignItems="start">
                      <Box flex={1}>
                        <Typography variant="subtitle1" gutterBottom>
                          {index + 1}. {task.title}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" paragraph>
                          {task.description}
                        </Typography>
                        <Box display="flex" gap={1}>
                          <Chip
                            label={task.priority}
                            size="small"
                            color={task.priority === 'high' ? 'error' : 'default'}
                          />
                          <Chip
                            label={`${task.estimated_hours}h`}
                            variant="outlined"
                            size="small"
                          />
                        </Box>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              ))}
            </Box>

            {analysisResult.recommendations.length > 0 && (
              <Box mt={3}>
                <Typography variant="h6" gutterBottom>
                  Recommendations
                </Typography>
                <Box>
                  {analysisResult.recommendations.map((recommendation, index) => (
                    <Typography key={index} variant="body2" sx={{ mb: 1 }}>
                      • {recommendation}
                    </Typography>
                  ))}
                </Box>
              </Box>
            )}
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose}>
          {activeStep === 0 ? 'Cancel' : 'Back'}
        </Button>
        {activeStep === 0 && (
          <Button
            onClick={handleSubmit(onSubmit)}
            variant="contained"
            disabled={analyzeGoalMutation.isLoading}
          >
            {analyzeGoalMutation.isLoading ? (
              <>
                <CircularProgress size={20} sx={{ mr: 1 }} />
                Analyzing...
              </>
            ) : (
              'Analyze Goal'
            )}
          </Button>
        )}
        {activeStep === 1 && (
          <Button
            onClick={handleCreateProject}
            variant="contained"
            disabled={createProjectMutation.isLoading}
          >
            {createProjectMutation.isLoading ? (
              <>
                <CircularProgress size={20} sx={{ mr: 1 }} />
                Creating...
              </>
            ) : (
              'Create Project'
            )}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};


