import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../context/AuthContext.jsx';
import useServicos from '../hooks/useServicos.js';
import Icone from '../components/Icones.jsx';
import { diferenciais, empresa, linkWhatsApp } from '../config/empresa.js';

const revelar = {
  initial: { opacity: 0, y: 30 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.6 },
};

export default function Home() {
  const { user } = useAuth();
  const reduzir = useReducedMotion();
  const { servicos, carregando } = useServicos();
  const whats = linkWhatsApp();
  const temContato = empresa.email || empresa.telefone || empresa.endereco || empresa.horarioAtendimento || whats || empresa.instagram;

  return (
    <main>
      {/* ---------- Abertura com vídeo ---------- */}
      <section className="hero">
        {reduzir ? (
          <img className="hero__fundo" src="/fundo-poster.jpg" alt="" />
        ) : (
          <video className="hero__fundo" src="/fundo-computec.mp4" poster="/fundo-poster.jpg" autoPlay muted loop playsInline preload="auto" aria-hidden="true" />
        )}
        <div className="hero__veu" />
        <motion.div className="hero__texto" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.3 }}>
          <h1>Olá, {user.nome.split(' ')[0]}!</h1>
          <p className="hero__sub">Bem-vindo à {empresa.nome}</p>
          <div className="hero__botoes">
            <Link to="/atendimentos" className="btn btn--primario btn--auto"><Icone nome="suporte" tamanho={18} /> Central de Atendimentos</Link>
            <Link to="/agendamentos" className="btn btn--contorno btn--auto"><Icone nome="calendario" tamanho={18} /> Agendar horário</Link>
          </div>
        </motion.div>
      </section>

      {/* ---------- Quem somos ---------- */}
      <section className="secao" id="quem-somos">
        <motion.div className="secao__miolo" {...revelar}>
          <h2 className="secao__titulo">Quem somos</h2>
          {empresa.quemSomos.map((t, i) => <p key={i} className="secao__texto">{t}</p>)}
        </motion.div>
      </section>

      {/* ---------- Serviços ---------- */}
      <section className="secao secao--alt" id="servicos">
        <div className="secao__miolo">
          <motion.h2 className="secao__titulo" {...revelar}>Nossos serviços</motion.h2>
          {carregando ? (
            <div className="carregando carregando--pequeno"><span className="spinner" /></div>
          ) : servicos.length === 0 ? (
            <p className="secao__texto">Os serviços serão exibidos aqui.</p>
          ) : (
            <div className="grade-cards">
              {servicos.map((s, i) => (
                <motion.article key={s.id} className="card-servico" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.45, delay: (i % 3) * 0.08 }} whileHover={{ y: -6 }}>
                  <span className="card-servico__icone"><Icone nome="ferramenta" tamanho={24} /></span>
                  <h3>{s.nome}</h3>
                  {s.descricao && <p>{s.descricao}</p>}
                </motion.article>
              ))}
            </div>
          )}
          <motion.div className="secao__cta" {...revelar}>
            <Link to="/agendamentos" className="btn btn--primario btn--auto">Agendar um serviço</Link>
          </motion.div>
        </div>
      </section>

      {/* ---------- Diferenciais ---------- */}
      <section className="secao" id="diferenciais">
        <div className="secao__miolo">
          <motion.h2 className="secao__titulo" {...revelar}>Por que a {empresa.nome}</motion.h2>
          <div className="grade-cards grade-cards--4">
            {diferenciais.map((d, i) => (
              <motion.article key={d.titulo} className="card-dif" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.45, delay: i * 0.08 }}>
                <span className="card-servico__icone"><Icone nome={d.icone} tamanho={24} /></span>
                <h3>{d.titulo}</h3>
                <p>{d.texto}</p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Contato ---------- */}
      <section className="secao secao--alt" id="contato">
        <motion.div className="secao__miolo" {...revelar}>
          <h2 className="secao__titulo">Contato</h2>
          {temContato ? (
            <>
              <ul className="contato__lista">
                {empresa.telefone && <li><Icone nome="telefone" /> {empresa.telefone}</li>}
                {empresa.email && <li><Icone nome="mail" /> {empresa.email}</li>}
                {empresa.endereco && <li><Icone nome="pin" /> {empresa.endereco}</li>}
                {empresa.horarioAtendimento && <li><Icone nome="relogio" /> {empresa.horarioAtendimento}</li>}
              </ul>
              <div className="contato__redes">
                {whats && <a className="btn btn--whats btn--auto" href={whats} target="_blank" rel="noopener noreferrer"><Icone nome="whatsapp" /> WhatsApp</a>}
                {empresa.instagram && <a className="btn btn--insta btn--auto" href={empresa.instagram} target="_blank" rel="noopener noreferrer"><Icone nome="instagram" /> Instagram</a>}
              </div>
            </>
          ) : (
            <p className="secao__texto">
              Use a <Link to="/atendimentos">Central de Atendimentos</Link> ou <Link to="/agendamentos">agende um horário</Link> para falar com a gente.
              {import.meta.env.DEV && <small className="nota-dev"> (Dev: preencha WhatsApp, Instagram e demais contatos em src/config/empresa.js.)</small>}
            </p>
          )}
        </motion.div>
      </section>
    </main>
  );
}