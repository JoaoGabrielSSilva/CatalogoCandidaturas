
import './App.css';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate
} from 'react-router-dom';
import TelaLogin from './pages/telaLogin';
import TelaCadastro from './pages/telaCadastro';
import DashboardPrincipal from './pages/dashboardPrincipal';
import { AuthProvider, useAuth } from './contexts/AuthContext';


function AppRoutes() {
  const { isAuthenticated } = useAuth();
  return (
    <Routes>
      <Route
        path="/"
        element={
          isAuthenticated ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <TelaLogin />
          )
        }
      />
      <Route path="/cadastro" element={<TelaCadastro />} />
      <Route
        path="/dashboard"
        element={
          isAuthenticated ? <DashboardPrincipal /> : <Navigate to="/" replace />
        }
      />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}

export default App
