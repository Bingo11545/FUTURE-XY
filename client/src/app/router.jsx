import { createBrowserRouter } from 'react-router-dom';
import { SiteLayout } from '../components/layout/SiteLayout.jsx';
import { HomePage } from '../pages/HomePage.jsx';
import { ServicesPage } from '../pages/ServicesPage.jsx';
import { ServiceDetailsPage } from '../pages/ServiceDetailsPage.jsx';
import { ProductsPage } from '../pages/ProductsPage.jsx';
import { ProjectsPage } from '../pages/ProjectsPage.jsx';
import { ProjectCaseStudyPage } from '../pages/ProjectCaseStudyPage.jsx';
import { ProductDetailsPage } from '../pages/ProductDetailsPage.jsx';
import { AboutPage } from '../pages/AboutPage.jsx';
import { ContactPage } from '../pages/ContactPage.jsx';
import { NotFoundPage } from '../pages/NotFoundPage.jsx';
import { PrivacyPolicyPage } from '../pages/PrivacyPolicyPage.jsx';
import { NewsletterVerifyPage } from '../pages/NewsletterVerifyPage.jsx';
import { UnsubscribePage } from '../pages/UnsubscribePage.jsx';
import { CookiePolicyPage } from '../pages/CookiePolicyPage.jsx';
import { TermsPage } from '../pages/TermsPage.jsx';
import { UpdatesPage } from '../pages/UpdatesPage.jsx';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <SiteLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'services', element: <ServicesPage /> },
      { path: 'services/:slug', element: <ServiceDetailsPage /> },
      { path: 'projects', element: <ProjectsPage /> },
      { path: 'projects/:slug', element: <ProjectCaseStudyPage /> },
      { path: 'products', element: <ProductsPage /> },
      { path: 'products/:slug', element: <ProductDetailsPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'contact', element: <ContactPage /> },
      { path: 'privacy-policy', element: <PrivacyPolicyPage /> },
      { path: 'newsletter/verify', element: <NewsletterVerifyPage /> },
      { path: 'unsubscribe', element: <UnsubscribePage /> },
      { path: 'cookie-policy', element: <CookiePolicyPage /> },
      { path: 'terms', element: <TermsPage /> },
      { path: 'updates', element: <UpdatesPage /> },
      { path: 'updates/:id', element: <UpdatesPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
