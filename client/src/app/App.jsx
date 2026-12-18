import { Suspense } from 'react';
import { RouterProvider } from 'react-router-dom';
import { router } from './router.jsx';

export function App() {
  return (
    <Suspense fallback={<div className="gift-route-loading" role="status">Loading…</div>}>
      <RouterProvider router={router} />
    </Suspense>
  );
}
