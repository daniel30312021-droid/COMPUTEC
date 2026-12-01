import { AnimatePresence, motion } from 'motion/react';
import Icone from './Icones.jsx';

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const pad = (n) => String(n).padStart(2, '0');

export const isoHoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const variantes = {
  entra: (d) => ({ opacity: 0, x: d * 40 }),
  fica: { opacity: 1, x: 0 },
  sai: (d) => ({ opacity: 0, x: d * -40 }),
};

// mes: 0 a 11. disponiveis: Set de datas 'AAAA-MM-DD'
export default function Calendario({ ano, mes, disponiveis, selecionado, onSelecionar, onMudarMes, direcao = 1, carregando = false }) {
  const hoje = isoHoje();
  const primeiro = new Date(ano, mes, 1).getDay();
  const total = new Date(ano, mes + 1, 0).getDate();
  const celulas = [...Array(primeiro).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)];
  const noMesAtual = hoje.slice(0, 7) === `${ano}-${pad(mes + 1)}`;

  return (
    <div className="cal" aria-busy={carregando}>
      <div className="cal__topo">
        <button type="button" className="cal__nav" onClick={() => onMudarMes(-1)} disabled={noMesAtual} aria-label="Mês anterior">
          <Icone nome="esq" />
        </button>
        <strong>{MESES[mes]} {ano}</strong>
        <button type="button" className="cal__nav" onClick={() => onMudarMes(1)} aria-label="Próximo mês">
          <Icone nome="dir" />
        </button>
      </div>

      <div className="cal__semana" aria-hidden="true">
        {SEMANA.map((s, i) => <span key={i}>{s}</span>)}
      </div>

      <div className="cal__corpo">
        <AnimatePresence mode="wait" initial={false} custom={direcao}>
          <motion.div
            key={`${ano}-${mes}`}
            className="cal__grade"
            custom={direcao}
            variants={variantes}
            initial="entra"
            animate="fica"
            exit="sai"
            transition={{ duration: 0.2 }}
          >
            {celulas.map((dia, i) => {
              if (!dia) return <span key={`v${i}`} />;
              const iso = `${ano}-${pad(mes + 1)}-${pad(dia)}`;
              const livre = !carregando && iso >= hoje && disponiveis.has(iso);
              const sel = selecionado === iso;
              return (
                <motion.button
                  key={iso}
                  type="button"
                  disabled={!livre}
                  onClick={() => onSelecionar(iso)}
                  className={`cal__dia${livre ? ' cal__dia--livre' : ''}${sel ? ' cal__dia--sel' : ''}${iso === hoje ? ' cal__dia--hoje' : ''}`}
                  whileHover={livre ? { scale: 1.1 } : undefined}
                  whileTap={livre ? { scale: 0.94 } : undefined}
                  aria-pressed={sel}
                  aria-label={`${dia} de ${MESES[mes]}${livre ? '' : ' — indisponível'}`}
                >
                  {dia}
                </motion.button>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="cal__legenda">
        <span><i className="cal__ponto cal__ponto--livre" /> Disponível</span>
        <span><i className="cal__ponto cal__ponto--off" /> Indisponível</span>
      </div>
    </div>
  );
}