import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { DashboardLayout } from './layouts/DashboardLayout';
import { HomePage } from './pages/HomePage';
import { RoadmapPage } from './pages/RoadmapPage';
import { ModulePreviewPage } from './pages/ModulePreviewPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PLANNED_NAV_ITEMS } from './services/navigation';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/roadmap" element={<RoadmapPage />} />
          {PLANNED_NAV_ITEMS.map((item) => (
            <Route
              key={item.path}
              path={item.path}
              element={<ModulePreviewPage moduleItem={item} />}
            />
          ))}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
