import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import FlowCanvasPage from './pages/FlowCanvasPage';
import FlowPlayPage from './pages/FlowPlayPage';
import FlowsPage from './pages/FlowsPage';
import RequestsPage from './pages/RequestsPage';
import ScreenDetailPage from './pages/ScreenDetailPage';
import ScreensPage from './pages/ScreensPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<ScreensPage />} />
          <Route path="screens/:screenId" element={<ScreenDetailPage />} />
          <Route path="flows" element={<FlowsPage />} />
          <Route path="flows/:flowId" element={<FlowCanvasPage />} />
          <Route path="flows/:flowId/play" element={<FlowPlayPage />} />
          <Route path="requests" element={<RequestsPage />} />
          <Route path="*" element={<p className="font-sans text-14 text-on-canvas-muted">Page not found</p>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
