export const contactSchema = {
  name: {
    required: 'Please enter your name',
    minLength: { value: 2, message: 'Your name is too short' },
    maxLength: { value: 80, message: 'Your name is too long' },
  },
  email: {
    required: 'Please enter your email',
    email: 'Enter a valid email address',
  },
  phone: {
    phone: 'Enter a valid phone number',
  },
  service: {
    required: 'Please select a service',
  },
  subject: {
    required: 'Add a short subject',
    minLength: { value: 3, message: 'Add a little more detail' },
    maxLength: { value: 140, message: 'Keep the subject under 140 characters' },
  },
  message: {
    required: 'Please write a message',
    minLength: { value: 20, message: 'Tell us at least a couple of sentences' },
    maxLength: { value: 4000, message: 'Please keep the message under 4000 characters' },
  },
};

export const contactDefaults = {
  name: '',
  email: '',
  phone: '',
  subject: '',
  service: '',
  message: '',
  website: '',
};
