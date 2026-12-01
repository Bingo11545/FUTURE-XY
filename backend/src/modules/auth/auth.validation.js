export const loginSchema = {
  email: {
    required: 'Enter your email address',
    email: 'Enter a valid email address',
  },
  password: {
    required: 'Enter your password',
    minLength: { value: 8, message: 'Password must be at least 8 characters' },
    maxLength: { value: 128, message: 'Password is too long' },
  },
};

export const changePasswordSchema = {
  currentPassword: {
    required: 'Enter your current password',
  },
  newPassword: {
    required: 'Enter a new password',
    minLength: { value: 10, message: 'Use at least 10 characters' },
    maxLength: { value: 128, message: 'Keep the password under 128 characters' },
  },
};
