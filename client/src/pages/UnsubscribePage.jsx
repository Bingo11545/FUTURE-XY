import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, ApiClientError } from '../services/api.js';

export function UnsubscribePage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [status, setStatus] = useState(token ? 'loading' : 'idle');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const submitEmail = async (event) => {
    event.preventDefault();
    setStatus('loading');
    setMessage('');
    try {
      const response = await api.post('/newsletter/unsubscribe', { email });
      setStatus('success');
      setMessage(response?.message || 'If your email is subscribed, it has been unsubscribed.');
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof ApiClientError ? error.message : 'Something went wrong.');
    }
  };

  useEffect(() => {
    if (!token) return;
    let active = true;
    (async () => {
      try {
        const response = await api.post('/newsletter/unsubscribe', { token });
        if (!active) return;
        setStatus('success');
        setMessage(response?.message || 'If your email is subscribed, it has been unsubscribed.');
      } catch (error) {
        if (!active) return;
        setStatus('error');
        setMessage(error instanceof ApiClientError ? error.message : 'Something went wrong.');
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <main className="container" style={{ paddingBlock: '96px', maxWidth: 640 }}>
      <h1 className="page-head__title">Unsubscribe</h1>
      <p className="page-head__lead" style={{ marginTop: 16 }}>
        {status === 'loading'
          ? 'Processing your request…'
          : message || 'Enter your email address to unsubscribe from FUTURE XY updates.'}
      </p>

      {!token && status !== 'success' ? (
        <form onSubmit={submitEmail} style={{ marginTop: 24, display: 'grid', gap: 12, maxWidth: 420 }}>
          <label className="sr-only" htmlFor="unsubscribe-email">
            Email address
          </label>
          <input
            id="unsubscribe-email"
            className="newsletter__input"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@company.com"
            required
          />
          <button type="submit" className="newsletter__button" disabled={status === 'loading'}>
            Unsubscribe
          </button>
        </form>
      ) : null}
    </main>
  );
}