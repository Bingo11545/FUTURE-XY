/**
 * Gift order validation, shared by the digital gift order form and the API.
 * The recipient photo is checked separately because it is a data URL, not text.
 */
export const giftOrderSchema = {
  giftSlug: {
    required: 'Choose a gift service',
    maxLength: { value: 80, message: 'Choose a gift service' },
  },
  packageLabel: {
    required: 'Choose a package',
    maxLength: { value: 120, message: 'Choose a package' },
  },
  customerName: {
    required: 'Enter your name',
    minLength: { value: 2, message: 'Your name is too short' },
    maxLength: { value: 80, message: 'Keep your name under 80 characters' },
  },
  phone: {
    required: 'Enter your phone number',
    phone: 'Enter a valid phone number',
  },
  email: {
    email: 'Enter a valid email address',
    maxLength: { value: 120, message: 'Keep the email under 120 characters' },
  },
  recipientName: {
    required: 'Enter the recipient name',
    minLength: { value: 1, message: 'Enter the recipient name' },
    maxLength: { value: 60, message: 'Keep the recipient name under 60 characters' },
  },
  message: {
    required: 'Write the personal message',
    minLength: { value: 10, message: 'Write at least 10 characters' },
    maxLength: { value: 600, message: 'Keep the message under 600 characters' },
  },
  theme: {
    maxLength: { value: 60, message: 'Keep the theme under 60 characters' },
  },
  colors: {
    maxLength: { value: 60, message: 'Keep the colors under 60 characters' },
  },
  musicPreference: {
    maxLength: { value: 60, message: 'Keep the music choice under 60 characters' },
  },
  instructions: {
    maxLength: { value: 800, message: 'Keep the instructions under 800 characters' },
  },
};

export const giftOrderDefaults = {
  giftSlug: '',
  packageLabel: '',
  customerName: '',
  phone: '',
  email: '',
  recipientName: '',
  message: '',
  theme: '',
  colors: '',
  musicPreference: '',
  instructions: '',
};
