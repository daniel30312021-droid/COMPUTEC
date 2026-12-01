import { AnimatePresence, motion } from 'motion/react';
import { useLocation, useOutlet } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import { empresa } from '../config/empresa.js';

export default function Layout() {
  const { pathname } = useLocation();
  const outlet = useOutlet();
  return (
    <>
      <Navbar />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
        >
          {outlet}
        </motion.div>
      </AnimatePresence>
      <footer className="rodape">
        <img src="/icone-computec.png" alt="" />
        <span>© {new Date().getFullYear()} {empresa.nome} — {empresa.slogan}</span>
      </footer>
    </>
  );
}