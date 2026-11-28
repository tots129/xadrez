// 🎯 Missões diárias e 🪙 moedas.
// Todo dia (horário de Brasília) sorteia 3 missões, as mesmas para todo mundo.
// Completar uma missão libera moedas para resgatar; moedas compram temas e avatares na loja.
import { q, bancoAtivo } from './db.js';

export const MISSOES = {
  vencer_online: { nome: 'Vença 2 partidas online', icone: '⚔️', meta: 2, moedas: 30 },
  jogar_online: { nome: 'Jogue 3 partidas online', icone: '🌐', meta: 3, moedas: 20 },
  vencer_bot: { nome: 'Vença o bot no nível 3 ou mais', icone: '🤖', meta: 1, moedas: 15 },
  problemas: { nome: 'Resolva 3 problemas', icone: '🧩', meta: 3, moedas: 15 },
  problema_dia: { nome: 'Resolva o problema do dia', icone: '📅', meta: 1, moedas: 10 },
  rush: { nome: 'Faça 10 pontos no Puzzle Rush', icone: '⚡', meta: 10, moedas: 20, maximo: true },
  abertura: { nome: 'Complete 1 treino de abertura', icone: '📖', meta: 1, moedas: 15 },
};

// 🛍️ Loja: o que dá para comprar com moedas
export const LOJA = {
  'tema:galaxia': { nome: 'Tabuleiro Galáxia', tipo: 'tema', valor: 'galaxia', preco: 150, icone: '🌌' },
  'tema:lava': { nome: 'Tabuleiro Lava', tipo: 'tema', valor: 'lava', preco: 150, icone: '🌋' },
  'tema:ouro': { nome: 'Tabuleiro de Ouro', tipo: 'tema', valor: 'ouro', preco: 250, icone: '🏆' },
  'tema:arcoiris': { nome: 'Tabuleiro Arco-íris', tipo: 'tema', valor: 'arcoiris', preco: 200, icone: '🌈' },
  'pecas:cristal': { nome: 'Peças de Cristal', tipo: 'pecas', valor: 'cristal', preco: 150, icone: '💎' },
  'pecas:fogo': { nome: 'Peças de Fogo e Gelo', tipo: 'pecas', valor: 'fogo', preco: 200, icone: '🔥' },
  'pecas:fantasma': { nome: 'Peças Fantasma', tipo: 'pecas', valor: 'fantasma', preco: 120, icone: '👻' },
  'avatar:🐉': { nome: 'Avatar Dragão', tipo: 'avatar', valor: '🐉', preco: 60, icone: '🐉' },
  'avatar:🦖': { nome: 'Avatar T-Rex', tipo: 'avatar', valor: '🦖', preco: 60, icone: '🦖' },
  'avatar:🧞': { nome: 'Avatar Gênio', tipo: 'avatar', valor: '🧞', preco: 60, icone: '🧞' },
  'avatar:👾': { nome: 'Avatar Alien', tipo: 'avatar', valor: '👾', preco: 60, icone: '👾' },
  'avatar:🦩': { nome: 'Avatar Flamingo', tipo: 'avatar', valor: '🦩', preco: 60, icone: '🦩' },
  'avatar:🐳': { nome: 'Avatar Baleia', tipo: 'avatar', valor: '🐳', preco: 60, icone: '🐳' },
  'avatar:🪐': { nome: 'Avatar Planeta', tipo: 'avatar', valor: '🪐', preco: 80, icone: '🪐' },
  'avatar:🏆': { nome: 'Avatar Troféu', tipo: 'avatar', valor: '🏆', preco: 100, icone: '🏆' },
};

export const hojeBrasil = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());

// As 3 missões de um dia (sorteio fixo pela data)
export function missoesDoDia(dia = hojeBrasil()) {
  let semente = 0;
  for (const ch of dia) semente = (semente * 31 + ch.charCodeAt(0)) >>> 0;
  const codigos = Object.keys(MISSOES);
  const escolhidas = [];
  while (escolhidas.length < 3) {
    semente = (semente * 1103515245 + 12345) >>> 0;
    const c = codigos[semente % codigos.length];
    if (!escolhidas.includes(c)) escolhidas.push(c);
  }
  return escolhidas;
}

let avisar = () => {};
export function definirAvisoDeMissao(fn) { avisar = fn; }

// Soma progresso numa missão de hoje (ou guarda o máximo, no caso do Rush)
export async function avancarMissao(usuarioId, codigo, quanto = 1) {
  if (!usuarioId || !bancoAtivo() || !MISSOES[codigo] || quanto <= 0) return;
  const dia = hojeBrasil();
  if (!missoesDoDia(dia).includes(codigo)) return;
  const m = MISSOES[codigo];
  const [antes] = await q('SELECT progresso FROM missoes WHERE usuario_id = $1 AND dia = $2 AND codigo = $3', [usuarioId, dia, codigo]);
  const [depois] = await q(
    `INSERT INTO missoes (usuario_id, dia, codigo, progresso) VALUES ($1, $2, $3, $4)
     ON CONFLICT (usuario_id, dia, codigo) DO UPDATE SET progresso = ${m.maximo ? 'GREATEST(missoes.progresso, EXCLUDED.progresso)' : 'missoes.progresso + EXCLUDED.progresso'}
     RETURNING progresso`,
    [usuarioId, dia, codigo, quanto]
  );
  if ((antes?.progresso || 0) < m.meta && depois.progresso >= m.meta) {
    avisar(usuarioId, 'missao-completa', { nome: m.nome, icone: m.icone, moedas: m.moedas });
  }
}

// Missões de hoje de um usuário, com progresso
export async function minhasMissoes(usuarioId) {
  const dia = hojeBrasil();
  const linhas = await q('SELECT codigo, progresso, resgatada FROM missoes WHERE usuario_id = $1 AND dia = $2', [usuarioId, dia]);
  const por = Object.fromEntries(linhas.map((l) => [l.codigo, l]));
  return missoesDoDia(dia).map((codigo) => ({
    codigo, ...MISSOES[codigo],
    progresso: Math.min(MISSOES[codigo].meta, por[codigo]?.progresso || 0),
    resgatada: !!por[codigo]?.resgatada,
  }));
}

export async function resgatarMissao(usuarioId, codigo) {
  const dia = hojeBrasil();
  const m = MISSOES[codigo];
  if (!m || !missoesDoDia(dia).includes(codigo)) return { erro: 'Essa missão não é de hoje.' };
  const [r] = await q(
    `UPDATE missoes SET resgatada = true WHERE usuario_id = $1 AND dia = $2 AND codigo = $3 AND NOT resgatada AND progresso >= $4 RETURNING codigo`,
    [usuarioId, dia, codigo, m.meta]
  );
  if (!r) return { erro: 'Essa missão ainda não foi completada (ou já foi resgatada).' };
  const [u] = await q('UPDATE usuarios SET moedas = moedas + $2 WHERE id = $1 RETURNING moedas', [usuarioId, m.moedas]);
  return { ok: true, moedas: u.moedas, texto: `+${m.moedas} 🪙 moedas!` };
}

export async function comprar(usuarioId, item) {
  const it = LOJA[item];
  if (!it) return { erro: 'Item não encontrado.' };
  const [ja] = await q('SELECT 1 FROM compras WHERE usuario_id = $1 AND item = $2', [usuarioId, item]);
  if (ja) return { erro: 'Você já tem esse item.' };
  // Desconta só se tiver moedas suficientes (tudo numa linha só, sem brecha para gastar duas vezes)
  const [u] = await q('UPDATE usuarios SET moedas = moedas - $2 WHERE id = $1 AND moedas >= $2 RETURNING moedas', [usuarioId, it.preco]);
  if (!u) return { erro: `Moedas insuficientes. Esse item custa ${it.preco} 🪙.` };
  await q('INSERT INTO compras (usuario_id, item) VALUES ($1, $2) ON CONFLICT DO NOTHING', [usuarioId, item]);
  return { ok: true, moedas: u.moedas, texto: `${it.icone} ${it.nome} é seu! Já pode usar.` };
}

export async function comprasDe(usuarioId) {
  if (!usuarioId || !bancoAtivo()) return [];
  return (await q('SELECT item FROM compras WHERE usuario_id = $1', [usuarioId])).map((r) => r.item);
}
