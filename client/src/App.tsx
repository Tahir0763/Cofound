import { useEffect } from 'react';
import { createBrowserRouter, Navigate, Outlet, RouterProvider, useLocation, useOutletContext } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { SessionProvider, useSession } from './state/session';
import { ToastProvider } from './state/toast';
import { AppShell } from './layout/AppShell';
import { ButtonLink, EmptyState } from './ui/components';
import Splash from './screens/Splash';
import Onboarding from './screens/Onboarding';
import SignIn from './screens/SignIn';
import Home from './screens/Home';
import IdeaInput from './screens/IdeaInput';
import Consent from './screens/Consent';
import PlanLayout from './screens/PlanLayout';
import TeamFloor from './screens/TeamFloor';
import AgentView from './screens/AgentView';
import ApprovalGate from './screens/ApprovalGate';
import SourceInspector from './screens/SourceInspector';
import AssumptionEditor from './screens/AssumptionEditor';
import Report from './screens/Report';
import DownloadSuccess from './screens/DownloadSuccess';
import Settings from './screens/Settings';
import Lab from './lab/Lab';
import DesignSystem from './lab/DesignSystem';
import type { Plan } from './lib/types';

const TITLES: [RegExp, string][] = [
  [/^\/$/, 'Starting'],
  [/^\/welcome/, 'Meet your AI teammates'],
  [/^\/signin/, 'Sign in'],
  [/^\/plans\/new/, 'New Plan'],
  [/\/idea$/, 'New Plan'],
  [/\/consent$/, 'AI Consent'],
  [/\/floor$/, 'Team Floor'],
  [/\/agents\//, 'Agent desk'],
  [/\/review$/, 'Review and Approve'],
  [/\/sources\//, 'Sources and Confidence'],
  [/\/assumptions$/, 'Assumption Editor'],
  [/\/report$/, 'Report'],
  [/\/download/, 'Download'],
  [/^\/settings/, 'Settings and Help'],
  [/^\/plans$/, 'My Plans'],
];

/** Gate: show the splash (S-01) until the session is ready; set the page title and move focus on navigation. */
function Root() {
  const { phase } = useSession();
  const loc = useLocation();
  useEffect(() => {
    const t = TITLES.find(([r]) => r.test(loc.pathname))?.[1] ?? 'CoFound';
    document.title = `${t} · CoFound`;
    window.scrollTo(0, 0);
    // Announce the new page to screen readers by moving focus to its heading.
    const id = setTimeout(() => document.getElementById('page-title')?.focus({ preventScroll: true }), 60);
    return () => clearTimeout(id);
  }, [loc.pathname]);
  if (phase !== 'ready' && loc.pathname !== '/') return <Splash embedded />;
  return <Outlet />;
}

function Shell() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

function IdeaForPlan() {
  const { plan } = useOutletContext<{ plan: Plan }>();
  return <IdeaInput key={plan.id} plan={plan} />;
}

function NotFound() {
  return (
    <AppShell>
      <EmptyState icon={<Compass />} title="This page doesn’t exist" actions={<ButtonLink to="/plans">Go to My Plans</ButtonLink>}>
        The link may be old or mistyped.
      </EmptyState>
    </AppShell>
  );
}

const router = createBrowserRouter([
  {
    element: <Root />,
    children: [
      { path: '/', element: <Splash /> },
      { path: '/welcome', element: <Onboarding /> },
      {
        element: <Shell />,
        children: [
          { path: '/plans', element: <Home /> },
          { path: '/plans/new', element: <IdeaInput /> },
          { path: '/signin', element: <SignIn /> },
          { path: '/settings', element: <Settings /> },
        ],
      },
      {
        path: '/plans/:id',
        element: <PlanLayout />,
        children: [
          { path: 'idea', element: <IdeaForPlan /> },
          { path: 'consent', element: <Consent /> },
          { path: 'floor', element: <TeamFloor /> },
          { path: 'agents/:agent', element: <AgentView /> },
          { path: 'review', element: <ApprovalGate /> },
          { path: 'sources/:claimId', element: <SourceInspector /> },
          { path: 'assumptions', element: <AssumptionEditor /> },
          { path: 'report', element: <Report /> },
          { path: 'download', element: <DownloadSuccess /> },
          { path: '*', element: <Navigate to="floor" replace /> },
        ],
      },
      { path: '/lab/design-system', element: <DesignSystem /> },
      { path: '/lab/:screen', element: <Lab /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

export default function App() {
  return (
    <SessionProvider>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </SessionProvider>
  );
}
