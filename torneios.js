// Torneios. Dois tipos:
//  • Mata-mata: o servidor monta as partidas de cada rodada sozinho até sobrar um campeão
//    (com disputa de 3º lugar).
//  • Arena: dura um tempo fixo (ex.: 30 min). Quem termina uma partida já entra na próxima;
//    vitória = 2 pontos, empate = 1. Depois de 2 vitórias seguidas (🔥), cada resultado vale o dobro.
// Torneios podem começar sozinhos num horário marcado, e o admin pode ligar um torneio semanal automático.
import express from 'express';
import { q, bancoAtivo } from './db.js';
import { lerCookie, usuarioDaSessao, ehAdmin, darConquista } from './contas.js';

const ESPERA_JOGADOR_MS = 3 * 60_000; // mata-mata: quem não aparecer em 3 minutos perde por W.O.
const ESPERA_ARENA_MS = 60_000; // arena: 1 minuto (e quem não aparece fica pausado)
const FUSO_BRASIL_H = -3; // horário de Brasília (sem horário de verão)

export function iniciarTorneios({ io, salas, criarSala, apagarSala, avisar, presenca }) {
  const avisarTodos = (id) => io.emit('torneios-mudou', { id });
  const timers = new Map(); // partidaId -> timer de W.O.
  const ultimoOponente = new Map(); // `${torneio}:${usuario}` -> usuario (arena: evita revanche seguida)
  let ocupado = false; // o relógio dos torneios não roda duas vezes ao mesmo tempo

  /* ---------- Abrir a sala de uma partida de torneio ---------- */
  async function abrirPartida(p, torneio) {
    let fase;
    if (torneio.tipo === 'arena') fase = 'arena';
    else {
      const [{ n: primeira }] = await q('SELECT count(*)::int AS n FROM torneio_partidas WHERE torneio_id = $1 AND rodada = 1', [torneio.id]);
      const total = Math.round(Math.log2(primeira * 2));
      fase = p.rodada === total ? (p.posicao === 1 ? 'disputa de 3º lugar' : 'final')
        : p.rodada === total - 1 ? 'semifinal' : p.rodada === total - 2 ? 'quartas' : `rodada ${p.rodada}`;
    }
    const { codigo, sala } = criarSala(torneio.minutos, torneio.incremento);
    sala.reservado = { w: p.branco_id, b: p.preto_id };
    sala.torneio = { torneioId: torneio.id, partidaId: p.id, nome: torneio.nome, rodada: fase, arena: torneio.tipo === 'arena' };
    await q("UPDATE torneio_partidas SET sala = $2, estado = 'jogando' WHERE id = $1", [p.id, codigo]);
    const evento = torneio.tipo === 'arena' ? 'arena-partida' : 'torneio-partida';
    for (const [id, oponente] of [[p.branco_id, p.preto_nome], [p.preto_id, p.branco_nome]]) {
      avisar(id, evento, { torneio: torneio.nome, codigo, oponente, torneioId: torneio.id });
    }
    // Ninguém (ou só um) apareceu: W.O.
    clearTimeout(timers.get(p.id));
    timers.set(p.id, setTimeout(async () => {
      const s = salas.get(codigo);
      if (s && s.iniciada) return;
      const presente = s ? ['w', 'b'].find((c) => s.jogadores[c]) : null;
      if (s) {
        io.to(codigo).emit('erro-sala', 'O oponente não apareceu. Vitória por W.O.!');
        apagarSala(codigo);
      }
      try {
        if (torneio.tipo === 'arena') {
          // Na arena, quem não aparece fica pausado (para não travar os outros)
          const ausentes = [['w', p.branco_id], ['b', p.preto_id]].filter(([c]) => c !== presente).map(([, id]) => id);
          await q('UPDATE torneio_jogadores SET pausado = true WHERE torneio_id = $1 AND usuario_id = ANY($2)', [torneio.id, ausentes]);
          await resultadoArena(p.id, presente || null, presente ? 'W.O. (oponente não apareceu)' : 'ninguém apareceu', !presente);
        } else {
          await registrarResultado(p.id, presente || 'w', presente ? 'W.O. (oponente não apareceu)' : 'W.O. (ninguém apareceu)');
        }
      } catch (e) { console.error('Erro no W.O.:', e.message); }
    }, torneio.tipo === 'arena' ? ESPERA_ARENA_MS : ESPERA_JOGADOR_MS));
    avisarTodos(torneio.id);
  }

  /* ---------- Mata-mata ---------- */
  async function registrarResultado(partidaId, vencedorCor, motivo) {
    clearTimeout(timers.get(partidaId));
    timers.delete(partidaId);
    const [p] = await q("SELECT * FROM torneio_partidas WHERE id = $1 AND estado <> 'terminada'", [partidaId]);
    if (!p) return;
    const vencedorId = vencedorCor === 'w' ? p.branco_id : p.preto_id;
    const vencedorNome = vencedorCor === 'w' ? p.branco_nome : p.preto_nome;
    await q("UPDATE torneio_partidas SET vencedor_id = $2, vencedor_nome = $3, motivo = $4, estado = 'terminada' WHERE id = $1",
      [partidaId, vencedorId, vencedorNome, motivo]);
    await avancar(p.torneio_id);
  }

  // Cria as partidas da próxima rodada quando as duas de baixo terminaram
  async function avancar(torneioId) {
    const [t] = await q('SELECT * FROM torneios WHERE id = $1', [torneioId]);
    if (!t || t.estado !== 'andamento' || t.tipo === 'arena') return;
    const partidas = await q('SELECT * FROM torneio_partidas WHERE torneio_id = $1 ORDER BY rodada, posicao', [torneioId]);
    const primeiraRodada = partidas.filter((p) => p.rodada === 1).length;
    const totalRodadas = Math.round(Math.log2(primeiraRodada * 2));
    const final = partidas.find((p) => p.rodada === totalRodadas && p.posicao === 0);
    const terceiro = partidas.find((p) => p.rodada === totalRodadas && p.posicao === 1);

    // Disputa de 3º lugar: os dois que perderam nas semifinais (só se as duas semis tiveram jogo de verdade)
    if (totalRodadas >= 2 && !terceiro) {
      const semis = partidas.filter((p) => p.rodada === totalRodadas - 1);
      const perdedor = (p) => (p.vencedor_id === p.branco_id ? [p.preto_id, p.preto_nome] : [p.branco_id, p.branco_nome]);
      if (semis.length === 2 && semis.every((p) => p.estado === 'terminada' && p.branco_id && p.preto_id)) {
        const [a, b] = Math.random() < 0.5 ? [perdedor(semis[0]), perdedor(semis[1])] : [perdedor(semis[1]), perdedor(semis[0])];
        const [nova] = await q(
          `INSERT INTO torneio_partidas (torneio_id, rodada, posicao, branco_id, branco_nome, preto_id, preto_nome)
           VALUES ($1, $2, 1, $3, $4, $5, $6) ON CONFLICT DO NOTHING RETURNING *`,
          [t.id, totalRodadas, a[0], a[1], b[0], b[1]]
        );
        if (nova) {
          partidas.push(nova);
          await abrirPartida(nova, t);
        }
      }
    }

    // Final acabou: anuncia o campeão (uma vez só)
    if (final?.estado === 'terminada' && !t.vencedor_id) {
      const [mudou] = await q('UPDATE torneios SET vencedor_id = $2, vencedor_nome = $3 WHERE id = $1 AND vencedor_id IS NULL RETURNING id',
        [t.id, final.vencedor_id, final.vencedor_nome]);
      if (mudou) {
        await darConquista(final.vencedor_id, 'torneio');
        io.emit('torneio-campeao', { torneio: t.nome, nome: final.vencedor_nome });
      }
    }
    // O torneio só termina quando a final e a disputa de 3º lugar (se houver) acabarem
    const disputa3 = partidas.find((p) => p.rodada === totalRodadas && p.posicao === 1);
    if (final?.estado === 'terminada' && (!disputa3 || disputa3.estado === 'terminada')) {
      await q("UPDATE torneios SET estado = 'terminado' WHERE id = $1", [t.id]);
      return avisarTodos(t.id);
    }
    for (let r = 1; r < totalRodadas; r++) {
      const daRodada = partidas.filter((p) => p.rodada === r);
      for (let i = 0; i < daRodada.length; i += 2) {
        const [a, b] = [daRodada[i], daRodada[i + 1]];
        const posicao = i / 2;
        if (partidas.some((p) => p.rodada === r + 1 && p.posicao === posicao)) continue;
        if (a?.estado !== 'terminada' || b?.estado !== 'terminada') continue;
        const [w, bl] = Math.random() < 0.5 ? [a, b] : [b, a];
        const [nova] = await q(
          `INSERT INTO torneio_partidas (torneio_id, rodada, posicao, branco_id, branco_nome, preto_id, preto_nome)
           VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT DO NOTHING RETURNING *`,
          [t.id, r + 1, posicao, w.vencedor_id, w.vencedor_nome, bl.vencedor_id, bl.vencedor_nome]
        );
        if (nova) await abrirPartida(nova, t);
      }
    }
    avisarTodos(t.id);
  }

  async function comecar(t) {
    if (t.tipo === 'arena') {
      // Arena: só marca o horário de fim; as partidas são montadas pelo relógio dos torneios
      await q("UPDATE torneios SET estado = 'andamento', termina_em = now() + make_interval(mins => $2) WHERE id = $1", [t.id, t.duracao || 30]);
      io.emit('torneio-comecou', { nome: t.nome, id: t.id });
      avisarTodos(t.id);
      await emparelharArena(t.id);
      return;
    }
    const jogadores = await q('SELECT usuario_id, nome FROM torneio_jogadores WHERE torneio_id = $1', [t.id]);
    // Sorteia a ordem e completa com "folgas" até uma potência de 2
    for (let i = jogadores.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [jogadores[i], jogadores[j]] = [jogadores[j], jogadores[i]];
    }
    let tamanho = 2;
    while (tamanho < jogadores.length) tamanho *= 2;
    await q("UPDATE torneios SET estado = 'andamento' WHERE id = $1", [t.id]);
    const abrir = [];
    for (let i = 0; i < tamanho / 2; i++) {
      const a = jogadores[i];
      const b = jogadores[tamanho - 1 - i]; // pode ser "folga" (ninguém)
      const [w, bl] = Math.random() < 0.5 ? [a, b] : [b, a];
      const [p] = await q(
        `INSERT INTO torneio_partidas (torneio_id, rodada, posicao, branco_id, branco_nome, preto_id, preto_nome)
         VALUES ($1, 1, $2, $3, $4, $5, $6) RETURNING *`,
        [t.id, i, w?.usuario_id ?? null, w?.nome ?? null, bl?.usuario_id ?? null, bl?.nome ?? null]
      );
      if (!w || !bl) {
        const quem = w || bl;
        await q("UPDATE torneio_partidas SET vencedor_id = $2, vencedor_nome = $3, motivo = 'folga (passou direto)', estado = 'terminada' WHERE id = $1",
          [p.id, quem.usuario_id, quem.nome]);
      } else abrir.push(p);
    }
    for (const p of abrir) await abrirPartida(p, { ...t, estado: 'andamento' });
    await avancar(t.id);
  }

  /* ---------- Arena ---------- */
  // Junta quem está livre (online, não pausado, sem partida) em pares de pontuação parecida
  async function emparelharArena(torneioId) {
    const [t] = await q('SELECT * FROM torneios WHERE id = $1', [torneioId]);
    if (!t || t.tipo !== 'arena' || t.estado !== 'andamento' || new Date(t.termina_em) <= new Date()) return;
    const jogando = new Set((await q(
      "SELECT branco_id, preto_id FROM torneio_partidas WHERE torneio_id = $1 AND estado = 'jogando'", [torneioId]
    )).flatMap((p) => [p.branco_id, p.preto_id]));
    const livres = (await q(
      'SELECT usuario_id, nome, pontos FROM torneio_jogadores WHERE torneio_id = $1 AND NOT pausado ORDER BY pontos DESC, random()', [torneioId]
    )).filter((j) => !jogando.has(j.usuario_id) && presenca(j.usuario_id).online && !presenca(j.usuario_id).jogando);
    while (livres.length >= 2) {
      const a = livres.shift();
      // Prefere alguém que não foi o último adversário
      let k = livres.findIndex((b) => ultimoOponente.get(`${torneioId}:${a.usuario_id}`) !== b.usuario_id);
      if (k === -1) {
        if (livres.length === 1) break; // só sobrou o mesmo adversário: espera aparecer outro
        k = 0;
      }
      const [b] = livres.splice(k, 1);
      ultimoOponente.set(`${torneioId}:${a.usuario_id}`, b.usuario_id);
      ultimoOponente.set(`${torneioId}:${b.usuario_id}`, a.usuario_id);
      const [w, bl] = Math.random() < 0.5 ? [a, b] : [b, a];
      const [{ n }] = await q('SELECT coalesce(max(posicao), -1)::int + 1 AS n FROM torneio_partidas WHERE torneio_id = $1 AND rodada = 0', [torneioId]);
      const [p] = await q(
        `INSERT INTO torneio_partidas (torneio_id, rodada, posicao, branco_id, branco_nome, preto_id, preto_nome)
         VALUES ($1, 0, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING RETURNING *`,
        [torneioId, n, w.usuario_id, w.nome, bl.usuario_id, bl.nome]
      );
      if (p) await abrirPartida(p, t);
    }
  }

  // Resultado de uma partida da arena. vencedorCor = 'w' | 'b' | null (empate). anulada = ninguém pontua
  async function resultadoArena(partidaId, vencedorCor, motivo, anulada = false) {
    clearTimeout(timers.get(partidaId));
    timers.delete(partidaId);
    const [p] = await q("SELECT * FROM torneio_partidas WHERE id = $1 AND estado <> 'terminada'", [partidaId]);
    if (!p) return;
    const vencedorId = vencedorCor === 'w' ? p.branco_id : vencedorCor === 'b' ? p.preto_id : null;
    const vencedorNome = vencedorCor === 'w' ? p.branco_nome : vencedorCor === 'b' ? p.preto_nome : null;
    await q("UPDATE torneio_partidas SET vencedor_id = $2, vencedor_nome = $3, motivo = $4, estado = 'terminada' WHERE id = $1",
      [partidaId, vencedorId, vencedorNome, motivo]);
    if (!anulada) {
      for (const id of [p.branco_id, p.preto_id]) {
        const [j] = await q('SELECT fogo FROM torneio_jogadores WHERE torneio_id = $1 AND usuario_id = $2', [p.torneio_id, id]);
        if (!j) continue;
        const dobro = j.fogo >= 2 ? 2 : 1; // 🔥 em sequência: vale o dobro
        const ganhou = vencedorId === id;
        const empate = vencedorId === null;
        const pontos = (ganhou ? 2 : empate ? 1 : 0) * dobro;
        await q(`UPDATE torneio_jogadores SET pontos = pontos + $3, jogos = jogos + 1,
                   vitorias = vitorias + $4, fogo = CASE WHEN $4 = 1 THEN fogo + 1 ELSE 0 END
                 WHERE torneio_id = $1 AND usuario_id = $2`, [p.torneio_id, id, pontos, ganhou ? 1 : 0]);
      }
    }
    avisarTodos(p.torneio_id);
    await terminarArenaSePronta(p.torneio_id);
    setTimeout(() => emparelharArena(p.torneio_id).catch(() => {}), 3000); // dá um respiro antes da próxima
  }

  // Tempo acabou e nenhuma partida em andamento: fecha a arena e anuncia o campeão
  async function terminarArenaSePronta(torneioId) {
    const [t] = await q('SELECT * FROM torneios WHERE id = $1', [torneioId]);
    if (!t || t.tipo !== 'arena' || t.estado !== 'andamento' || new Date(t.termina_em) > new Date()) return;
    const [{ n }] = await q("SELECT count(*)::int AS n FROM torneio_partidas WHERE torneio_id = $1 AND estado = 'jogando'", [torneioId]);
    if (n > 0) return;
    const [campeao] = await q(
      'SELECT usuario_id, nome FROM torneio_jogadores WHERE torneio_id = $1 AND jogos > 0 ORDER BY pontos DESC, vitorias DESC, jogos ASC LIMIT 1', [torneioId]
    );
    const [mudou] = await q("UPDATE torneios SET estado = 'terminado', vencedor_id = $2, vencedor_nome = $3 WHERE id = $1 AND estado = 'andamento' RETURNING id",
      [torneioId, campeao?.usuario_id || null, campeao?.nome || null]);
    if (mudou && campeao) {
      await darConquista(campeao.usuario_id, 'torneio');
      io.emit('torneio-campeao', { torneio: t.nome, nome: campeao.nome });
    }
    avisarTodos(torneioId);
  }

  /* ---------- Relógio dos torneios (roda a cada 15 s) ---------- */
  async function relogio() {
    if (ocupado || !bancoAtivo()) return;
    ocupado = true;
    try {
      // Torneios marcados para começar sozinhos
      for (const t of await q(`SELECT t.*, (SELECT count(*)::int FROM torneio_jogadores j WHERE j.torneio_id = t.id) AS inscritos
                               FROM torneios t WHERE estado = 'inscricoes' AND comeca_em IS NOT NULL AND comeca_em <= now()`)) {
        if (t.inscritos >= 2) await comecar(t);
        else {
          await q('DELETE FROM torneios WHERE id = $1', [t.id]);
          io.emit('torneio-cancelado', { nome: t.nome, motivo: 'não teve inscritos suficientes' });
          avisarTodos(t.id);
        }
      }
      // Arenas: novas partidas e fim
      for (const t of await q("SELECT id FROM torneios WHERE tipo = 'arena' AND estado = 'andamento'")) {
        await emparelharArena(t.id);
        await terminarArenaSePronta(t.id);
      }
      await torneioSemanal();
    } catch (e) {
      console.error('Erro no relógio dos torneios:', e.message);
    } finally {
      ocupado = false;
    }
  }

  // 🗓️ Torneio semanal automático: criado 1 hora antes do horário marcado pelo admin
  async function lerAuto() {
    const [c] = await q("SELECT valor FROM config WHERE chave = 'torneio-auto'");
    return c ? JSON.parse(c.valor) : { ativo: false, dia: 6, hora: 20, tipo: 'arena', minutos: 3, incremento: 2, duracao: 30, maximo: 32 };
  }
  // Próxima data (em UTC) do dia da semana/hora de Brasília
  function proximoHorario(dia, hora, agora = new Date()) {
    const brasil = new Date(agora.getTime() + FUSO_BRASIL_H * 3600_000); // "relógio" de Brasília, lido como UTC
    const alvo = new Date(Date.UTC(brasil.getUTCFullYear(), brasil.getUTCMonth(), brasil.getUTCDate(), hora, 0, 0));
    let dias = (dia - brasil.getUTCDay() + 7) % 7;
    if (dias === 0 && alvo <= brasil) dias = 7;
    alvo.setUTCDate(alvo.getUTCDate() + dias);
    return new Date(alvo.getTime() - FUSO_BRASIL_H * 3600_000);
  }
  async function torneioSemanal() {
    const auto = await lerAuto();
    if (!auto.ativo) return;
    const quando = proximoHorario(auto.dia, auto.hora);
    if (quando.getTime() - Date.now() > 3600_000) return; // ainda falta mais de 1 hora
    const [ja] = await q('SELECT 1 FROM torneios WHERE automatico AND comeca_em = $1', [quando]);
    if (ja) return;
    const data = quando.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit' });
    const nome = `${auto.tipo === 'arena' ? '⚡ Arena' : '🏆 Torneio'} semanal · ${data}`;
    const [t] = await q(
      `INSERT INTO torneios (nome, minutos, incremento, maximo, tipo, duracao, comeca_em, automatico, descricao)
       VALUES ($1, $2, $3, $4, $5, $6, $7, true, $8) RETURNING id`,
      [nome, auto.minutos, auto.incremento, auto.maximo, auto.tipo, auto.duracao, quando, 'Torneio automático de toda semana. Inscreva-se e esteja online na hora!']
    );
    io.emit('torneio-novo', { nome });
    avisarTodos(t.id);
  }

  setInterval(relogio, 15_000).unref?.();

  // Servidor reiniciou no meio de um torneio: reabre as partidas de mata-mata; na arena, anula as interrompidas
  async function retomar() {
    if (!bancoAtivo()) return;
    const pendentes = await q(
      `SELECT p.*, t.nome AS t_nome, t.minutos, t.incremento, t.tipo FROM torneio_partidas p JOIN torneios t ON t.id = p.torneio_id
       WHERE p.estado = 'jogando' AND t.estado = 'andamento'`
    );
    for (const p of pendentes) {
      if (p.sala && salas.has(p.sala)) continue;
      if (p.tipo === 'arena') await resultadoArena(p.id, null, 'interrompida (o servidor reiniciou)', true);
      else await abrirPartida(p, { id: p.torneio_id, nome: p.t_nome, minutos: p.minutos, incremento: p.incremento, tipo: p.tipo });
    }
  }

  /* ---------- Chamado pelo servidor do jogo ---------- */
  // Quem pode sentar numa sala de torneio: só os dois jogadores sorteados
  function corReservada(sala, usuarioId) {
    if (!sala.reservado) return undefined;
    return ['w', 'b'].find((c) => sala.reservado[c] === usuarioId && !sala.jogadores[c]) || null;
  }
  function aoTerminar(sala, vencedor, motivo) {
    if (!sala.torneio) return;
    const erro = (e) => console.error('Erro no torneio:', e.message);
    if (sala.torneio.arena) return resultadoArena(sala.torneio.partidaId, vencedor || null, motivo).catch(erro);
    // Empate no mata-mata: quem jogou de pretas avança
    const cor = vencedor || 'b';
    const texto = vencedor ? motivo : `${motivo} — empate: pretas avançam`;
    registrarResultado(sala.torneio.partidaId, cor, texto).catch(erro);
  }

  /* ---------- Rotas ---------- */
  const r = express.Router();
  r.use(express.json({ limit: '10kb' }));
  for (const metodo of ['get', 'post']) {
    const original = r[metodo].bind(r);
    r[metodo] = (caminho, ...fns) => original(caminho, ...fns.map((f) => (req, res, next) => Promise.resolve(f(req, res, next)).catch(next)));
  }
  r.use(async (req, res, next) => {
    if (!bancoAtivo()) return res.status(503).json({ erro: 'Torneios precisam do banco de dados.' });
    if (req.method === 'POST' && !req.is('application/json')) return res.status(415).json({ erro: 'Formato inválido.' });
    req.usuario = await usuarioDaSessao(lerCookie(req.headers.cookie));
    if (req.usuario) req.usuario.admin = ehAdmin(req.usuario.email);
    next();
  });
  const precisaLogin = (req, res, next) => (req.usuario ? next() : res.status(401).json({ erro: 'Entre na sua conta para participar de torneios.' }));
  const soAdmin = (req, res, next) => (req.usuario?.admin ? next() : res.status(403).json({ erro: 'Só o administrador pode fazer isso.' }));

  r.get('/', async (req, res) => {
    res.json(await q(
      `SELECT t.id, t.nome, t.minutos, t.incremento, t.maximo, t.estado, t.vencedor_nome, t.criado_em, t.elo_min, t.elo_max,
              t.tipo, t.duracao, t.comeca_em, t.termina_em,
              (SELECT count(*)::int FROM torneio_jogadores j WHERE j.torneio_id = t.id) AS inscritos,
              EXISTS (SELECT 1 FROM torneio_jogadores j WHERE j.torneio_id = t.id AND j.usuario_id = $1) AS inscrito
       FROM torneios t ORDER BY (t.estado = 'terminado'), t.criado_em DESC LIMIT 30`,
      [req.usuario?.id || 0]
    ));
  });

  // 🗓️ Configuração do torneio semanal automático (admin)
  r.get('/automatico', soAdmin, async (req, res) => res.json(await lerAuto()));
  r.post('/automatico', soAdmin, async (req, res) => {
    const b = req.body || {};
    const auto = {
      ativo: !!b.ativo,
      dia: Math.max(0, Math.min(6, Math.floor(Number(b.dia)) || 0)),
      hora: Math.max(0, Math.min(23, Math.floor(Number(b.hora)) || 0)),
      tipo: b.tipo === 'mata' ? 'mata' : 'arena',
      minutos: [1, 3, 5, 10, 15].includes(Number(b.minutos)) ? Number(b.minutos) : 3,
      incremento: [0, 2, 5, 10].includes(Number(b.incremento)) ? Number(b.incremento) : 0,
      duracao: [15, 30, 45, 60].includes(Number(b.duracao)) ? Number(b.duracao) : 30,
      maximo: [4, 8, 16, 32].includes(Number(b.maximo)) ? Number(b.maximo) : 32,
    };
    await q("INSERT INTO config (chave, valor) VALUES ('torneio-auto', $1) ON CONFLICT (chave) DO UPDATE SET valor = EXCLUDED.valor", [JSON.stringify(auto)]);
    const quando = proximoHorario(auto.dia, auto.hora);
    res.json({ ok: true, auto, texto: auto.ativo
      ? `Torneio semanal ligado! O próximo é ${quando.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'long', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} (as inscrições abrem 1 hora antes).`
      : 'Torneio semanal desligado.' });
  });

  r.get('/:id', async (req, res) => {
    const id = Number(req.params.id) || 0;
    const [t] = await q('SELECT * FROM torneios WHERE id = $1', [id]);
    if (!t) return res.status(404).json({ erro: 'Torneio não encontrado.' });
    const [jogadores, partidas] = await Promise.all([
      q(`SELECT usuario_id, nome, pontos, jogos, vitorias, fogo, pausado FROM torneio_jogadores WHERE torneio_id = $1
         ORDER BY ${t.tipo === 'arena' ? 'pontos DESC, vitorias DESC, jogos ASC, nome' : 'nome'}`, [id]),
      q(`SELECT * FROM torneio_partidas WHERE torneio_id = $1 ORDER BY rodada, posicao ${t.tipo === 'arena' ? 'DESC' : ''}`, [id]),
    ]);
    res.json({ ...t, jogadores, partidas: t.tipo === 'arena' ? partidas.slice(0, 40) : partidas, agora: new Date(), euId: req.usuario?.id || null, admin: !!req.usuario?.admin });
  });

  // Lê e confere os campos do formulário de criar/editar
  function lerCampos(body = {}) {
    const nome = String(body.nome || '').trim().slice(0, 60) || 'Torneio';
    const descricao = String(body.descricao || '').trim().slice(0, 300) || null;
    const minutos = [1, 3, 5, 10, 15].includes(Number(body.minutos)) ? Number(body.minutos) : 5;
    const incremento = [0, 2, 5, 10].includes(Number(body.incremento)) ? Number(body.incremento) : 0;
    const maximo = [4, 8, 16, 32].includes(Number(body.maximo)) ? Number(body.maximo) : 8;
    const tipo = body.tipo === 'arena' ? 'arena' : 'mata';
    const duracao = [15, 30, 45, 60].includes(Number(body.duracao)) ? Number(body.duracao) : 30;
    const elo = (v) => (v === '' || v == null || !Number.isFinite(Number(v)) ? null : Math.max(0, Math.min(4000, Math.round(Number(v)))));
    const eloMin = elo(body.eloMin);
    const eloMax = elo(body.eloMax);
    if (eloMin != null && eloMax != null && eloMin > eloMax) return { erro: 'O ELO mínimo não pode ser maior que o ELO máximo.' };
    let comecaEm = null;
    if (body.comecaEm) {
      const d = new Date(body.comecaEm);
      if (Number.isNaN(d.getTime())) return { erro: 'Horário de início inválido.' };
      if (d.getTime() < Date.now() - 60_000) return { erro: 'O horário de início já passou.' };
      if (d.getTime() > Date.now() + 60 * 24 * 3600_000) return { erro: 'Marque o início para no máximo 60 dias.' };
      comecaEm = d;
    }
    return { nome, descricao, minutos, incremento, maximo, eloMin, eloMax, tipo, duracao, comecaEm };
  }

  r.post('/', soAdmin, async (req, res) => {
    const c = lerCampos(req.body);
    if (c.erro) return res.status(400).json({ erro: c.erro });
    const [t] = await q(
      `INSERT INTO torneios (nome, descricao, minutos, incremento, maximo, elo_min, elo_max, tipo, duracao, comeca_em)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
      [c.nome, c.descricao, c.minutos, c.incremento, c.maximo, c.eloMin, c.eloMax, c.tipo, c.duracao, c.comecaEm]);
    io.emit('torneio-novo', { nome: c.nome });
    avisarTodos(t.id);
    res.json({ ok: true, id: t.id, texto: `Torneio "${c.nome}" criado! As inscrições estão abertas.` });
  });

  // ✏️ Editar: nome e descrição a qualquer hora; o resto só antes de começar
  r.post('/:id/editar', soAdmin, async (req, res) => {
    const id = Number(req.params.id) || 0;
    const [t] = await q(`SELECT t.*, (SELECT count(*)::int FROM torneio_jogadores j WHERE j.torneio_id = t.id) AS inscritos FROM torneios t WHERE id = $1`, [id]);
    if (!t) return res.status(404).json({ erro: 'Torneio não encontrado.' });
    const c = lerCampos(req.body);
    if (c.erro) return res.status(400).json({ erro: c.erro });
    if (t.estado === 'inscricoes') {
      if (c.maximo < t.inscritos) return res.status(400).json({ erro: `Já tem ${t.inscritos} inscritos: o máximo não pode ser menor que isso.` });
      await q(`UPDATE torneios SET nome = $2, descricao = $3, minutos = $4, incremento = $5, maximo = $6, elo_min = $7, elo_max = $8,
               tipo = $9, duracao = $10, comeca_em = $11 WHERE id = $1`,
        [id, c.nome, c.descricao, c.minutos, c.incremento, c.maximo, c.eloMin, c.eloMax, c.tipo, c.duracao, c.comecaEm]);
      avisarTodos(id);
      return res.json({ ok: true, texto: 'Torneio atualizado! ✅' });
    }
    await q('UPDATE torneios SET nome = $2, descricao = $3 WHERE id = $1', [id, c.nome, c.descricao]);
    avisarTodos(id);
    res.json({ ok: true, texto: 'Nome e descrição atualizados. (O resto não muda depois que o torneio começa.)' });
  });

  r.post('/:id/entrar', precisaLogin, async (req, res) => {
    const id = Number(req.params.id) || 0;
    const [t] = await q(`SELECT t.*, (SELECT count(*)::int FROM torneio_jogadores j WHERE j.torneio_id = t.id) AS inscritos FROM torneios t WHERE id = $1`, [id]);
    // Na arena dá para entrar depois que começou (enquanto não acabar o tempo)
    const arenaAberta = t?.tipo === 'arena' && t.estado === 'andamento' && new Date(t.termina_em) > new Date();
    if (!t || (t.estado !== 'inscricoes' && !arenaAberta)) return res.status(400).json({ erro: 'As inscrições deste torneio estão fechadas.' });
    if (t.inscritos >= t.maximo) return res.status(400).json({ erro: 'O torneio está cheio.' });
    const meuElo = Math.round(Number(req.usuario.elo) || 0);
    if (t.elo_min != null && meuElo < t.elo_min) return res.status(400).json({ erro: `Este torneio é para quem tem ELO ${t.elo_min} ou mais. O seu é ${meuElo}.` });
    if (t.elo_max != null && meuElo > t.elo_max) return res.status(400).json({ erro: `Este torneio é para quem tem ELO até ${t.elo_max}. O seu é ${meuElo}.` });
    await q('INSERT INTO torneio_jogadores (torneio_id, usuario_id, nome) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [id, req.usuario.id, req.usuario.nome]);
    avisarTodos(id);
    if (arenaAberta) emparelharArena(id).catch(() => {});
    res.json({ ok: true, texto: arenaAberta ? `Você entrou na arena "${t.nome}"! Sua partida já vai aparecer. ⚡` : `Você está inscrito em "${t.nome}"! Fique online quando o torneio começar.` });
  });

  // Arena: pausar (não recebe partidas novas) ou voltar a jogar
  r.post('/:id/pausar', precisaLogin, async (req, res) => {
    const id = Number(req.params.id) || 0;
    const [j] = await q('UPDATE torneio_jogadores SET pausado = NOT pausado WHERE torneio_id = $1 AND usuario_id = $2 RETURNING pausado', [id, req.usuario.id]);
    if (!j) return res.status(400).json({ erro: 'Você não está neste torneio.' });
    avisarTodos(id);
    if (!j.pausado) emparelharArena(id).catch(() => {});
    res.json({ ok: true, pausado: j.pausado, texto: j.pausado ? '⏸ Pausado: você não recebe partidas novas.' : '▶ De volta! Sua próxima partida já vai aparecer.' });
  });

  r.post('/:id/sair', precisaLogin, async (req, res) => {
    const id = Number(req.params.id) || 0;
    const [t] = await q('SELECT estado FROM torneios WHERE id = $1', [id]);
    if (!t || t.estado !== 'inscricoes') return res.status(400).json({ erro: 'Não dá para sair depois que o torneio começou.' });
    await q('DELETE FROM torneio_jogadores WHERE torneio_id = $1 AND usuario_id = $2', [id, req.usuario.id]);
    avisarTodos(id);
    res.json({ ok: true, texto: 'Inscrição cancelada.' });
  });

  r.post('/:id/comecar', soAdmin, async (req, res) => {
    const id = Number(req.params.id) || 0;
    const [t] = await q(`SELECT t.*, (SELECT count(*)::int FROM torneio_jogadores j WHERE j.torneio_id = t.id) AS inscritos FROM torneios t WHERE id = $1`, [id]);
    if (!t || t.estado !== 'inscricoes') return res.status(400).json({ erro: 'Esse torneio já começou ou terminou.' });
    if (t.inscritos < 2) return res.status(400).json({ erro: 'Precisa de pelo menos 2 inscritos.' });
    await comecar(t);
    res.json({ ok: true, texto: `"${t.nome}" começou! Os jogadores foram avisados.` });
  });

  r.post('/:id/cancelar', soAdmin, async (req, res) => {
    const id = Number(req.params.id) || 0;
    const partidas = await q("SELECT id, sala FROM torneio_partidas WHERE torneio_id = $1 AND estado = 'jogando'", [id]);
    for (const p of partidas) {
      clearTimeout(timers.get(p.id));
      if (p.sala && salas.has(p.sala)) {
        io.to(p.sala).emit('erro-sala', 'O torneio foi cancelado pelo administrador.');
        apagarSala(p.sala);
      }
    }
    await q('DELETE FROM torneios WHERE id = $1', [id]);
    avisarTodos(id);
    res.json({ ok: true, texto: 'Torneio cancelado.' });
  });

  r.use((erro, req, res, next) => {
    console.error('Erro nos torneios:', erro.message);
    res.status(500).json({ erro: 'Algo deu errado no servidor. Tente de novo.' });
  });

  return { rotas: r, corReservada, aoTerminar, retomar, _teste: { comecar, registrarResultado, resultadoArena, emparelharArena, relogio, proximoHorario, terminarArenaSePronta } };
}
