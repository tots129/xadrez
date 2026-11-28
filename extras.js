// Recursos extras do site: aviso para todos, estatísticas de jogador e outros.
import express from 'express';
import { q, bancoAtivo } from './db.js';
import { lerCookie, usuarioDaSessao } from './contas.js';
import { nomeDaAbertura } from './aberturas.js';
import { minhasMissoes, resgatarMissao, avancarMissao, comprar, comprasDe, LOJA } from './missoes.js';

export async function lerConfig(chave) {
  if (!bancoAtivo()) return null;
  const [r] = await q('SELECT valor FROM config WHERE chave = $1', [chave]);
  return r ? r.valor : null;
}
export async function salvarConfig(chave, valor) {
  await q('INSERT INTO config (chave, valor) VALUES ($1, $2) ON CONFLICT (chave) DO UPDATE SET valor = EXCLUDED.valor', [chave, valor]);
}

// Ritmo pelo tempo do relógio
export function ritmoDe(minutos) {
  const m = Number(minutos) || 0;
  if (!m) return 'livre';
  if (m <= 2) return 'bullet';
  if (m <= 5) return 'blitz';
  return 'rapida';
}

export function rotasExtras({ io }) {
  const r = express.Router();
  r.use(express.json({ limit: '20kb' }));
  for (const metodo of ['get', 'post']) {
    const original = r[metodo].bind(r);
    r[metodo] = (caminho, ...fns) => original(caminho, ...fns.map((f) => (req, res, next) => Promise.resolve(f(req, res, next)).catch(next)));
  }
  // Quem está fazendo o pedido (sem obrigar a estar logado)
  const quem = async (req, res, next) => {
    if (!bancoAtivo()) return res.status(503).json({ erro: 'Precisa do banco de dados.' });
    if (req.method === 'POST' && !req.is('application/json')) return res.status(415).json({ erro: 'Formato inválido.' });
    req.usuario = await usuarioDaSessao(lerCookie(req.headers.cookie));
    next();
  };
  const soAdmin = (req, res, next) => (req.usuario?.admin ? next() : res.status(403).json({ erro: 'Acesso só para o administrador.' }));

  /* ---------- 📢 Aviso para todos ---------- */
  r.get('/aviso', async (req, res) => {
    if (!bancoAtivo()) return res.json({ texto: null });
    const v = await lerConfig('aviso');
    res.json(v ? JSON.parse(v) : { texto: null });
  });
  r.post('/admin/aviso', quem, soAdmin, async (req, res) => {
    const texto = String(req.body?.texto || '').trim().slice(0, 200);
    const aviso = texto ? { texto, id: Date.now() } : { texto: null };
    await salvarConfig('aviso', JSON.stringify(aviso));
    io.emit('aviso-geral', aviso);
    res.json({ ok: true, texto: texto ? 'Aviso publicado para todos! 📢' : 'Aviso removido.' });
  });

  /* ---------- 📊 Estatísticas de um jogador ---------- */
  r.get('/estatisticas/:nome', quem, async (req, res) => {
    const [u] = await q('SELECT id, nome FROM usuarios WHERE lower(nome) = lower($1)', [String(req.params.nome).slice(0, 16)]);
    if (!u) return res.status(404).json({ erro: 'Jogador não encontrado.' });
    const partidas = await q(
      `SELECT branco, preto, vencedor, lances, historico, minutos,
              extract(hour FROM criado_em AT TIME ZONE 'America/Sao_Paulo')::int AS hora
       FROM partidas WHERE (branco = $1 OR preto = $1) AND branco IS NOT NULL AND preto IS NOT NULL
       ORDER BY id DESC LIMIT 1000`,
      [u.id]
    );
    const vazio = () => ({ v: 0, e: 0, d: 0 });
    const porCor = { w: vazio(), b: vazio() };
    const porRitmo = { bullet: vazio(), blitz: vazio(), rapida: vazio(), livre: vazio() };
    const aberturas = {};
    const primeiroLance = {};
    const horas = {};
    let totalLances = 0;
    for (const p of partidas) {
      const cor = p.branco === u.id ? 'w' : 'b';
      const res3 = p.vencedor == null ? 'e' : p.vencedor === cor ? 'v' : 'd';
      porCor[cor][res3]++;
      if (p.minutos != null) porRitmo[ritmoDe(p.minutos)][res3]++; // partidas antigas não guardaram o relógio
      totalLances += p.lances;
      const h = String(p.historico || '').split(' ').filter(Boolean);
      const nome = nomeDaAbertura(h);
      if (nome) {
        const chave = `${nome}|${cor}`;
        aberturas[chave] = aberturas[chave] || { nome, cor, ...vazio() };
        aberturas[chave][res3]++;
      }
      if (cor === 'w' && h[0]) primeiroLance[h[0]] = (primeiroLance[h[0]] || 0) + 1;
      horas[p.hora] = horas[p.hora] || vazio();
      horas[p.hora][res3]++;
    }
    const total = (x) => x.v + x.e + x.d;
    // Melhor horário: o de maior % de vitórias, com pelo menos 3 partidas
    let melhorHora = null;
    for (const [hora, x] of Object.entries(horas)) {
      if (total(x) < 3) continue;
      const pct = x.v / total(x);
      if (!melhorHora || pct > melhorHora.pct) melhorHora = { hora: Number(hora), pct, partidas: total(x) };
    }
    res.json({
      nome: u.nome,
      total: partidas.length,
      mediaLances: partidas.length ? Math.round(totalLances / partidas.length / 2) : 0,
      porCor,
      porRitmo,
      aberturas: Object.values(aberturas).sort((a, b) => total(b) - total(a)).slice(0, 6),
      primeiroLance: Object.entries(primeiroLance).sort((a, b) => b[1] - a[1])[0]?.[0] || null,
      melhorHora,
    });
  });

  const precisaLogin = (req, res, next) => (req.usuario ? next() : res.status(401).json({ erro: 'Entre na sua conta primeiro.' }));

  /* ---------- 🎯 Missões diárias e 🛍️ loja ---------- */
  r.get('/missoes', quem, precisaLogin, async (req, res) => {
    const [u] = await q('SELECT moedas FROM usuarios WHERE id = $1', [req.usuario.id]);
    res.json({ missoes: await minhasMissoes(req.usuario.id), moedas: u.moedas });
  });
  r.post('/missoes/resgatar', quem, precisaLogin, async (req, res) => {
    const r2 = await resgatarMissao(req.usuario.id, String(req.body?.codigo || ''));
    res.status(r2.erro ? 400 : 200).json(r2);
  });
  // Terminou um treino de abertura (conta para a missão do dia)
  r.post('/missoes/abertura', quem, precisaLogin, async (req, res) => {
    await avancarMissao(req.usuario.id, 'abertura');
    res.json({ ok: true });
  });
  r.get('/loja', quem, async (req, res) => {
    const tenho = await comprasDe(req.usuario?.id);
    const [u] = req.usuario ? await q('SELECT moedas FROM usuarios WHERE id = $1', [req.usuario.id]) : [null];
    res.json({ moedas: u?.moedas ?? null, itens: Object.entries(LOJA).map(([id, it]) => ({ id, ...it, tenho: tenho.includes(id) })) });
  });
  r.post('/loja/comprar', quem, precisaLogin, async (req, res) => {
    const r2 = await comprar(req.usuario.id, String(req.body?.item || ''));
    res.status(r2.erro ? 400 : 200).json(r2);
  });

  /* ---------- ⚡ Puzzle Rush ---------- */
  r.post('/rush', quem, precisaLogin, async (req, res) => {
    const pontos = Math.max(0, Math.min(200, Math.floor(Number(req.body?.pontos) || 0)));
    const [antes] = await q('SELECT pontos FROM rush_recordes WHERE usuario_id = $1', [req.usuario.id]);
    if (!antes || pontos > antes.pontos) {
      await q(`INSERT INTO rush_recordes (usuario_id, pontos) VALUES ($1, $2)
               ON CONFLICT (usuario_id) DO UPDATE SET pontos = EXCLUDED.pontos, criado_em = now()`, [req.usuario.id, pontos]);
    }
    await avancarMissao(req.usuario.id, 'rush', pontos);
    res.json({ recorde: Math.max(pontos, antes?.pontos || 0), novoRecorde: !antes || pontos > antes.pontos });
  });
  r.get('/rush/ranking', quem, async (req, res) => {
    const top = await q(
      `SELECT u.nome, u.avatar, r.pontos FROM rush_recordes r JOIN usuarios u ON u.id = r.usuario_id
       WHERE NOT u.bloqueado ORDER BY r.pontos DESC, r.criado_em LIMIT 20`
    );
    const [meu] = req.usuario ? await q('SELECT pontos FROM rush_recordes WHERE usuario_id = $1', [req.usuario.id]) : [null];
    res.json({ top, meu: meu?.pontos ?? null });
  });

  r.use((erro, req, res, next) => {
    console.error('Erro nos extras:', erro.message);
    res.status(500).json({ erro: 'Algo deu errado no servidor. Tente de novo.' });
  });
  return r;
}
