export const subscribeSchema = {
  email: {
    required: 'Please enter your email',
    email: 'Enter a valid email address',
    maxLength: { value: 254, message: 'Email is too long' },
  },
};

export const unsubscribeSchema = {
  email: {
    email: 'Enter a valid email address',
    maxLength: { value: 254, message: 'Email is too long' },
  },
  token: {
    maxLength: { value: 256, message: 'Invalid token' },
  },
};

export const campaignSchema = {
  subject: {
    required: 'Subject is required',
    minLength: { value: 3, message: 'Subject is too short' },
    maxLength: { value: 180, message: 'Subject is too long' },
  },
  content: {
    required: 'Content is required',
    minLength: { value: 10, message: 'Content is too short' },
    maxLength: { value: 20000, message: 'Content is too long' },
  },
};