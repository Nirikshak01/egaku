import { useCallback, useEffect, useState } from 'react';
import type { AppRoute } from './components/EditorialNavbar';
import { DocsPage } from './pages/DocsPage';
import { GalleryPage } from './pages/GalleryPage';
import { LandingPage } from './pages/LandingPage';
import { SelfTestPage } from './pages/SelfTestPage';
import { StudioPage } from './pages/StudioPage';

type InternalRoute = AppRoute | '/dev/selftest';

function parseRouteFromLocation(): { route: InternalRoute; presetId: string | null } {
  if (typeof window === 'undefined') {
    return { route: '/', presetId: null };
  }
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);
  const presetId = params.get('preset');

  if (path === '/dev/selftest') {
    return { route: '/dev/selftest', presetId: null };
  }
  if (path === '/studio') {
    return { route: '/studio', presetId };
  }
  if (path === '/gallery') {
    return { route: '/gallery', presetId: null };
  }
  if (path === '/docs') {
    return { route: '/docs', presetId: null };
  }
  return { route: '/', presetId: null };
}

export default function App() {
  const initial = parseRouteFromLocation();
  const [route, setRoute] = useState<InternalRoute>(initial.route);
  const [studioPresetId, setStudioPresetId] = useState<string | null>(initial.presetId);
  const [studioMountKey, setStudioMountKey] = useState<number>(0);

  useEffect(() => {
    const handlePopState = () => {
      const next = parseRouteFromLocation();
      setRoute(next.route);
      if (next.presetId !== undefined) {
        setStudioPresetId(next.presetId);
        setStudioMountKey((k) => k + 1);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute, anchorId?: string) => {
    if (typeof window !== 'undefined') {
      const targetUrl = anchorId && nextRoute === '/' ? `/#${anchorId}` : nextRoute;
      if (window.location.pathname + window.location.hash !== targetUrl) {
        window.history.pushState({}, '', targetUrl);
      }
    }
    setRoute(nextRoute);

    if (anchorId && nextRoute === '/') {
      window.setTimeout(() => {
        const el = document.getElementById(anchorId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    } else if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleOpenPresetInStudio = useCallback((presetId: string) => {
    setStudioPresetId(presetId);
    setStudioMountKey((k) => k + 1);
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', `/studio?preset=${encodeURIComponent(presetId)}`);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    setRoute('/studio');
  }, []);

  if (route === '/dev/selftest') {
    return <SelfTestPage onNavigateStudio={() => navigate('/studio')} />;
  }

  if (route === '/studio') {
    return (
      <StudioPage
        key={`studio-${studioMountKey}`}
        initialPresetId={studioPresetId}
        onBackToLanding={() => navigate('/')}
      />
    );
  }

  if (route === '/gallery') {
    return (
      <GalleryPage
        onNavigate={navigate}
        onOpenPresetInStudio={handleOpenPresetInStudio}
      />
    );
  }

  if (route === '/docs') {
    return <DocsPage onNavigate={navigate} />;
  }

  return <LandingPage onNavigate={navigate} />;
}
