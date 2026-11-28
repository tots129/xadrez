// 🛡️ Clubes: grupos de jogadores. Cada pessoa participa de 1 clube.
// Quando membros de clubes DIFERENTES jogam uma partida online valendo ELO, o clube de quem
// ganhou leva 2 pontos (empate: 1 para cada) no "Duelo de clubes" da semana.
import express from 'express';
import { q, bancoAtivo } from './db.js';
import { lerCookie, usuarioDaSessao } from './contas.js';

const ICONES = ['🛡️', '⚔️', '🐉', '🦁', '🦅', '🐺', '🔥', '⚡', '👑', '♞', '♜', '🌟', '🏰', '🎯', '🌊', '🍀'];
const NOME_VALIDO = /^[\p{L}\p{N} _'-]{3,30}$/u;

// Semana atual (segunda-feira, horário de Brasília) no formato AAAA-MM-DD
export function semanaAtual(agora = new Date()) {
  const br = new Date(agora.getTime() - 3 * 3600_000);
  const dia = (br.getUTCDay() + 6) % 7; // segunda = 0
  br.setUTCDate(br.getUTCDate() - dia);
  return br.toISOString().slice(0, 10);
}

// Chamado quando termina uma partida online valendo ELO
export async function registrarDuelo(brancoId, pretoId, vencedor) {
  if (!bancoAtivo() || !brancoId || !pretoId) return;
  const m = await q('SELECT usuario_id, clube_id FROM clube_membros WHERE usuario_id = ANY($1)', [[brancoId, pretoId]]);
  const clube = Object.fromEntries(m.map((x) => [x.usuario_id, x.clube_id]));
  const cb = clube[brancoId];
  const cp = clube[pretoId];
  if (!cb || !cp || cb === cp) return; // só vale entre clubes diferentes
  const semana = semanaAtual();
  const pontos = (cl, cor) => (vencedor == null ? 1 : vencedor === cor ? 2 : 0);
  for (const [cl, cor] of [[cb, 'w'], [cp, 'b']]) {
    await q(
      `INSERT INTO clube_duelos (clube_id, semana, pontos, jogos) VALUES ($1, $2, $3, 1)
       ON CONFLICT (clube_id, semana) DO UPDATE SET pontos = clube_duelos.pontos + EXCLUDED.pontos, jogos = clube_duelos.jogos + 1`,
      [cl, semana, pontos(cl, cor)]
    );
  }
}

export async function clubeDe(usuarioId) {
  if (!usuarioId || !bancoAtivo()) return null;
  const [c] = await q(
    `SELECT c.id, c.nome, c.tag, c.icone FROM clube_membros m JOIN clubes c ON c.id = m.clube_id WHERE m.usuario_id = $1`, [usuarioId]);
  return c || null;
}

export function rotasClubes() {
  const r = express.Router();
  r.use(express.json({ limit: '10kb' }));
  for (const metodo of ['get', 'post']) {
    const original = r[metodo].bind(r);
    r[metodo] = (caminho, ...fns) => original(caminho, ...fns.map((f) => (req, res, next) => Promise.resolve(f(req, res, next)).catch(next)));
  }
  r.use(async (req, res, next) => {
    if (!bancoAtivo()) return res.status(503).json({ erro: 'Precisa do banco de dados.' });
    if (req.method === 'POST' && !req.is('application/json')) return res.status(415).json({ erro: 'Formato inválido.' });
    req.usuario = await usuarioDaSessao(lerCookie(req.headers.cookie));
    next();
  });
  const precisaLogin = (req, res, next) => (req.usuario ? next() : res.status(401).json({ erro: 'Entre na sua conta primeiro.' }));

  // Lista de clubes com força (média de ELO dos 5 melhores) e pontos da semana
  r.get('/', async (req, res) => {
    const semana = semanaAtual();
    const clubes = await q(
      `SELECT c.id, c.nome, c.tag, c.icone, c.descricao,
              (SELECT count(*)::int FROM clube_membros m WHERE m.clube_id = c.id) AS membros,
              (SELECT coalesce(round(avg(e))::int, 0) FROM (SELECT u.elo AS e FROM clube_membros m JOIN usuarios u ON u.id = m.usuario_id
                 WHERE m.clube_id = c.id ORDER BY u.elo DESC LIMIT 5) t) AS forca,
              coalesce(d.pontos, 0) AS pontos_semana, coalesce(d.jogos, 0) AS jogos_semana
       FROM clubes c LEFT JOIN clube_duelos d ON d.clube_id = c.id AND d.semana = $1
       ORDER BY pontos_semana DESC, forca DESC, membros DESC LIMIT 50`, [semana]);
    const meu = req.usuario ? await clubeDe(req.usuario.id) : null;
    // Campeões das semanas passadas
    const campeoes = await q(
      `SELECT DISTINCT ON (d.semana) d.semana, c.nome, c.icone, d.pontos FROM clube_duelos d JOIN clubes c ON c.id = d.clube_id
       WHERE d.semana < $1 ORDER BY d.semana DESC, d.pontos DESC LIMIT 8`, [semana]);
    res.json({ clubes, meu, semana, campeoes, icones: ICONES });
  });

  r.get('/:id', async (req, res) => {
    const id = Number(req.params.id) || 0;
    const [c] = await q('SELECT id, nome, tag, icone, descricao, dono, criado_em FROM clubes WHERE id = $1', [id]);
    if (!c) return res.status(404).json({ erro: 'Clube não encontrado.' });
    const membros = await q(
      `SELECT u.id, u.nome, u.avatar, round(u.elo)::int AS elo, m.entrou_em FROM clube_membros m JOIN usuarios u ON u.id = m.usuario_id
       WHERE m.clube_id = $1 ORDER BY u.elo DESC`, [id]);
    const meu = req.usuario ? await clubeDe(req.usuario.id) : null;
    res.json({ ...c, membros, souDono: req.usuario?.id === c.dono, souMembro: meu?.id === c.id, tenhoClube: !!meu, euId: req.usuario?.id || null });
  });

  r.post('/', precisaLogin, async (req, res) => {
    if (await clubeDe(req.usuario.id)) return res.status(400).json({ erro: 'Você já está num clube. Saia dele para criar outro.' });
    const nome = String(req.body?.nome || '').trim().replace(/\s+/g, ' ');
    if (!NOME_VALIDO.test(nome)) return res.status(400).json({ erro: 'O nome do clube precisa ter de 3 a 30 letras ou números.' });
    const tag = String(req.body?.tag || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{2,5}$/.test(tag)) return res.status(400).json({ erro: 'A sigla precisa ter de 2 a 5 letras ou números (ex.: REIS).' });
    const icone = ICONES.includes(req.body?.icone) ? req.body.icone : '🛡️';
    const descricao = String(req.body?.descricao || '').trim().slice(0, 200) || null;
    const [ja] = await q('SELECT 1 FROM clubes WHERE lower(nome) = lower($1) OR tag = $2', [nome, tag]);
    if (ja) return res.status(400).json({ erro: 'Já existe um clube com esse nome ou sigla.' });
    const [c] = await q('INSERT INTO clubes (nome, tag, icone, descricao, dono) VALUES ($1, $2, $3, $4, $5) RETURNING id', [nome, tag, icone, descricao, req.usuario.id]);
    await q('INSERT INTO clube_membros (clube_id, usuario_id) VALUES ($1, $2)', [c.id, req.usuario.id]);
    res.json({ ok: true, id: c.id, texto: `${icone} Clube "${nome}" criado! Chame seus amigos para entrar.` });
  });

  r.post('/:id/entrar', precisaLogin, async (req, res) => {
    const id = Number(req.params.id) || 0;
    if (await clubeDe(req.usuario.id)) return res.status(400).json({ erro: 'Você já está num clube. Saia dele primeiro.' });
    const [c] = await q('SELECT nome, icone FROM clubes WHERE id = $1', [id]);
    if (!c) return res.status(404).json({ erro: 'Clube não encontrado.' });
    const [{ n }] = await q('SELECT count(*)::int AS n FROM clube_membros WHERE clube_id = $1', [id]);
    if (n >= 50) return res.status(400).json({ erro: 'Esse clube está cheio (50 membros).' });
    await q('INSERT INTO clube_membros (clube_id, usuario_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [id, req.usuario.id]);
    res.json({ ok: true, texto: `Você entrou no clube ${c.icone} ${c.nome}!` });
  });

  r.post('/:id/sair', precisaLogin, async (req, res) => {
    const id = Number(req.params.id) || 0;
    const [c] = await q('SELECT dono FROM clubes WHERE id = $1', [id]);
    if (!c) return res.status(404).json({ erro: 'Clube não encontrado.' });
    await q('DELETE FROM clube_membros WHERE clube_id = $1 AND usuario_id = $2', [id, req.usuario.id]);
    const [{ n }] = await q('SELECT count(*)::int AS n FROM clube_membros WHERE clube_id = $1', [id]);
    if (!n) {
      await q('DELETE FROM clubes WHERE id = $1', [id]); // ficou vazio: o clube acaba
      return res.json({ ok: true, texto: 'Você saiu e o clube, que ficou vazio, foi fechado.' });
    }
    if (c.dono === req.usuario.id) {
      // O dono saiu: o membro mais antigo vira dono
      await q(`UPDATE clubes SET dono = (SELECT usuario_id FROM clube_membros WHERE clube_id = $1 ORDER BY entrou_em LIMIT 1) WHERE id = $1`, [id]);
    }
    res.json({ ok: true, texto: 'Você saiu do clube.' });
  });

  // O dono tira alguém do clube
  r.post('/:id/remover', precisaLogin, async (req, res) => {
    const id = Number(req.params.id) || 0;
    const [c] = await q('SELECT dono FROM clubes WHERE id = $1', [id]);
    if (!c || c.dono !== req.usuario.id) return res.status(403).json({ erro: 'Só o dono do clube pode fazer isso.' });
    const alvo = Number(req.body?.usuario) || 0;
    if (alvo === req.usuario.id) return res.status(400).json({ erro: 'Para sair, use o botão Sair.' });
    await q('DELETE FROM clube_membros WHERE clube_id = $1 AND usuario_id = $2', [id, alvo]);
    res.json({ ok: true, texto: 'Membro removido do clube.' });
  });

  r.post('/:id/editar', precisaLogin, async (req, res) => {
    const id = Number(req.params.id) || 0;
    const [c] = await q('SELECT dono FROM clubes WHERE id = $1', [id]);
    if (!c || c.dono !== req.usuario.id) return res.status(403).json({ erro: 'Só o dono do clube pode fazer isso.' });
    const icone = ICONES.includes(req.body?.icone) ? req.body.icone : null;
    const descricao = String(req.body?.descricao || '').trim().slice(0, 200) || null;
    await q('UPDATE clubes SET descricao = $2, icone = coalesce($3, icone) WHERE id = $1', [id, descricao, icone]);
    res.json({ ok: true, texto: 'Clube atualizado.' });
  });

  r.use((erro, req, res, next) => {
    console.error('Erro nos clubes:', erro.message);
    res.status(500).json({ erro: 'Algo deu errado no servidor. Tente de novo.' });
  });
  return r;
}
