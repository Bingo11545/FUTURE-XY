import { lazy } from 'react';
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
import { GiftsLandingPage } from '../pages/GiftsLandingPage.jsx';
// Demos are only needed when a visitor opens one, so they load on demand.
const BirthdayGiftPage = lazy(() =>
  import('../pages/gifts/BirthdayGiftPage.jsx').then((module) => ({ default: module.BirthdayGiftPage })),
);
const ChristmasGiftPage = lazy(() =>
  import('../pages/gifts/ChristmasGiftPage.jsx').then((module) => ({ default: module.ChristmasGiftPage })),
);
const RomanticGiftPage = lazy(() =>
  import('../pages/gifts/RomanticGiftPage.jsx').then((module) => ({ default: module.RomanticGiftPage })),
);
const GennaGiftPage = lazy(() =>
  import('../pages/gifts/GennaGiftPage.jsx').then((module) => ({ default: module.GennaGiftPage })),
);

export const router = createBrowserRouter([
  // Gift demos have their own visual identity, so they render without the site
  // chrome. Static routes rank above `/services/:slug`.
  { path: '/services/digital-gifts/birthday', element: <BirthdayGiftPage /> },
  { path: '/services/digital-gifts/christmas', element: <ChristmasGiftPage /> },
  { path: '/services/digital-gifts/romantic', element: <RomanticGiftPage /> },
  { path: '/services/digital-gifts/genna', element: <GennaGiftPage /> },
  {
    path: '/',
    element: <SiteLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'services', element: <ServicesPage /> },
      { path: 'services/digital-gifts', element: <GiftsLandingPage /> },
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
