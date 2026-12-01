/** Order request validation, shared by the product pages and the API. */
export const orderSchema = {
  customerName: {
    required: 'Enter your name',
    minLength: { value: 2, message: 'Your name is too short' },
    maxLength: { value: 80, message: 'Keep your name under 80 characters' },
  },
  telegram: {
    required: 'Enter your Telegram username',
    minLength: { value: 2, message: 'Enter your Telegram username' },
    maxLength: { value: 60, message: 'Keep the username under 60 characters' },
  },
  phone: {
    phone: 'Enter a valid phone number',
  },
  email: {
    email: 'Enter a valid email address',
  },
  packageLabel: {
    required: 'Choose a package',
  },
  note: {
    maxLength: { value: 1000, message: 'Keep the note under 1000 characters' },
  },
};

export const orderDefaults = {
  customerName: '',
  telegram: '',
  phone: '',
  email: '',
  packageLabel: '',
  note: '',
};
