import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Alert, Button, Input, isValid, validateValues } from '@futurexy/shared';
import { useAuth } from '../app/providers/AuthProvider.jsx';
import logo from '../assets/images/logo.png';

const loginRules = {
  email: { required: 'Enter your email address', email: 'Enter a valid email address' },
  password: { required: 'Enter your password' },
};

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const [feedback, setFeedback] = useState('');

  const update = (event) => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => (previous[name] ? { ...previous, [name]: undefined } : previous));
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    const found = validateValues(loginRules, values);
    setErrors(found);
    if (!isValid(found)) return;

    setStatus('submitting');
    setFeedback('');

    try {
      await login(values);
      // Only in-app paths are accepted, so a crafted state cannot redirect
      // off-site. Backslashes, control characters and any scheme are rejected
      // because browsers treat "/\\evil.example" as protocol-relative.
      const from = location.state?.from;
      const safePath =
        typeof from === 'string' &&
        from.startsWith('/') &&
        !from.startsWith('//') &&
        !/[\\\u0000-\u001f\u007f]/.test(from) &&
        from !== '/login';
      const target = safePath ? from : '/';
      navigate(target, { replace: true });
    } catch (error) {
      setStatus('error');
      if (Array.isArray(error?.errors) && error.errors.length > 0) {
        const fieldErrors = {};
        for (const item of error.errors) {
          if (item?.field && item?.message && !fieldErrors[item.field]) {
            fieldErrors[item.field] = item.message;
          }
        }
        setErrors(fieldErrors);
      }
      setFeedback(error.message);
    }
  };

  return (
    <div className="login">
      <div className="login__card">
        <img className="login__logo" src={logo} alt="FUTURE XY" />
        <span className="ui-badge ui-badge--accent">Admin access</span>
        <h1 className="login__title">Sign in to FUTURE XY</h1>
        <p className="login__subtitle">
          This dashboard is private. Sessions are stored in an HttpOnly cookie and expire after eight
          hours.
        </p>

        {status === 'error' ? (
          <div style={{ marginTop: 18 }}>
            <Alert tone="error">{feedback}</Alert>
          </div>
        ) : null}

        <form className="login__form" onSubmit={onSubmit} noValidate>
          <Input
            id="email"
            name="email"
            type="email"
            label="Email"
            autoComplete="username"
            required
            value={values.email}
            onChange={update}
            error={errors.email}
          />
          <Input
            id="password"
            name="password"
            type="password"
            label="Password"
            autoComplete="current-password"
            required
            value={values.password}
            onChange={update}
            error={errors.password}
          />
          <Button type="submit" loading={status === 'submitting'} disabled={status === 'submitting'}>
            Sign in
          </Button>
        </form>

        <p className="login__foot">
          Accounts are created by the seed process only. There is no public registration.
        </p>
      </div>
    </div>
  );
}
