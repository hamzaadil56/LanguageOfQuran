import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<p className="font-sans text-14 text-on-canvas-muted">Screens will appear here.</p>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
