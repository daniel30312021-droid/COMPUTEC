import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// Proteção de tela (UX). A segurança real está no back-end: toda API privada valida a sessão.
export default function ProtectedRoute({ children, roles }) {
  const { user, carregando } = useAuth();
  const location = useLocation();

  if (carregando) return <div className="carregando"><span className="spinner" /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (roles && !roles.includes(user.perfil)) return <Navigate to="/" replace />;
  return children;
}