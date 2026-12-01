import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.jsx';
import Icone from './Icones.jsx';

const ITENS = [
  { para: '/', rotulo: 'Início', icone: 'casa', fim: true },
  { para: '/atendimentos', rotulo: 'Central de Atendimentos', icone: 'suporte' },
  { para: '/agendamentos', rotulo: 'Agendamentos', icone: 'calendario' },
  { para: '/perfil', rotulo: 'Perfil', icone: 'usuario' },
];

export default function Navbar() {
  const { sair } = useAuth();
  const { pathname } = useLocation();
  const [aberto, setAberto] = useState(false);

  useEffect(() => setAberto(false), [pathname]);

  const classe = ({ isActive }) => `navbar__link${isActive ? ' navbar__link--ativo' : ''}`;

  return (
    <header className="navbar">
      <Link to="/" className="navbar__logo" aria-label="COMPUTEC — voltar para a tela inicial" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
        <motion.img src="/icone-computec.png" alt="COMPUTEC" whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }} />
      </Link>

      <nav className="navbar__menu" aria-label="Menu principal">
        {ITENS.map((i) => (
          <NavLink key={i.para} to={i.para} end={i.fim} className={classe}>
            <Icone nome={i.icone} tamanho={18} /> {i.rotulo}
          </NavLink>
        ))}
      </nav>

      <div className="navbar__acoes">
        <motion.button className="btn btn--contorno navbar__sair" onClick={sair} whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
          <Icone nome="sair" tamanho={16} /> Sair
        </motion.button>
        <button type="button" className="navbar__hamb" onClick={() => setAberto((v) => !v)} aria-label={aberto ? 'Fechar menu' : 'Abrir menu'} aria-expanded={aberto}>
          <Icone nome={aberto ? 'fechar' : 'menu'} tamanho={24} />
        </button>
      </div>

      <AnimatePresence>
        {aberto && (
          <motion.nav
            className="navbar__gaveta"
            aria-label="Menu móvel"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {ITENS.map((i) => (
              <NavLink key={i.para} to={i.para} end={i.fim} className={classe}>
                <Icone nome={i.icone} tamanho={20} /> {i.rotulo}
              </NavLink>
            ))}
            <button type="button" className="navbar__link navbar__link--botao" onClick={sair}>
              <Icone nome="sair" tamanho={20} /> Sair da conta
            </button>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}