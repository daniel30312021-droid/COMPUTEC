import { useCallback, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { Navigate, Route, Routes } from 'react-router-dom';
import SplashScreen from './animations/SplashScreen.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import Home from './pages/Home.jsx';
import Atendimentos from './pages/Atendimentos.jsx';
import Agendamentos from './pages/Agendamentos.jsx';
import Perfil from './pages/Perfil.jsx';
import Admin from './pages/Admin.jsx';

const CHAVE_SPLASH = 'computec_splash_vista';

export default function App() {
  const [splash, setSplash] = useState(() => !sessionStorage.getItem(CHAVE_SPLASH));
  const finalizarSplash = useCallback(() => {
    sessionStorage.setItem(CHAVE_SPLASH, '1');
    setSplash(false);
  }, []);

  return (
    <>
      <AnimatePresence>{splash && <SplashScreen key="splash" onDone={finalizarSplash} />}</AnimatePresence>

      {!splash && (
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/esqueci-senha" element={<ForgotPassword />} />
          <Route path="/redefinir-senha" element={<ResetPassword />} />
          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<Home />} />
            <Route path="/atendimentos" element={<Atendimentos />} />
            <Route path="/agendamentos" element={<Agendamentos />} />
            <Route path="/perfil" element={<Perfil />} />
            <Route path="/admin" element={<Admin />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}
    </>
  );
}
