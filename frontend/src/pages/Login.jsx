import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.jsx';
import PageTransition from '../components/PageTransition.jsx';
import Campo from '../components/Campo.jsx';

const emailValido = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

function validar(modo, f) {
  const e = {};
  if (modo === 'cadastro' && f.nome.trim().length < 3) e.nome = 'Informe o nome completo.';
  if (!emailValido(f.email.trim())) e.email = 'E-mail inválido.';
  if (modo === 'cadastro') {
    if (f.senha.length < 8) e.senha = 'A senha deve ter pelo menos 8 caracteres.';
    else if (!/[A-Za-z]/.test(f.senha) || !/\d/.test(f.senha)) e.senha = 'Use letras e números.';
    if (f.confirmar !== f.senha) e.confirmar = 'As senhas não coincidem.';
  } else if (!f.senha) {
    e.senha = 'Informe a senha.';
  }
  return e;
}

export default function Login() {
  const { user, login, cadastrar } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [modo, setModo] = useState('login');
  const [form, setForm] = useState({ nome: '', email: '', senha: '', confirmar: '' });
  const [erros, setErros] = useState({});
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (user) {
    return (
      <Navigate
        to={user.perfil === 'admin' ? '/admin' : '/'}
        replace
      />
    );
  }

  const mudar = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }));

  const alternar = () => {
    setModo((m) => (m === 'login' ? 'cadastro' : 'login'));
    setErros({});
    setAviso('');
  };

  const enviar = async (e) => {
    e.preventDefault();
    setAviso('');
    const ev = validar(modo, form);
    setErros(ev);
    if (Object.keys(ev).length) return;

    setEnviando(true);
    try {
      let resultado;
      if (modo === 'login') {
        resultado = await login(form.email.trim(), form.senha);
      } else {
        resultado = await cadastrar(
          form.nome.trim(),
          form.email.trim(),
          form.senha
        );
      }

      const perfil = resultado.usuario.perfil;
      const destinoFinal = location.state?.from?.pathname || (perfil === 'admin' ? '/admin' : '/');
      navigate(destinoFinal, { replace: true });
    } catch (err) {
      setErros(err.campos || {});
      setAviso(err.message);
    } finally {
      setEnviando(false);
    }
  };

  const animCampo = {
    initial: { height: 0, opacity: 0 },
    animate: { height: 'auto', opacity: 1 },
    exit: { height: 0, opacity: 0 },
    style: { overflow: 'hidden', padding: '0 2px' },
  };

  return (
    <PageTransition className="auth">
      <div className="auth__fundo" />
      <motion.div className="auth__card" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4 }}>
        <img className="auth__logo" src="/logo-computec.png" alt="COMPUTEC — Manutenção de computadores" />
        <h1 className="auth__titulo">{modo === 'login' ? 'Acesse sua conta' : 'Criar conta'}</h1>

        <form onSubmit={enviar} noValidate>
          <AnimatePresence initial={false}>
            {modo === 'cadastro' && (
              <motion.div key="nome" {...animCampo}>
                <Campo id="nome" rotulo="Nome completo" autoComplete="name" value={form.nome} onChange={mudar('nome')} erro={erros.nome} />
              </motion.div>
            )}
          </AnimatePresence>

          <Campo id="email" rotulo="E-mail" type="email" autoComplete="email" value={form.email} onChange={mudar('email')} erro={erros.email} />
          <Campo id="senha" rotulo="Senha" type="password" autoComplete={modo === 'login' ? 'current-password' : 'new-password'} value={form.senha} onChange={mudar('senha')} erro={erros.senha} />

          <AnimatePresence initial={false}>
            {modo === 'cadastro' && (
              <motion.div key="confirmar" {...animCampo}>
                <Campo id="confirmar" rotulo="Confirmar senha" type="password" autoComplete="new-password" value={form.confirmar} onChange={mudar('confirmar')} erro={erros.confirmar} />
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {aviso && (
              <motion.p className="aviso aviso--erro" role="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                {aviso}
              </motion.p>
            )}
          </AnimatePresence>

          <motion.button className="btn btn--primario" type="submit" disabled={enviando} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            {enviando ? 'Aguarde…' : modo === 'login' ? 'Entrar' : 'Criar conta'}
          </motion.button>
        </form>

        <div className="auth__links">
          {modo === 'login' && <Link to="/esqueci-senha">Esqueci minha senha</Link>}
          <button type="button" className="link" onClick={alternar}>
            {modo === 'login' ? 'Não tem conta? Cadastre-se' : 'Já tenho conta. Entrar'}
          </button>
        </div>
      </motion.div>
    </PageTransition>
  );
}
