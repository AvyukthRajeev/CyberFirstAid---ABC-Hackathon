import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import Home from './pages/Home';
import GoldenHour from './pages/GoldenHour';
import PanicMode from './pages/PanicMode';
import ScamXRay from './pages/ScamXRay';
import BlastRadius from './pages/BlastRadius';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <AppShell>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/golden-hour" element={<GoldenHour />} />
        <Route path="/panic" element={<PanicMode />} />
        <Route path="/scam-xray" element={<ScamXRay />} />
        <Route path="/blast-radius" element={<BlastRadius />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}
