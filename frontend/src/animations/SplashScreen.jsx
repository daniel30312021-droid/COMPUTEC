import { useEffect, useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';

const SLOGAN = import.meta.env.VITE_SLOGAN || '';

// Pseudo-aleatório determinístico (as partículas não mudam a cada render)
const rnd = (i, n) => {
  const x = Math.sin(i * 97.13 + n * 57.7) * 10000;
  return x - Math.floor(x);
};

export default function SplashScreen({ onDone }) {
  const reduzir = useReducedMotion();
  const duracaoMs = reduzir ? 1200 : 3300;

  useEffect(() => {
    const t = setTimeout(onDone, duracaoMs);
    return () => clearTimeout(t);
  }, [onDone, duracaoMs]);

  const pontos = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        left: rnd(i, 1) * 100,
        top: rnd(i, 2) * 100,
        tamanho: 2 + rnd(i, 3) * 4,
        atraso: rnd(i, 4) * 1.6,
        duracao: 2 + rnd(i, 5) * 2,
      })),
    []
  );

  return (
    <motion.div
      className="splash"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      role="status"
      aria-label="Carregando COMPUTEC"
    >
      <div className="splash__grid" />

      {/* Pontos de luz */}
      {pontos.map((p, i) => (
        <motion.span
          key={i}
          className="splash__ponto"
          style={{ left: `${p.left}%`, top: `${p.top}%`, width: p.tamanho, height: p.tamanho }}
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: [0, 0.9, 0.2, 0.9], scale: [0, 1, 0.7, 1], y: [0, -14, 0] }}
          transition={{ duration: p.duracao, delay: p.atraso, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}

      <div className="splash__centro">
        {/* Logo com zoom + brilho tecnológico ao redor */}
        <motion.div
          className="splash__logo-wrap"
          initial={{ scale: 0.55, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.1, delay: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <motion.div
            className="splash__glow"
            animate={{ opacity: [0.25, 0.65, 0.25], scale: [1, 1.12, 1] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
          />
          <motion.div
            className="splash__logo-box"
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay: 1.8 }}
          >
            <img className="splash__logo" src="/logo-computec.png" alt="COMPUTEC" />
            {/* Brilho percorrendo a logomarca */}
            <motion.div
              className="splash__brilho"
              initial={{ x: '-130%' }}
              animate={{ x: '130%' }}
              transition={{ duration: 1.2, delay: 1.7, ease: 'easeInOut' }}
            />
          </motion.div>
        </motion.div>

        {/* Slogan (configurável em VITE_SLOGAN) */}
        {SLOGAN && (
          <motion.p
            className="splash__slogan"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 2.2 }}
          >
            {SLOGAN}
          </motion.p>
        )}

        {/* Barra de carregamento */}
        <div className="splash__barra">
          <motion.div
            className="splash__barra-preench"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: (duracaoMs - 300) / 1000, ease: 'easeInOut' }}
          />
        </div>
      </div>
    </motion.div>
  );
}