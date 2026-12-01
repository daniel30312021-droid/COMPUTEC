import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { api } from '../services/api.js';
import PageTransition from '../components/PageTransition.jsx';
import Campo from '../components/Campo.jsx';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [erro, setErro] = useState('');
  const [msg, setMsg] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setErro('');
    setMsg('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setErro('E-mail inválido.');
    setEnviando(true);
    try {
      const d = await api.post('/auth/forgot-password', { email: email.trim() });
      setMsg(d.mensagem);
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <PageTransition className="auth">
      <div className="auth__fundo" />
      <div className="auth__card">
        <img className="auth__logo" src="/logo-computec.png" alt="COMPUTEC" />
        <h1 className="auth__titulo">Recuperar senha</h1>
        <p className="auth__texto">Informe seu e-mail e enviaremos um link para criar uma nova senha.</p>
        <form onSubmit={enviar} noValidate>
          <Campo id="email" rotulo="E-mail" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} erro={erro} />
          {msg && <p className="aviso aviso--ok" role="status">{msg}</p>}
          <motion.button className="btn btn--primario" type="submit" disabled={enviando} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            {enviando ? 'Enviando…' : 'Enviar link'}
          </motion.button>
        </form>
        <div className="auth__links"><Link to="/login">Voltar para o login</Link></div>
      </div>
    </PageTransition>
  );
}