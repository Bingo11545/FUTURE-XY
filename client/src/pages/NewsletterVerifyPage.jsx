import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, ApiClientError } from '../services/api.js';

export function NewsletterVerifyPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function verify() {
      if (!token) {
        setStatus('error');
        setMessage('This verification link is missing or invalid.');
        return;
      }

      try {
        const response = await api.get(`/newsletter/verify?token=${encodeURIComponent(token)}`);
        if (!active) return;
        setStatus('success');
        setMessage(response?.message || 'Your subscription is confirmed.');
      } catch (error) {
        if (!active) return;
        setStatus('error');
        setMessage(
          error instanceof ApiClientError
            ? error.message
            : 'This verification link is invalid or has expired.',
        );
      }
    }

    verify();
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <main className="container" style={{ paddingBlock: '96px', maxWidth: 640 }}>
      <h1 className="page-head__title">
        {status === 'loading' ? 'Verifying…' : status === 'success' ? 'Subscription confirmed' : 'Verification failed'}
      </h1>
      <p className="page-head__lead" style={{ marginTop: 16 }}>
        {status === 'loading' ? 'Please wait while we confirm your email address.' : message}
      </p>
    </main>
  );
}