// Banco de dados (Postgres no Neon).
// O endereço do banco vem da variável de ambiente DATABASE_URL, configurada no Render.
// Sem DATABASE_URL (rodando no seu computador), usa um banco de teste em memória, se estiver instalado.

let executar = null;
export let tipoBanco = 'nenhum';

if (process.env.DATABASE_URL) {
  const { default: pg } = await import('pg');
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
  pool.on('error', (e) => console.error('Erro no banco:', e.message));
  executar = (texto, params) => pool.query(texto, params);
  tipoBanco = 'postgres';
} else if (process.env.RENDER) {
  // No Render sem DATABASE_URL: não inventa um banco temporário (as contas sumiriam)
  console.warn('DATABASE_URL não configurada no Render: contas desativadas.');
} else {
  try {
    const { PGlite } = await import('@electric-sql/pglite');
    const db = new PGlite();
    executar = (texto, params) => db.query(texto, params);
    tipoBanco = 'teste (memória)';
  } catch {
    console.warn('Sem DATABASE_URL: contas desativadas.');
  }
}

export const bancoAtivo = () => executar !== null;

export async function q(texto, params = []) {
  if (!executar) throw new Error('Banco de dados não configurado');
  const r = await executar(texto, params);
  return r.rows;
}

const ESQUEMA = [
  `CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    nome TEXT NOT NULL,
    senha_hash TEXT NOT NULL,
    elo REAL NOT NULL DEFAULT 1200,
    vitorias INT NOT NULL DEFAULT 0,
    derrotas INT NOT NULL DEFAULT 0,
    empates INT NOT NULL DEFAULT 0,
    bot_vitorias INT NOT NULL DEFAULT 0,
    bot_derrotas INT NOT NULL DEFAULT 0,
    bot_empates INT NOT NULL DEFAULT 0,
    problemas INT[] NOT NULL DEFAULT '{}',
    tema TEXT,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS usuarios_nome_idx ON usuarios (lower(nome))`,
  `ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS email TEXT`,
  `ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS bloqueado BOOLEAN NOT NULL DEFAULT false`,
  `ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS ultimo_login TIMESTAMPTZ`,
  `CREATE UNIQUE INDEX IF NOT EXISTS usuarios_email_idx ON usuarios (lower(email))`,
  // Todo mundo começa com 0 de ELO
  `ALTER TABLE usuarios ALTER COLUMN elo SET DEFAULT 0`,
  `CREATE TABLE IF NOT EXISTS denuncias (
    id SERIAL PRIMARY KEY,
    denunciante_id INT REFERENCES usuarios(id) ON DELETE SET NULL,
    denunciante_nome TEXT NOT NULL,
    denunciado_id INT REFERENCES usuarios(id) ON DELETE SET NULL,
    denunciado_nome TEXT NOT NULL,
    mensagem TEXT NOT NULL,
    motivo TEXT NOT NULL,
    detalhes TEXT,
    sala TEXT,
    estado TEXT NOT NULL DEFAULT 'aberta',
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    resolvido_em TIMESTAMPTZ
  )`,
  `CREATE TABLE IF NOT EXISTS logins (
    id SERIAL PRIMARY KEY,
    usuario_id INT REFERENCES usuarios(id) ON DELETE SET NULL,
    email TEXT,
    sucesso BOOLEAN NOT NULL,
    tipo TEXT NOT NULL,
    ip TEXT,
    navegador TEXT,
    quando TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS sessoes (
    token TEXT PRIMARY KEY,
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    expira_em TIMESTAMPTZ NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS amizades (
    de INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    para INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    aceita BOOLEAN NOT NULL DEFAULT false,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (de, para)
  )`,
  `CREATE TABLE IF NOT EXISTS partidas (
    id SERIAL PRIMARY KEY,
    branco INT REFERENCES usuarios(id) ON DELETE SET NULL,
    preto INT REFERENCES usuarios(id) ON DELETE SET NULL,
    branco_nome TEXT NOT NULL,
    preto_nome TEXT NOT NULL,
    vencedor TEXT,
    motivo TEXT NOT NULL,
    lances INT NOT NULL,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  // Lances da partida (para o replay), separados por espaço: "e4 e5 Nf3 ..."
  `ALTER TABLE partidas ADD COLUMN IF NOT EXISTS historico TEXT`,
  // Vitórias seguidas (para conquistas)
  `ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS sequencia INT NOT NULL DEFAULT 0`,
  // Problema do dia: último dia resolvido e quantos dias seguidos
  `ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS problema_dia_data DATE`,
  `ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS problema_dia_seq INT NOT NULL DEFAULT 0`,
  // Como o ELO mudou ao longo do tempo (gráfico e ranking do mês)
  `CREATE TABLE IF NOT EXISTS elo_historico (
    id SERIAL PRIMARY KEY,
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    elo INT NOT NULL,
    delta INT NOT NULL,
    partida_id INT REFERENCES partidas(id) ON DELETE SET NULL,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS elo_historico_usuario_idx ON elo_historico (usuario_id, criado_em)`,
  `CREATE TABLE IF NOT EXISTS conquistas (
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    codigo TEXT NOT NULL,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (usuario_id, codigo)
  )`,
  // Segurança e moderação
  `ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS email_confirmado BOOLEAN NOT NULL DEFAULT false`,
  `ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS chat_bloqueado BOOLEAN NOT NULL DEFAULT false`,
  `ALTER TABLE denuncias ADD COLUMN IF NOT EXISTS denunciado_ip TEXT`,
  `CREATE TABLE IF NOT EXISTS tokens_email (
    token_hash TEXT PRIMARY KEY,
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    tipo TEXT NOT NULL,
    expira_em TIMESTAMPTZ NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS ips_banidos (
    ip TEXT PRIMARY KEY,
    motivo TEXT,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  // Avatar escolhido pelo jogador (um emoji da lista)
  `ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS avatar TEXT`,
  // Mensagens privadas entre amigos
  `CREATE TABLE IF NOT EXISTS mensagens (
    id SERIAL PRIMARY KEY,
    de INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    para INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    texto TEXT NOT NULL,
    lida BOOLEAN NOT NULL DEFAULT false,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS mensagens_conversa_idx ON mensagens (least(de, para), greatest(de, para), criado_em)`,
  // Torneios eliminatórios
  `CREATE TABLE IF NOT EXISTS torneios (
    id SERIAL PRIMARY KEY,
    nome TEXT NOT NULL,
    minutos INT NOT NULL DEFAULT 5,
    incremento INT NOT NULL DEFAULT 0,
    maximo INT NOT NULL DEFAULT 8,
    estado TEXT NOT NULL DEFAULT 'inscricoes',
    vencedor_id INT REFERENCES usuarios(id) ON DELETE SET NULL,
    vencedor_nome TEXT,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS torneio_jogadores (
    torneio_id INT NOT NULL REFERENCES torneios(id) ON DELETE CASCADE,
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    nome TEXT NOT NULL,
    PRIMARY KEY (torneio_id, usuario_id)
  )`,
  `CREATE TABLE IF NOT EXISTS torneio_partidas (
    id SERIAL PRIMARY KEY,
    torneio_id INT NOT NULL REFERENCES torneios(id) ON DELETE CASCADE,
    rodada INT NOT NULL,
    posicao INT NOT NULL,
    branco_id INT, branco_nome TEXT,
    preto_id INT, preto_nome TEXT,
    vencedor_id INT, vencedor_nome TEXT,
    motivo TEXT,
    sala TEXT,
    estado TEXT NOT NULL DEFAULT 'aguardando',
    UNIQUE (torneio_id, rodada, posicao)
  )`,
  // Torneio editável: descrição e requisitos de ELO para se inscrever
  `ALTER TABLE torneios ADD COLUMN IF NOT EXISTS descricao TEXT`,
  `ALTER TABLE torneios ADD COLUMN IF NOT EXISTS elo_min INT`,
  `ALTER TABLE torneios ADD COLUMN IF NOT EXISTS elo_max INT`,
  // Torneios do tipo Arena, início marcado e torneio semanal automático
  `ALTER TABLE torneios ADD COLUMN IF NOT EXISTS tipo TEXT NOT NULL DEFAULT 'mata'`,
  `ALTER TABLE torneios ADD COLUMN IF NOT EXISTS duracao INT`,
  `ALTER TABLE torneios ADD COLUMN IF NOT EXISTS comeca_em TIMESTAMPTZ`,
  `ALTER TABLE torneios ADD COLUMN IF NOT EXISTS termina_em TIMESTAMPTZ`,
  `ALTER TABLE torneios ADD COLUMN IF NOT EXISTS automatico BOOLEAN NOT NULL DEFAULT false`,
  `ALTER TABLE torneio_jogadores ADD COLUMN IF NOT EXISTS pontos INT NOT NULL DEFAULT 0`,
  `ALTER TABLE torneio_jogadores ADD COLUMN IF NOT EXISTS jogos INT NOT NULL DEFAULT 0`,
  `ALTER TABLE torneio_jogadores ADD COLUMN IF NOT EXISTS vitorias INT NOT NULL DEFAULT 0`,
  `ALTER TABLE torneio_jogadores ADD COLUMN IF NOT EXISTS fogo INT NOT NULL DEFAULT 0`,
  `ALTER TABLE torneio_jogadores ADD COLUMN IF NOT EXISTS pausado BOOLEAN NOT NULL DEFAULT false`,
  // Configurações gerais do site (ex.: o aviso que aparece para todos)
  `CREATE TABLE IF NOT EXISTS config (chave TEXT PRIMARY KEY, valor TEXT)`,
  // Ritmo de cada partida (minutos do relógio; 0 = sem relógio) para estatísticas e ELO por ritmo
  `ALTER TABLE partidas ADD COLUMN IF NOT EXISTS minutos REAL`,
  // 🪙 Moedas, missões diárias, compras da loja e recordes do Puzzle Rush
  `ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS moedas INT NOT NULL DEFAULT 0`,
  `CREATE TABLE IF NOT EXISTS missoes (
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    dia DATE NOT NULL,
    codigo TEXT NOT NULL,
    progresso INT NOT NULL DEFAULT 0,
    resgatada BOOLEAN NOT NULL DEFAULT false,
    PRIMARY KEY (usuario_id, dia, codigo)
  )`,
  `CREATE TABLE IF NOT EXISTS compras (
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    item TEXT NOT NULL,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (usuario_id, item)
  )`,
  // ELO separado por ritmo (bullet 1–2 min, blitz 3–5 min, rápida 10+ min) e quantas partidas em cada
  `ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS elo_bullet REAL NOT NULL DEFAULT 0`,
  `ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS elo_blitz REAL NOT NULL DEFAULT 0`,
  `ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS elo_rapida REAL NOT NULL DEFAULT 0`,
  `ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS jogos_bullet INT NOT NULL DEFAULT 0`,
  `ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS jogos_blitz INT NOT NULL DEFAULT 0`,
  `ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS jogos_rapida INT NOT NULL DEFAULT 0`,
  // 📨 Partidas por correspondência (1 dia por lance)
  `CREATE TABLE IF NOT EXISTS corresp (
    id SERIAL PRIMARY KEY,
    branco INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    preto INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    branco_nome TEXT NOT NULL,
    preto_nome TEXT NOT NULL,
    convidado INT,
    historico TEXT NOT NULL DEFAULT '',
    estado TEXT NOT NULL DEFAULT 'convite',
    vencedor TEXT,
    motivo TEXT,
    prazo TIMESTAMPTZ,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  // 🛡️ Clubes, membros e pontos do duelo de clubes de cada semana
  `CREATE TABLE IF NOT EXISTS clubes (
    id SERIAL PRIMARY KEY,
    nome TEXT NOT NULL,
    tag TEXT NOT NULL,
    icone TEXT NOT NULL DEFAULT '🛡️',
    descricao TEXT,
    dono INT REFERENCES usuarios(id) ON DELETE SET NULL,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS clube_membros (
    clube_id INT NOT NULL REFERENCES clubes(id) ON DELETE CASCADE,
    usuario_id INT PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
    entrou_em TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS clube_duelos (
    clube_id INT NOT NULL REFERENCES clubes(id) ON DELETE CASCADE,
    semana DATE NOT NULL,
    pontos INT NOT NULL DEFAULT 0,
    jogos INT NOT NULL DEFAULT 0,
    PRIMARY KEY (clube_id, semana)
  )`,
  // 🕵️ Detector de trapaça: quem o admin já conferiu (não aparece de novo por um tempo)
  `CREATE TABLE IF NOT EXISTS trapaca_ok (
    usuario_id INT PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
    ate TIMESTAMPTZ NOT NULL
  )`,
  // ⭐ Partidas destacadas pelo admin (aparecem em "Partidas da semana")
  `ALTER TABLE partidas ADD COLUMN IF NOT EXISTS destaque BOOLEAN NOT NULL DEFAULT false`,
  // 🔔 Aparelhos que pediram notificação (Web Push)
  `CREATE TABLE IF NOT EXISTS push_inscricoes (
    endpoint TEXT PRIMARY KEY,
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS rush_recordes (
    usuario_id INT PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
    pontos INT NOT NULL,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  // Pódio de cada mês (temporada), guardado quando o mês acaba
  `CREATE TABLE IF NOT EXISTS temporada_premios (
    temporada TEXT NOT NULL,
    posicao INT NOT NULL,
    usuario_id INT REFERENCES usuarios(id) ON DELETE CASCADE,
    nome TEXT NOT NULL,
    pontos INT NOT NULL,
    PRIMARY KEY (temporada, posicao)
  )`,
];

// Mudanças que devem rodar UMA vez só (ficam anotadas na tabela "migracoes")
const MIGRACOES = [
  // Pedido do dono: todas as contas existentes voltam para 1700 de ELO (vitórias/derrotas continuam salvas)
  ['elo-1700-todas-as-contas', 'UPDATE usuarios SET elo = 1700'],
  // Depois o dono decidiu: ELO inicial é 0 (todas as contas existentes eram novas)
  ['elo-0-todas-as-contas', 'UPDATE usuarios SET elo = 0'],
];

export async function prepararBanco() {
  if (!executar) return;
  for (const comando of ESQUEMA) await q(comando);
  await q('CREATE TABLE IF NOT EXISTS migracoes (nome TEXT PRIMARY KEY, feita_em TIMESTAMPTZ NOT NULL DEFAULT now())');
  for (const [nome, comando] of MIGRACOES) {
    const feita = await q('SELECT 1 FROM migracoes WHERE nome = $1', [nome]);
    if (feita.length) continue;
    await q(comando);
    await q('INSERT INTO migracoes (nome) VALUES ($1)', [nome]);
    console.log(`Migração feita: ${nome}`);
  }
  await q('DELETE FROM sessoes WHERE expira_em < now()');
  await q("DELETE FROM logins WHERE quando < now() - interval '90 days'"); // guarda só 90 dias
  console.log(`Banco de dados pronto (${tipoBanco}).`);
}
