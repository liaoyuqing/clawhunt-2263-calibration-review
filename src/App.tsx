import { useMemo } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { RunListPage } from './pages/RunListPage';
import { RunDetailPage } from './pages/RunDetailPage';
import { RunReportPage } from './pages/RunReportPage';
import { resolveAccount } from './services/session';

export function App() {
  const account = useMemo(
    () => resolveAccount(typeof window === 'undefined' ? '' : window.location.search, typeof window === 'undefined' ? undefined : window.localStorage),
    [],
  );

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/calibration/runs" replace />} />
        <Route path="/calibration/runs" element={<RunListPage account={account} />} />
        <Route path="/calibration/runs/:id" element={<RunDetailPage account={account} />} />
        <Route path="/calibration/runs/:id/report" element={<RunReportPage account={account} />} />
        <Route path="*" element={<Navigate to="/calibration/runs" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

