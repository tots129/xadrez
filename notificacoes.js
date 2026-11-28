// 🔔 Notificações no celular/computador, mesmo com o site fechado (Web Push).
// As chaves (VAPID) são criadas sozinhas na primeira vez e ficam guardadas no banco — nada para configurar.
// Só manda notificação para quem NÃO está com o site aberto (quem está com o site aberto já recebe o aviso na tela).
import express from 'express';
import webpush from 'web-push';
import { q, bancoAtivo } from './db.js';
import { lerCookie, usuarioDaSessao } from './contas.js';

const SITE = (process.env.RENDER_EXTERNAL_URL || process.env.SITE_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/$/, '');
let chaves = null;

async function prepararChaves() {
  if (chaves || !bancoAtivo()) return chaves;
  const [c] = await q("SELECT valor FROM config WHERE chave = 'vapid'");
  if (c) chaves = JSON.parse(c.valor);
  else {
    chaves = webpush.generateVAPIDKeys();
    await q("INSERT INTO config (chave, valor) VALUES ('vapid', $1) ON CONFLICT (chave) DO NOTHING", [JSON.stringify(chaves)]);
    const [salvo] = await q("SELECT valor FROM config WHERE chave = 'vapid'");
    chaves = JSON.parse(salvo.valor); // se dois servidores criaram ao mesmo tempo, vale o que ficou salvo
  }
  // O "contato" exigido pelo Web Push é o endereço do site (nenhum e-mail pessoal vai junto)
  webpush.setVapidDetails(SITE.startsWith('https') ? SITE : 'https://xadrez.example', chaves.publicKey, chaves.privateKey);
  return chaves;
}

// Texto da notificação para cada tipo de aviso (avisos sem texto aqui não viram notificação)
const TEXTOS = {
  'torneio-partida': (d) => ({ titulo: `🏟️ ${d.torneio}`, texto: `Sua partida contra ${d.oponente} está pronta! Você tem 3 minutos.`, url: '/' }),
  'arena-partida': (d) => ({ titulo: `⚡ ${d.torneio}`, texto: `Sua partida contra ${d.oponente} está pronta!`, url: '/' }),
  convite: (d) => ({ titulo: '♟️ Convite para jogar', texto: `${d.de} te chamou para uma partida!`, url: `/?sala=${d.codigo}` }),
  mensagem: (d) => ({ titulo: `💬 ${d.nome}`, texto: String(d.texto || '').slice(0, 120), url: '/' }),
  corresp: (d) => ({ titulo: '📨 Correspondência', texto: d.texto, url: '/' }),
  'amigos-mudou': (d) => (d.texto ? { titulo: '👥 Amigos', texto: d.texto, url: '/' } : null),
};

export async function enviarPush(usuarioId, evento, dados) {
  const montar = TEXTOS[evento];
  if (!montar || !bancoAtivo()) return;
  const msg = montar(dados || {});
  if (!msg) return;
  try {
    if (!(await prepararChaves())) return;
    const inscricoes = await q('SELECT endpoint, p256dh, auth FROM push_inscricoes WHERE usuario_id = $1', [usuarioId]);
    for (const s of inscricoes) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(msg), { TTL: 3600 });
      } catch (e) {
        // 404/410: a inscrição não existe mais (desinstalou, limpou dados...) — apaga
        if (e.statusCode === 404 || e.statusCode === 410) await q('DELETE FROM push_inscricoes WHERE endpoint = $1', [s.endpoint]);
      }
    }
  } catch (e) {
    console.error('Erro na notificação:', e.message);
  }
}

export function rotasNotificacoes() {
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

  r.get('/chave', async (req, res) => res.json({ chave: (await prepararChaves())?.publicKey || null }));

  r.post('/inscrever', async (req, res) => {
    if (!req.usuario) return res.status(401).json({ erro: 'Entre na sua conta primeiro.' });
    const s = req.body || {};
    const endpoint = String(s.endpoint || '');
    if (!/^https:\/\//.test(endpoint) || endpoint.length > 1000 || !s.keys?.p256dh || !s.keys?.auth) return res.status(400).json({ erro: 'Inscrição inválida.' });
    await q(`INSERT INTO push_inscricoes (endpoint, usuario_id, p256dh, auth) VALUES ($1, $2, $3, $4)
             ON CONFLICT (endpoint) DO UPDATE SET usuario_id = EXCLUDED.usuario_id, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth`,
      [endpoint, req.usuario.id, String(s.keys.p256dh).slice(0, 200), String(s.keys.auth).slice(0, 100)]);
    res.json({ ok: true, texto: '🔔 Notificações ligadas neste aparelho!' });
  });

  r.post('/cancelar', async (req, res) => {
    await q('DELETE FROM push_inscricoes WHERE endpoint = $1', [String(req.body?.endpoint || '')]);
    res.json({ ok: true, texto: '🔕 Notificações desligadas neste aparelho.' });
  });

  r.use((erro, req, res, next) => {
    console.error('Erro nas notificações:', erro.message);
    res.status(500).json({ erro: 'Algo deu errado no servidor. Tente de novo.' });
  });
  return r;
}
