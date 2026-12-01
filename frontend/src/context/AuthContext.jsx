import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [carregando, setCarregando] = useState(true);

  // Ao abrir o site, pergunta ao back-end se já existe sessão válida
  useEffect(() => {
    api
      .get('/auth/me')
      .then((d) => setUser(d.usuario))
      .catch(() => setUser(null))
      .finally(() => setCarregando(false));
  }, []);

  const login = useCallback(async (email, senha) => {
    const d = await api.post('/auth/login', { email, senha });
    setUser(d.usuario);
    return d;
  }, []);

  const cadastrar = useCallback(async (nome, email, senha) => {
    const d = await api.post('/auth/register', { nome, email, senha });
    setUser(d.usuario);
    return d;
  }, []);

  const sair = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
    }
  }, []);

  // Recarrega os dados do usuário (ex.: depois de editar o perfil)
  const recarregar = useCallback(async () => {
    try {
      const d = await api.get('/auth/me');
      setUser(d.usuario);
    } catch {
      /* mantém o estado atual */
    }
  }, []);

  const valor = useMemo(
    () => ({ user, carregando, login, cadastrar, sair, recarregar }),
    [user, carregando, login, cadastrar, sair, recarregar]
  );
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);