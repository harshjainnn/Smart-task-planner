import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
} from '@mui/material';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';

const schema = yup.object({
  current_password: yup.string().required('Current password is required'),
  new_password: yup.string().required('New password is required').min(6, 'Password must be at least 6 characters'),
  confirm_password: yup.string().oneOf([yup.ref('new_password')], 'Passwords must match'),
});

interface ChangePasswordFormData {
  current_password: string;
  new_password: string;
  confirm_password?: string;
}

interface ChangePasswordDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: ChangePasswordFormData) => void;
}

export const ChangePasswordDialog: React.FC<ChangePasswordDialogProps> = ({ open, onClose, onSubmit }) => {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ChangePasswordFormData>({
    resolver: yupResolver(schema),
    defaultValues: {
      current_password: '',
      new_password: '',
      confirm_password: '',
    },
  });

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Change Password</DialogTitle>
      <form onSubmit={handleSubmit(onSubmit)}>
        <DialogContent>
          <Controller
            name="current_password"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                autoFocus
                margin="dense"
                label="Current Password"
                type="password"
                fullWidth
                error={!!errors.current_password}
                helperText={errors.current_password?.message}
              />
            )}
          />
          <Controller
            name="new_password"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                margin="dense"
                label="New Password"
                type="password"
                fullWidth
                error={!!errors.new_password}
                helperText={errors.new_password?.message}
              />
            )}
          />
          <Controller
            name="confirm_password"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                margin="dense"
                label="Confirm New Password"
                type="password"
                fullWidth
                error={!!errors.confirm_password}
                helperText={errors.confirm_password?.message}
              />
            )}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained">
            Change Password
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};
