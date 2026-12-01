import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { api } from '../services/api.js';
import PageTransition from '../components/PageTransition.jsx';
import Campo from '../components/Campo.jsx';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const [senha, setSenha] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [erros, setErros] = useState({});
  const [aviso, setAviso] = useState('');
  const [ok, setOk] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setAviso('');
    const ev = {};
    if (senha.length < 8) ev.senha = 'A senha deve ter pelo menos 8 caracteres.';
    else if (!/[A-Za-z]/.test(senha) || !/\d/.test(senha)) ev.senha = 'Use letras e números.';
    if (confirmar !== senha) ev.confirmar = 'As senhas não coincidem.';
    setErros(ev);
    if (Object.keys(ev).length) return;

    setEnviando(true);
    try {
      await api.post('/auth/reset-password', { token, senha });
      setOk(true);
      setTimeout(() => navigate('/login', { replace: true }), 2000);
    } catch (err) {
      setAviso(err.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <PageTransition className="auth">
      <div className="auth__fundo" />
      <div className="auth__card">
        <img className="auth__logo" src="/logo-computec.png" alt="COMPUTEC" />
        <h1 className="auth__titulo">Nova senha</h1>
        {!token ? (
          <p className="aviso aviso--erro">Link inválido. Solicite a recuperação novamente.</p>
        ) : (
          <form onSubmit={enviar} noValidate>
            <Campo id="senha" rotulo="Nova senha" type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} erro={erros.senha} />
            <Campo id="confirmar" rotulo="Confirmar nova senha" type="password" autoComplete="new-password" value={confirmar} onChange={(e) => setConfirmar(e.target.value)} erro={erros.confirmar} />
            {aviso && <p className="aviso aviso--erro" role="alert">{aviso}</p>}
            {ok && <p className="aviso aviso--ok" role="status">Senha redefinida! Redirecionando para o login…</p>}
            <motion.button className="btn btn--primario" type="submit" disabled={enviando || ok} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              {enviando ? 'Salvando…' : 'Redefinir senha'}
            </motion.button>
          </form>
        )}
        <div className="auth__links"><Link to="/login">Voltar para o login</Link></div>
      </div>
    </PageTransition>
  );
}