import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { DashboardLayout } from './layouts/DashboardLayout';
import { AnomaliesPage } from './pages/AnomaliesPage';
import { AuthPage } from './pages/AuthPage';
import { CopilotPage } from './pages/CopilotPage';
import { HomePage } from './pages/HomePage';
import { ModulePreviewPage } from './pages/ModulePreviewPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ReconstructionPage } from './pages/ReconstructionPage';
import { ReplayPage } from './pages/ReplayPage';
import { PLANNED_NAV_ITEMS } from './services/navigation';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/reconstruction" element={<ReconstructionPage />} />
            <Route path="/replay" element={<ReplayPage />} />
            <Route path="/anomalies" element={<AnomaliesPage />} />
            <Route path="/chatbot" element={<CopilotPage />} />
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
    </AuthProvider>
  );
}
