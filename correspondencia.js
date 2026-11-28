// 📨 Partidas por correspondência: cada jogador tem até 1 dia para fazer o lance.
// Fica tudo guardado no banco, então dá para jogar com calma, sem estar online ao mesmo tempo.
// Só entre amigos. Vale ELO (como uma partida online "sem relógio").
import express from 'express';
import { Chess } from 'chess.js';
import { q, bancoAtivo } from './db.js';
import { lerCookie, usuarioDaSessao, saoAmigos, registrarPartida } from './contas.js';

const PRAZO_HORAS = 24;
const MAX_ATIVAS = 10; // partidas ao mesmo tempo por jogador

function jogoDe(p) {
  const g = new Chess();
  for (const san of String(p.historico || '').split(' ').filter(Boolean)) g.move(san);
  return g;
}

export function rotasCorrespondencia({ avisar }) {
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
    if (!req.usuario) return res.status(401).json({ erro: 'Entre na sua conta primeiro.' });
    next();
  });

  // A partida, se eu faço parte dela
  async function minha(req, res) {
    const [p] = await q('SELECT * FROM corresp WHERE id = $1 AND (branco = $2 OR preto = $2)', [Number(req.params.id) || 0, req.usuario.id]);
    if (!p) res.status(404).json({ erro: 'Partida não encontrada.' });
    return p;
  }
  const oponenteDe = (p, eu) => (p.branco === eu ? p.preto : p.branco);
  const resumo = (p, eu) => {
    const g = jogoDe(p);
    const minhaCor = p.branco === eu ? 'w' : 'b';
    return {
      id: p.id, estado: p.estado, minhaCor,
      oponente: minhaCor === 'w' ? p.preto_nome : p.branco_nome,
      branco_nome: p.branco_nome, preto_nome: p.preto_nome,
      historico: String(p.historico || '').split(' ').filter(Boolean),
      minhaVez: p.estado === 'andamento' && g.turn() === minhaCor,
      prazo: p.prazo, vencedor: p.vencedor, motivo: p.motivo,
      convidadoSouEu: p.estado === 'convite' && p.convidado === eu,
      atualizado_em: p.atualizado_em,
    };
  };

  async function terminar(p, vencedor, motivo) {
    const [fim] = await q(
      "UPDATE corresp SET estado = 'terminada', vencedor = $2, motivo = $3, atualizado_em = now() WHERE id = $1 AND estado = 'andamento' RETURNING *",
      [p.id, vencedor, motivo]
    );
    if (!fim) return;
    const historico = String(fim.historico || '').split(' ').filter(Boolean);
    await registrarPartida({
      branco: { usuarioId: fim.branco, nome: fim.branco_nome },
      preto: { usuarioId: fim.preto, nome: fim.preto_nome },
      vencedor, motivo, lances: historico.length, historico, minutos: 0,
    });
    for (const id of [fim.branco, fim.preto]) avisar(id, 'corresp', { id: fim.id, texto: '📨 Uma partida por correspondência terminou.' });
  }

  r.get('/', async (req, res) => {
    const eu = req.usuario.id;
    const lista = await q(
      `SELECT * FROM corresp WHERE (branco = $1 OR preto = $1)
         AND (estado <> 'terminada' OR atualizado_em > now() - interval '7 days')
       ORDER BY (estado = 'terminada'), atualizado_em DESC LIMIT 30`, [eu]);
    res.json(lista.map((p) => resumo(p, eu)));
  });

  r.get('/:id', async (req, res) => {
    const p = await minha(req, res);
    if (p) res.json(resumo(p, req.usuario.id));
  });

  r.post('/desafiar', async (req, res) => {
    const eu = req.usuario;
    const [amigo] = await q('SELECT id, nome FROM usuarios WHERE lower(nome) = lower($1)', [String(req.body?.nome || '').slice(0, 16)]);
    if (!amigo || amigo.id === eu.id) return res.status(404).json({ erro: 'Jogador não encontrado.' });
    if (!(await saoAmigos(eu.id, amigo.id))) return res.status(400).json({ erro: 'Só dá para desafiar amigos.' });
    const [{ n }] = await q("SELECT count(*)::int AS n FROM corresp WHERE (branco = $1 OR preto = $1) AND estado <> 'terminada'", [eu.id]);
    if (n >= MAX_ATIVAS) return res.status(400).json({ erro: `Você já tem ${MAX_ATIVAS} partidas por correspondência abertas.` });
    const euBranco = Math.random() < 0.5;
    const [w, b] = euBranco ? [eu, amigo] : [amigo, eu];
    const [p] = await q(
      `INSERT INTO corresp (branco, preto, branco_nome, preto_nome, convidado) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [w.id, b.id, w.nome, b.nome, amigo.id]
    );
    avisar(amigo.id, 'corresp', { id: p.id, texto: `📨 ${eu.nome} te desafiou para uma partida por correspondência! Veja em 👤 Minha conta.` });
    res.json({ ok: true, id: p.id, texto: `Desafio enviado para ${amigo.nome}! 📨 Você joga de ${euBranco ? 'brancas' : 'pretas'}.` });
  });

  r.post('/:id/aceitar', async (req, res) => {
    const [p] = await q(
      `UPDATE corresp SET estado = 'andamento', prazo = now() + make_interval(hours => $3), atualizado_em = now()
       WHERE id = $1 AND convidado = $2 AND estado = 'convite' RETURNING *`,
      [Number(req.params.id) || 0, req.usuario.id, PRAZO_HORAS]);
    if (!p) return res.status(400).json({ erro: 'Convite não encontrado.' });
    avisar(oponenteDe(p, req.usuario.id), 'corresp', { id: p.id, texto: `📨 ${req.usuario.nome} aceitou sua partida por correspondência!` });
    res.json({ ok: true, texto: 'Partida aceita! As brancas começam. Cada um tem 1 dia por lance.' });
  });

  r.post('/:id/recusar', async (req, res) => {
    const p = await minha(req, res);
    if (!p) return;
    if (p.estado !== 'convite') return res.status(400).json({ erro: 'Essa partida já começou.' });
    await q('DELETE FROM corresp WHERE id = $1', [p.id]);
    avisar(oponenteDe(p, req.usuario.id), 'corresp', { id: p.id, texto: '📨 O convite de partida por correspondência foi recusado.' });
    res.json({ ok: true, texto: 'Convite recusado.' });
  });

  r.post('/:id/lance', async (req, res) => {
    const p = await minha(req, res);
    if (!p) return;
    if (p.estado !== 'andamento') return res.status(400).json({ erro: 'Essa partida não está em andamento.' });
    const g = jogoDe(p);
    const minhaCor = p.branco === req.usuario.id ? 'w' : 'b';
    if (g.turn() !== minhaCor) return res.status(400).json({ erro: 'Não é a sua vez.' });
    let m;
    try { m = g.move({ from: String(req.body?.from), to: String(req.body?.to), promotion: req.body?.promotion ? String(req.body.promotion) : undefined }); } catch { m = null; }
    if (!m) return res.status(400).json({ erro: 'Lance inválido.' });
    const historico = g.history().join(' ');
    // Só grava se ninguém jogou no meio tempo (evita lance duplicado)
    const [ok] = await q(
      `UPDATE corresp SET historico = $2, prazo = now() + make_interval(hours => $4), atualizado_em = now()
       WHERE id = $1 AND historico = $3 AND estado = 'andamento' RETURNING *`,
      [p.id, historico, p.historico, PRAZO_HORAS]);
    if (!ok) return res.status(409).json({ erro: 'A partida mudou. Recarregue.' });
    if (g.isGameOver()) {
      const vencedor = g.isCheckmate() ? minhaCor : null;
      const motivo = g.isCheckmate() ? 'mate' : g.isStalemate() ? 'afogamento' : g.isThreefoldRepetition() ? 'repeticao' : g.isInsufficientMaterial() ? 'material' : 'empate';
      await terminar(ok, vencedor, motivo);
    } else {
      avisar(oponenteDe(p, req.usuario.id), 'corresp', { id: p.id, vez: true, texto: `📨 ${req.usuario.nome} jogou ${m.san}. Sua vez na partida por correspondência!` });
    }
    const [atual] = await q('SELECT * FROM corresp WHERE id = $1', [p.id]);
    res.json(resumo(atual, req.usuario.id));
  });

  r.post('/:id/desistir', async (req, res) => {
    const p = await minha(req, res);
    if (!p) return;
    if (p.estado === 'convite') {
      await q('DELETE FROM corresp WHERE id = $1', [p.id]);
      return res.json({ ok: true, texto: 'Desafio cancelado.' });
    }
    await terminar(p, p.branco === req.usuario.id ? 'b' : 'w', 'desistencia');
    res.json({ ok: true, texto: 'Você desistiu da partida.' });
  });

  r.use((erro, req, res, next) => {
    console.error('Erro na correspondência:', erro.message);
    res.status(500).json({ erro: 'Algo deu errado no servidor. Tente de novo.' });
  });

  // ⏰ Prazo estourado: quem estava na vez perde por tempo (confere a cada 10 minutos)
  async function conferirPrazos() {
    if (!bancoAtivo()) return;
    try {
      for (const p of await q("SELECT * FROM corresp WHERE estado = 'andamento' AND prazo < now()")) {
        const vez = jogoDe(p).turn();
        await terminar(p, vez === 'w' ? 'b' : 'w', 'tempo');
      }
    } catch (e) {
      console.error('Erro nos prazos da correspondência:', e.message);
    }
  }
  setInterval(conferirPrazos, 10 * 60_000).unref?.();
  setTimeout(conferirPrazos, 30_000).unref?.();

  return { rotas: r, conferirPrazos };
}
