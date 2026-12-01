-- COMPUTEC — schema completo (MySQL 8+)
CREATE DATABASE IF NOT EXISTS computec CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE computec;

-- Perfis e permissões
CREATE TABLE perfis (
  id TINYINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  nome VARCHAR(30) NOT NULL UNIQUE,
  descricao VARCHAR(120)
) ENGINE=InnoDB;
INSERT INTO perfis (nome, descricao) VALUES
  ('cliente', 'Cliente comum'),
  ('tecnico', 'Técnico da COMPUTEC'),
  ('admin',   'Administrador');

-- Usuários (admin NUNCA é criado pelo cadastro público)
CREATE TABLE usuarios (
  id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  perfil_id TINYINT UNSIGNED NOT NULL DEFAULT 1,
  nome VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  telefone VARCHAR(20),
  senha_hash VARCHAR(255) NOT NULL,
  avatar_url VARCHAR(255),
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  token_recuperacao_hash CHAR(64),
  token_recuperacao_expira DATETIME,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (perfil_id) REFERENCES perfis(id)
) ENGINE=InnoDB;

-- Serviços (com duração, usada nos agendamentos)
CREATE TABLE servicos (
  id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  nome VARCHAR(120) NOT NULL UNIQUE,
  descricao VARCHAR(255),
  duracao_minutos SMALLINT UNSIGNED NOT NULL DEFAULT 60,
  ativo BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;
INSERT INTO servicos (nome, duracao_minutos) VALUES
  ('Formatação', 120), ('Instalação de programas', 60),
  ('Manutenção preventiva', 90), ('Limpeza de computadores', 60),
  ('Instalação de sistemas operacionais', 120),
  ('Montagem e configuração', 180), ('Suporte técnico', 60);

-- Central de Atendimentos (solicitações SEM horário)
CREATE TABLE solicitacoes (
  id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  protocolo VARCHAR(20) NOT NULL UNIQUE,
  usuario_id INT UNSIGNED NOT NULL,
  servico_id INT UNSIGNED NOT NULL,
  nome_cliente VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  telefone VARCHAR(20) NOT NULL,
  tipo_equipamento ENUM('notebook','desktop','outros') NOT NULL,
  descricao TEXT NOT NULL,
  status ENUM('pendente','em_andamento','concluido','cancelado') NOT NULL DEFAULT 'pendente',
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_sol_usuario (usuario_id), INDEX idx_sol_status (status),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  FOREIGN KEY (servico_id) REFERENCES servicos(id)
) ENGINE=InnoDB;

CREATE TABLE historico_solicitacoes (
  id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  solicitacao_id INT UNSIGNED NOT NULL,
  alterado_por INT UNSIGNED NOT NULL,
  status_anterior VARCHAR(20),
  status_novo VARCHAR(20) NOT NULL,
  observacao VARCHAR(255),
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (solicitacao_id) REFERENCES solicitacoes(id) ON DELETE CASCADE,
  FOREIGN KEY (alterado_por) REFERENCES usuarios(id)
) ENGINE=InnoDB;

-- Profissionais (técnicos)
CREATE TABLE profissionais (
  id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  usuario_id INT UNSIGNED NULL,
  nome VARCHAR(120) NOT NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Horário de funcionamento da empresa (0=domingo ... 6=sábado)
CREATE TABLE horarios_funcionamento (
  id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  dia_semana TINYINT UNSIGNED NOT NULL UNIQUE,
  aberto BOOLEAN NOT NULL DEFAULT FALSE,
  abertura TIME,
  encerramento TIME,
  intervalo_minutos SMALLINT UNSIGNED NOT NULL DEFAULT 30,
  CHECK (dia_semana BETWEEN 0 AND 6)
) ENGINE=InnoDB;
-- Todos os dias começam FECHADOS: o admin define a agenda real.
INSERT INTO horarios_funcionamento (dia_semana, aberto) VALUES (0,0),(1,0),(2,0),(3,0),(4,0),(5,0),(6,0);

-- Disponibilidade por técnico e dia da semana
CREATE TABLE disponibilidade (
  id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  profissional_id INT UNSIGNED NOT NULL,
  dia_semana TINYINT UNSIGNED NOT NULL,
  hora_inicio TIME NOT NULL,
  hora_fim TIME NOT NULL,
  UNIQUE KEY uq_disp (profissional_id, dia_semana, hora_inicio),
  FOREIGN KEY (profissional_id) REFERENCES profissionais(id) ON DELETE CASCADE,
  CHECK (hora_fim > hora_inicio)
) ENGINE=InnoDB;

-- Bloqueios de datas/horários (profissional_id NULL = vale para todos)
CREATE TABLE bloqueios_agenda (
  id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  profissional_id INT UNSIGNED NULL,
  data DATE NOT NULL,
  hora_inicio TIME NULL,
  hora_fim TIME NULL,
  motivo VARCHAR(160),
  criado_por INT UNSIGNED,
  INDEX idx_bloq (data),
  FOREIGN KEY (profissional_id) REFERENCES profissionais(id) ON DELETE CASCADE,
  FOREIGN KEY (criado_por) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Agendamentos (registros separados das solicitações)
CREATE TABLE agendamentos (
  id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  protocolo VARCHAR(20) NOT NULL UNIQUE,
  usuario_id INT UNSIGNED NOT NULL,
  profissional_id INT UNSIGNED NOT NULL,
  servico_id INT UNSIGNED NOT NULL,
  nome_cliente VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  telefone VARCHAR(20) NOT NULL,
  tipo_equipamento ENUM('notebook','desktop','outros') NOT NULL,
  descricao TEXT,
  data DATE NOT NULL,
  hora_inicio TIME NOT NULL,
  hora_fim TIME NOT NULL,
  status ENUM('aguardando_confirmacao','confirmado','em_andamento','concluido','cancelado')
    NOT NULL DEFAULT 'aguardando_confirmacao',
  solicitacao_cancelamento BOOLEAN NOT NULL DEFAULT FALSE,
  solicitacao_alteracao VARCHAR(255) NULL,
  slot_ativo TIME GENERATED ALWAYS AS (IF(status='cancelado', NULL, hora_inicio)) STORED,
  UNIQUE KEY uq_slot (profissional_id, data, slot_ativo),
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_ag_data (data), INDEX idx_ag_usuario (usuario_id), INDEX idx_ag_status (status),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  FOREIGN KEY (profissional_id) REFERENCES profissionais(id),
  FOREIGN KEY (servico_id) REFERENCES servicos(id),
  CHECK (hora_fim > hora_inicio)
) ENGINE=InnoDB;

CREATE TABLE historico_agendamentos (
  id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  agendamento_id INT UNSIGNED NOT NULL,
  alterado_por INT UNSIGNED NOT NULL,
  acao VARCHAR(40) NOT NULL,
  status_anterior VARCHAR(30),
  status_novo VARCHAR(30),
  data_anterior DATE, hora_anterior TIME,
  data_nova DATE, hora_nova TIME,
  observacao VARCHAR(255),
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (agendamento_id) REFERENCES agendamentos(id) ON DELETE CASCADE,
  FOREIGN KEY (alterado_por) REFERENCES usuarios(id)
) ENGINE=InnoDB;