export const quoteSchema = {
  name: {
    required: 'Please enter your name',
    minLength: { value: 2, message: 'Your name is too short' },
  },
  email: {
    required: 'Please enter your email',
    email: 'Enter a valid email address',
  },
  phone: {
    required: 'A phone number helps us reply faster',
    phone: 'Enter a valid phone number',
  },
  businessName: {
    maxLength: { value: 120, message: 'Keep the business name under 120 characters' },
  },
  service: {
    required: 'Choose the service you need',
  },
  description: {
    required: 'Describe the project',
    minLength: { value: 30, message: 'A little more detail will get you a better quote' },
    maxLength: { value: 4000, message: 'Please keep the description under 4000 characters' },
  },
  requirements: {
    maxLength: { value: 2000, message: 'Please keep additional requirements under 2000 characters' },
  },
};

export const quoteDefaults = {
  name: '',
  email: '',
  phone: '',
  businessName: '',
  service: '',
  description: '',
  budgetRange: '',
  timeline: '',
  requirements: '',
  website: '',
};
