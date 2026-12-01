// =====================================================================
// DADOS DA EMPRESA — edite aqui. Deixe vazio ('') o que ainda não tiver:
// os botões e informações vazios simplesmente não aparecem no site.
// =====================================================================
export const empresa = {
  nome: 'COMPUTEC',
  slogan: 'Manutenção de computadores',

  quemSomos: [
    'A COMPUTEC é especializada em manutenção de computadores. Cuidamos de notebooks e computadores de mesa para que eles voltem a funcionar bem.',
    'Aqui você abre solicitações de suporte, agenda um horário e acompanha cada atendimento pelo site, com número de protocolo.',
  ],

  // WhatsApp: somente números, com código do país e DDD. Exemplo: 5538999999999
  whatsapp: '5538999573709',
  // Instagram: link completo do perfil. Exemplo: https://www.instagram.com/seuperfil
  instagram: 'https://www.instagram.com/computec.tech?utm_source=ig_web_button_share_sheet&fqnt=ZDNlZDc0MzIxNw==',

  email: '',
  telefone: '',
  endereco: '',
  horarioAtendimento: '',
};

export const diferenciais = [
  { icone: 'suporte', titulo: 'Atendimento com protocolo', texto: 'Cada solicitação recebe um número de protocolo para você acompanhar.' },
  { icone: 'calendario', titulo: 'Agendamento online', texto: 'Escolha o dia e o horário disponíveis direto pelo site.' },
  { icone: 'relogio', titulo: 'Acompanhamento em tempo real', texto: 'Veja o andamento dos seus atendimentos sempre que quiser.' },
  { icone: 'escudo', titulo: 'Seus dados protegidos', texto: 'Cada cliente enxerga somente as próprias informações.' },
];

export const linkWhatsApp = (mensagem = 'Olá! Vim pelo site da COMPUTEC.') =>
  empresa.whatsapp ? `https://wa.me/${empresa.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(mensagem)}` : '';