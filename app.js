import { Chess } from 'https://cdn.jsdelivr.net/npm/chess.js@1/+esm';
import { PROBLEMAS } from './problemas.js';
import { AULAS } from './aulas.js';
import { ABERTURAS } from './aberturas.js';
import { iniciarIdioma } from './i18n.js';
import { VARIANTES, MOTIVOS_VARIANTE, ehVariante, fenInicialDa, lancesLegais, aplicarLance, reconstruir, lanceQueGanha } from './variantes.js';

/* ============================================================
   CONFIGURAÇÕES (mude aqui se quiser)
============================================================ */
const ATRASO_BOT_MS = 2000;   // tempo que o bot "pensa" antes de jogar (sem relógio)
const ATRASO_BOT_RELOGIO_MS = 600; // com relógio o bot joga mais rápido
const ANIMACAO_MS = 300;      // duração da animação das peças
const GIRO_MS = 700;          // duração do giro do tabuleiro
const PAUSA_GIRO_MS = 400;    // pausa entre a jogada e o giro (modo local)
const DICA_MS = 3500;         // quanto tempo a dica fica marcada

/* ============================================================
   PEÇAS (desenho próprio em SVG)
============================================================ */
const BASE_SVG = '<rect x="11" y="34" width="23" height="5.5" rx="2.5"/>';
const PECAS_SVG = {
  p: {
    forma: '<circle cx="22.5" cy="13.5" r="5.3"/><rect x="20" y="16" width="5" height="7"/>' +
           '<ellipse cx="22.5" cy="21.8" rx="7" ry="2.4"/>' +
           '<path d="M16.5 36 C16.5 29 20 26.5 20.2 22 H24.8 C25 26.5 28.5 29 28.5 36 Z"/>',
    detalhe: '',
  },
  r: {
    forma: '<path d="M12.5 10.5 H16.7 V14 H20.5 V10.5 H24.5 V14 H28.3 V10.5 H32.5 V19.5 H12.5 Z"/>' +
           '<path d="M15.5 19 H29.5 L28 32 H17 Z"/><rect x="12" y="31.5" width="21" height="4" rx="1.5"/>',
    detalhe: '<path class="d" d="M12.5 19.5 H32.5 M15 31.5 H30"/>',
  },
  n: {
    forma: '<path d="M13.5 36 C13 30 14.5 27 18 24.5 C15.5 25 12.5 24.5 11.5 22.5 C10.8 21 11.5 19.8 12.5 19 L18 11.5 L18.5 7.5 L22 10.3 C29 10 34 15.5 33.5 24 C33.2 28 32 32 32 36 Z"/>',
    detalhe: '<circle class="dot" cx="19.6" cy="14.6" r="1.2"/><circle class="dot" cx="12.9" cy="21" r="0.8"/>' +
             '<path class="d" d="M24 12.5 C28 15 29 20 28.5 26"/>',
  },
  b: {
    forma: '<circle cx="22.5" cy="8" r="2.5"/>' +
           '<path d="M22.5 9.5 C28.5 14 30 19 27.5 23.5 C26.5 25.2 25.5 26 25.5 27.5 H19.5 C19.5 26 18.5 25.2 17.5 23.5 C15 19 16.5 14 22.5 9.5 Z"/>' +
           '<rect x="15.5" y="26.5" width="14" height="3.6" rx="1.8"/>' +
           '<path d="M18.5 30 H26.5 C27 32 28.5 34 29 36 H16 C16.5 34 18 32 18.5 30 Z"/>',
    detalhe: '<path class="d" d="M21 20.5 L25.5 15"/>',
  },
  q: {
    forma: '<path d="M12.5 15 L15 27 L17.5 12.5 L20 24.5 L22.5 11.5 L25 24.5 L27.5 12.5 L30 27 L32.5 15 L30.5 34 H14.5 Z"/>' +
           '<circle cx="12.5" cy="13" r="2.1"/><circle cx="17.5" cy="10.5" r="2.1"/><circle cx="22.5" cy="9.5" r="2.1"/>' +
           '<circle cx="27.5" cy="10.5" r="2.1"/><circle cx="32.5" cy="13" r="2.1"/>',
    detalhe: '<path class="d" d="M15.2 31 H29.8"/>',
  },
  k: {
    forma: '<path d="M21 3 H24 V5.8 H26.8 V8.6 H24 V11.5 H21 V8.6 H18.2 V5.8 H21 Z"/>' +
           '<path d="M22.5 11 C32 11 35 18 33 25 C32 28 31 31 31 34.5 H14 C14 31 13 28 12 25 C10 18 13 11 22.5 11 Z"/>',
    detalhe: '<path class="d" d="M14.5 30.5 H30.5 M22.5 14 V22"/>',
  },
};

function svgPeca(tipo) {
  const { forma, detalhe } = PECAS_SVG[tipo];
  return `<svg class="pc" viewBox="0 0 45 45" aria-hidden="true">` +
    `<g class="contorno">${forma}${BASE_SVG}</g><g class="miolo">${forma}${BASE_SVG}</g>` +
    `<g class="detalhe">${detalhe}</g></svg>`;
}

/* ============================================================
   PROBLEMAS DE XADREZ (todos conferidos com o motor)
============================================================ */
// A lista fica em problemas.js (são muitos)

/* ============================================================
   ESTADO
============================================================ */
const INICIAL_PADRAO = { p: 8, n: 2, b: 2, r: 2, q: 1 };
const PONTOS = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const COLUNAS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const NOMES_NIVEL = { 1: 'nível 1', 2: 'nível 2', 3: 'nível 3', 4: 'nível 4', 5: 'nível 5', 6: 'nível 6', 7: 'nível 7', 8: 'nível 8', 9: 'nível 9', 10: 'nível 10' };
const NOMES_PECA = { q: 'Dama', r: 'Torre', b: 'Bispo', n: 'Cavalo' };
const $ = (id) => document.getElementById(id);

// localStorage pode falhar (aba anônima etc.), então tudo passa por aqui
const guardar = {
  ler(chave, padrao) {
    try { const v = localStorage.getItem(chave); return v === null ? padrao : JSON.parse(v); } catch { return padrao; }
  },
  salvar(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); } catch { /* sem armazenamento */ }
  },
};

let meuId = guardar.ler('xadrez-id', null);
if (!meuId) {
  meuId = Math.random().toString(36).slice(2) + Date.now().toString(36);
  guardar.salvar('xadrez-id', meuId);
}
// Identifica esta aba (sobrevive a recarregar a página). Serve para reconectar à partida
// sem confundir duas abas abertas no mesmo navegador.
let minhaSessao = null;
try { minhaSessao = sessionStorage.getItem('xadrez-sessao'); } catch { /* ok */ }
if (!minhaSessao) {
  minhaSessao = Math.random().toString(36).slice(2) + Date.now().toString(36);
  try { sessionStorage.setItem('xadrez-sessao', minhaSessao); } catch { /* ok */ }
}

let jogo = new Chess();
let modo = null;          // 'bot' | 'local' | 'online' | 'problema'
let minhaCor = 'w';
let orientacao = 'w';
let selecionada = null;
let destinos = [];
let ultima = null;
let dica = null;          // { from, to } marcada no tabuleiro
let ativo = false;
let pensando = false;
let escolhendoPromocao = false;
let empateEnviado = false;
let girando = false;
let autoGiro = true;
let partidaId = 0;
let nivel = 2;
let socket = null;
let fimExtra = null;      // fim que não vem do tabuleiro (tempo, desistência...)

// Relógio. Bot/local: controlado aqui. Online: o servidor manda os valores.
let relogio = { ligado: false, w: 0, b: 0, inc: 0, vez: 'w', desde: 0, rodando: false };

// Online
let salaAtual = null;
let nomesOnline = { w: null, b: null };
let revancheEnviada = false;
let assistindo = null;      // código da sala que estou só assistindo
const silenciadosPorMim = new Set(guardar.ler('xadrez-silenciados', []));
let salaDeTorneio = null;   // { nome, rodada } quando a partida é de torneio

// Problemas
let problemaAtual = 0;
let lancesRestantes = 0;
let resolvidos = new Set(guardar.ler('xadrez-resolvidos', []));

/* ============================================================
   SONS (gerados na hora, sem arquivos)
============================================================ */
let somLigado = guardar.ler('xadrez-som', true);
let audio = null;

function bip(freq, dur, tipo = 'sine', vol = 0.2, atraso = 0) {
  if (!somLigado) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const t = audio.currentTime + atraso;
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = tipo;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(audio.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch { /* navegador sem áudio */ }
}

const SONS = {
  lance: () => { bip(330, 0.08, 'triangle', 0.3); bip(220, 0.06, 'sine', 0.15, 0.02); },
  captura: () => { bip(260, 0.07, 'square', 0.12); bip(160, 0.12, 'triangle', 0.3, 0.04); },
  xeque: () => { bip(880, 0.12, 'sine', 0.2); bip(660, 0.15, 'sine', 0.18, 0.1); },
  inicio: () => { bip(523, 0.1, 'sine', 0.15); bip(784, 0.15, 'sine', 0.15, 0.1); },
  vitoria: () => [523, 659, 784, 1047].forEach((f, i) => bip(f, 0.25, 'triangle', 0.2, i * 0.12)),
  // Xeque-mate: fanfarra mais longa, com acorde final
  mate: () => {
    [392, 523, 659, 784, 1047].forEach((f, i) => bip(f, 0.22, 'triangle', 0.2, i * 0.1));
    [523, 659, 784, 1047].forEach((f) => bip(f, 0.9, 'sine', 0.12, 0.55));
  },
  derrota: () => [392, 330, 262].forEach((f, i) => bip(f, 0.3, 'sine', 0.18, i * 0.18)),
  empate: () => { bip(440, 0.2, 'sine', 0.15); bip(440, 0.2, 'sine', 0.15, 0.25); },
  erro: () => bip(150, 0.2, 'sawtooth', 0.08),
  msg: () => bip(1200, 0.06, 'sine', 0.12),
  tic: () => bip(1000, 0.03, 'square', 0.05),
};

// 📳 Vibração no celular (segue o botão de som: som desligado = sem vibrar)
function vibrar(padrao) {
  if (!somLigado || !navigator.vibrate) return;
  try { navigator.vibrate(padrao); } catch { /* aparelho sem vibração */ }
}

function somDoUltimoLance() {
  const h = jogo.history({ verbose: true });
  const m = h[h.length - 1];
  if (!m) return;
  if (jogo.inCheck() && !jogo.isCheckmate()) {
    SONS.xeque();
    vibrar([70, 50, 70]);
  } else if (m.captured) {
    SONS.captura();
    vibrar(45);
  } else {
    SONS.lance();
    vibrar(20);
  }
}

function atualizarBotaoSom() {
  $('btn-som').textContent = somLigado ? '🔊' : '🔇';
  $('btn-som').title = somLigado ? 'Desligar sons' : 'Ligar sons';
}
$('btn-som').onclick = () => {
  somLigado = !somLigado;
  guardar.salvar('xadrez-som', somLigado);
  atualizarBotaoSom();
  SONS.lance();
};

/* ============================================================
   TEMAS DO TABULEIRO
============================================================ */
// Itens da 🛍️ loja: ficam com 🔒 (e não dá para escolher) até a conta comprar
function atualizarTravasLoja() {
  const tenho = new Set(conta?.compras || []);
  for (const [sel, padrao, aplicar] of [['tema', 'madeira', aplicarTema], ['estilo-pecas', 'classico', aplicarEstiloPecas]]) {
    for (const op of $(sel).querySelectorAll('option[data-loja]')) {
      op.dataset.nome = op.dataset.nome || op.textContent;
      const meu = tenho.has(op.dataset.loja);
      op.disabled = !meu;
      op.textContent = (meu ? '' : '🔒 ') + op.dataset.nome;
    }
    const atual = $(sel).selectedOptions[0];
    if (atual?.disabled) aplicar(padrao);
  }
}

function aplicarTema(tema) {
  const op = [...$('tema').options].find((o) => o.value === tema);
  if (!op || op.disabled) tema = 'madeira';
  document.body.dataset.tema = tema;
  $('tema').value = tema;
  guardar.salvar('xadrez-tema', tema);
}
$('tema').onchange = () => {
  aplicarTema($('tema').value);
  if (conta) api('/preferencias', { tema: $('tema').value }).catch(() => {});
};
// Estilo das peças (fica guardado neste aparelho)
function aplicarEstiloPecas(estilo) {
  const op = [...$('estilo-pecas').options].find((o) => o.value === estilo);
  if (!op || op.disabled) estilo = 'classico';
  document.body.dataset.pecas = estilo;
  $('estilo-pecas').value = estilo;
  guardar.salvar('xadrez-pecas', estilo);
}
$('estilo-pecas').onchange = () => aplicarEstiloPecas($('estilo-pecas').value);
aplicarEstiloPecas(guardar.ler('xadrez-pecas', 'classico'));

/* ============================================================
   📢 AVISO DO ADMINISTRADOR PARA TODOS
============================================================ */
function mostrarAvisoGeral(aviso) {
  const fechado = guardar.ler('xadrez-aviso-fechado', 0);
  const visivel = !!aviso?.texto && aviso.id !== fechado;
  $('aviso-geral').hidden = !visivel;
  if (visivel) {
    $('aviso-texto').textContent = aviso.texto;
    $('aviso-geral').dataset.id = aviso.id;
  }
}
$('aviso-fechar').onclick = () => {
  guardar.salvar('xadrez-aviso-fechado', Number($('aviso-geral').dataset.id) || 0);
  $('aviso-geral').hidden = true;
};
fetch('/api/aviso').then((r) => r.json()).then(mostrarAvisoGeral).catch(() => {});

/* ============================================================
   CONFETE
============================================================ */
function confete() {
  const canvas = document.createElement('canvas');
  canvas.className = 'confete';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const W = (canvas.width = innerWidth);
  const H = (canvas.height = innerHeight);
  const cores = ['#ffd76a', '#5fb35a', '#4fa3ff', '#ff6b6b', '#c77dff', '#ffffff'];
  const pedacos = Array.from({ length: 160 }, () => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.3,
    y: H * 0.35,
    vx: (Math.random() - 0.5) * 16,
    vy: -Math.random() * 15 - 4,
    r: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.4,
    w: 6 + Math.random() * 6,
    h: 8 + Math.random() * 8,
    cor: cores[Math.floor(Math.random() * cores.length)],
  }));
  const inicio = performance.now();
  function quadro(agora) {
    const t = agora - inicio;
    ctx.clearRect(0, 0, W, H);
    for (const p of pedacos) {
      p.vy += 0.35;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t / 3500);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.cor;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (t < 3500) requestAnimationFrame(quadro);
    else canvas.remove();
  }
  requestAnimationFrame(quadro);
}

/* ============================================================
   APELIDO
============================================================ */
$('apelido').value = guardar.ler('xadrez-nome', '');
$('apelido').oninput = () => guardar.salvar('xadrez-nome', $('apelido').value.trim());
function meuNome() {
  let nome = $('apelido').value.trim();
  if (!nome) {
    nome = 'Jogador' + Math.floor(100 + Math.random() * 900);
    $('apelido').value = nome;
    guardar.salvar('xadrez-nome', nome);
  }
  return nome.slice(0, 16);
}

/* ============================================================
   TELAS E MENU
============================================================ */
function mostrar(tela) {
  $('menu').hidden = tela !== 'menu';
  $('jogo').hidden = tela !== 'jogo';
}

function escolherModo(m) {
  document.querySelectorAll('[data-modo]').forEach((b) => b.classList.toggle('ativo', b.dataset.modo === m));
  $('opcoes-bot').hidden = m !== 'bot';
  $('opcoes-local').hidden = m !== 'local';
  $('opcoes-online').hidden = m !== 'online';
  $('opcoes-problema').hidden = m !== 'problema';
  $('opcoes-abertura').hidden = m !== 'abertura';
  if (m === 'problema') { atualizarProgressoProblemas(); carregarRecordeRush(); }
  if (m === 'abertura') prepararMenuAberturas();
}
document.querySelectorAll('[data-modo]').forEach((botao) => {
  botao.onclick = () => escolherModo(botao.dataset.modo);
});

$('btn-iniciar-bot').onclick = () => iniciarBot();
$('btn-iniciar-local').onclick = () => iniciarLocal();
$('btn-iniciar-problema').onclick = () => {
  const filtro = Number($('filtro-problemas').value);
  const ok = (p, i) => !resolvidos.has(i) && (!filtro || p.n === filtro);
  const proximo = PROBLEMAS.findIndex(ok);
  iniciarProblema(proximo === -1 ? 0 : proximo);
};
$('filtro-problemas').onchange = () => atualizarProgressoProblemas();

/* ---------- Problema do dia (o mesmo para todo mundo, muda à meia-noite de Brasília) ---------- */
let problemaDoDia = false; // o problema aberto agora é o do dia?
const hojeBrasil = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
function indiceDoDia(data = hojeBrasil()) {
  let h = 0;
  for (const c of data) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % PROBLEMAS.length;
}
// Sequência de dias: da conta (se logado) ou deste aparelho
function estadoDoDia() {
  const ontem = new Date(Date.now() - 86400000);
  const ontemBr = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(ontem);
  const d = conta ? { data: conta.problema_dia_data, seq: conta.problema_dia_seq } : guardar.ler('xadrez-dia', { data: null, seq: 0 });
  const feitoHoje = d.data === hojeBrasil();
  const seq = feitoHoje || d.data === ontemBr ? d.seq : 0;
  return { feitoHoje, seq };
}
function atualizarInfoDoDia() {
  const { feitoHoje, seq } = estadoDoDia();
  const p = PROBLEMAS[indiceDoDia()];
  $('dia-info').textContent = (feitoHoje ? '✅ Resolvido hoje! Volte amanhã' : `Mate em ${p.n} · resolva para manter a sequência`) +
    (seq ? ` · 🔥 ${seq} dia${seq > 1 ? 's' : ''} seguido${seq > 1 ? 's' : ''}` : '');
}
$('btn-problema-dia').onclick = () => {
  iniciarProblema(indiceDoDia());
  problemaDoDia = true;
  $('info').textContent = `📅 Problema do dia (${new Date().toLocaleDateString('pt-BR')}) · mate em ${PROBLEMAS[problemaAtual].n}`;
};
async function registrarProblemaDoDia() {
  if (conta) {
    try { conta = (await api('/progresso/problema-dia', {})).usuario; } catch { /* tenta de novo amanhã */ }
  } else {
    const { feitoHoje, seq } = estadoDoDia();
    if (!feitoHoje) guardar.salvar('xadrez-dia', { data: hojeBrasil(), seq: seq + 1 });
  }
  const { seq } = estadoDoDia();
  if (seq > 1) setTimeout(() => avisar(`🔥 ${seq} dias seguidos resolvendo o problema do dia!`), 800);
}

/* ---------- Aulas ---------- */
function abrirAula(i) {
  const aula = AULAS[i];
  document.querySelectorAll('.aula-btn').forEach((b, j) => b.classList.toggle('ativa', i === j));
  const el = $('aula-conteudo');
  el.innerHTML = '';
  const h = document.createElement('h3');
  h.textContent = `${aula.icone} ${aula.titulo}`;
  el.appendChild(h);
  for (const bloco of aula.blocos) {
    if (bloco.texto) {
      const p = document.createElement('p');
      p.textContent = bloco.texto;
      el.appendChild(p);
    } else if (bloco.tabuleiro) {
      const fig = document.createElement('figure');
      const tab = document.createElement('div');
      tab.className = 'tabuleiro-mini aula-tab';
      const { fen, casa, legenda } = bloco.tabuleiro;
      const g = new Chess(fen);
      const pontos = casa ? g.moves({ square: casa, verbose: true }).map((m) => m.to) : [];
      desenharMini(tab, fen, 'w', { pontos, destaque: casa });
      const cap = document.createElement('figcaption');
      cap.textContent = legenda;
      fig.append(tab, cap);
      el.appendChild(fig);
    } else if (bloco.abertura) {
      const b = document.createElement('button');
      b.className = 'abertura-btn';
      b.textContent = `▶ ${bloco.abertura.nome}  ·  ${bloco.abertura.lances.slice(0, 4).join(' ')}…`;
      b.onclick = () => {
        $('aulas').hidden = true;
        abrirReplay({ historico: bloco.abertura.lances, brancas: 'Brancas', pretas: 'Pretas', titulo: `📖 ${bloco.abertura.nome}` });
        irPara(0);
        $('replay-fechar').onclick = () => { $('replay').hidden = true; $('aulas').hidden = false; voltarFecharReplayPadrao(); };
      };
      el.appendChild(b);
    }
  }
  el.scrollTop = 0;
}
function voltarFecharReplayPadrao() {
  $('replay-fechar').onclick = () => {
    rp.analisando = false;
    $('replay').hidden = true;
  };
}
$('btn-aulas').onclick = () => {
  const lista = $('aulas-lista');
  if (!lista.children.length) {
    AULAS.forEach((a, i) => {
      const b = document.createElement('button');
      b.className = 'aula-btn';
      b.textContent = `${a.icone} ${a.titulo}`;
      b.onclick = () => abrirAula(i);
      lista.appendChild(b);
    });
  }
  $('aulas').hidden = false;
  abrirAula(0);
};
$('aulas-fechar').onclick = () => ($('aulas').hidden = true);
/* ---------- ⚡ Partida rápida ---------- */
let naFila = null;     // o que mandamos ao servidor (para reenviar se a conexão cair)
let filaTimer = null;
$('btn-rapida').onclick = () => {
  const [minutos, incremento] = $('relogio-online').value.split('+').map(Number);
  salaAtual = null;
  naFila = { nome: meuNome(), id: meuId, sessao: minhaSessao, minutos, incremento };
  const s = conectar();
  if (s.connected) s.emit('fila-entrar', naFila);
  $('fila').hidden = false;
  const inicio = Date.now();
  const relogioTexto = minutos ? `⏱ ${minutos} min${incremento ? ` + ${incremento}s` : ''}` : 'sem relógio';
  const atualizar = () => {
    const s2 = Math.floor((Date.now() - inicio) / 1000);
    $('fila-info').textContent = `${relogioTexto} · esperando há ${s2}s` +
      (s2 > 30 ? ' · Dica: chame um amigo pelo link de convite!' : '');
  };
  atualizar();
  clearInterval(filaTimer);
  filaTimer = setInterval(atualizar, 1000);
};
function sairDaFila(avisarServidor = true) {
  if (naFila && avisarServidor && socket) socket.emit('fila-sair');
  naFila = null;
  clearInterval(filaTimer);
  $('fila').hidden = true;
}
$('fila-cancelar').onclick = () => sairDaFila(true);

$('btn-criar').onclick = () => {
  const [minutos, incremento] = $('relogio-online').value.split('+').map(Number);
  salaAtual = null;
  conectar().emit('criar-sala', { nome: meuNome(), id: meuId, sessao: minhaSessao, minutos, incremento, variante: $('variante-online').value });
};

// Explicação da variante escolhida (embaixo do botão)
document.querySelectorAll('.variante-sel').forEach((sel) => {
  const desc = sel.closest('.opcoes').querySelector('.variante-desc');
  const mostrar = () => {
    const v = VARIANTES[sel.value];
    desc.textContent = v.desc ? `${v.icone} ${v.desc}${sel.id === 'variante-online' ? ' (não vale ELO)' : ''}` : '';
    if (sel.id === 'variante-online') $('btn-rapida').disabled = sel.value !== 'normal'; // partida rápida é só no normal
  };
  sel.onchange = mostrar;
  mostrar();
});
$('btn-entrar').onclick = () => {
  const codigo = $('codigo').value.trim().toUpperCase();
  if (codigo) entrarNaSala(codigo);
};
$('codigo').onkeydown = (e) => { if (e.key === 'Enter') $('btn-entrar').click(); };

$('btn-novo').onclick = () => {
  // Partida do editor recomeça da mesma posição (e com a mesma cor)
  const doEditor = fenInicial && variante === 'normal';
  if (modo === 'bot') iniciarBot(doEditor ? fenInicial : null, doEditor ? minhaCor : null);
  else if (modo === 'local') iniciarLocal(doEditor ? fenInicial : null);
  else if (modo === 'problema') iniciarProblema(problemaAtual);
  else if (modo === 'abertura') iniciarAbertura();
};
$('btn-proximo').onclick = () => iniciarProblema((problemaAtual + 1) % PROBLEMAS.length);
$('btn-girar').onclick = () => { if (!girando) girarAnimado(); };
$('btn-auto').onclick = () => {
  autoGiro = !autoGiro;
  atualizarBotaoAuto();
  if (autoGiro && !girando) girarParaProximoJogador(0);
};
function atualizarBotaoAuto() {
  $('btn-auto').textContent = `🔄 Giro automático: ${autoGiro ? 'ligado' : 'desligado'}`;
}
$('btn-menu').onclick = voltarAoMenu;
$('btn-desistir').onclick = async () => {
  const podeCorresp = modo === 'corresp' && corresp?.estado === 'andamento'; // na correspondência dá para desistir na vez do outro
  if ((!ativo && !podeCorresp) || jogo.isGameOver()) return;
  const r = await perguntar('Tem certeza que quer desistir?', 'Desistir', 'Continuar jogando');
  if (!r || (!ativo && !podeCorresp)) return;
  if (modo === 'corresp') {
    try { avisar((await api(`/corresp/${corresp.id}/desistir`, {})).texto); } catch (err) { avisar(err.message); }
    return abrirCorresp(corresp.id);
  }
  if (modo === 'online') socket.emit('desistir');
  else if (modo === 'bot') terminar(`Você desistiu. ${nomeDaCor(oposta(minhaCor))} venceram.`, oposta(minhaCor));
};
$('btn-empate').onclick = () => {
  if (modo !== 'online' || !ativo || empateEnviado) return;
  empateEnviado = true;
  socket.emit('propor-empate');
  avisar('Proposta de empate enviada. Aguardando resposta...');
  atualizarBotoes();
};
$('btn-revanche').onclick = () => {
  if (modo !== 'online' || revancheEnviada) return;
  revancheEnviada = true;
  socket.emit('revanche');
  avisar('Pedido de revanche enviado!');
  atualizarBotoes();
};
$('btn-desfazer').onclick = desfazer;
$('btn-dica').onclick = mostrarDica;

$('btn-copiar').onclick = async () => {
  const link = linkDaSala();
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ title: 'Xadrez', text: 'Bora jogar xadrez comigo!', url: link });
      return;
    }
    await navigator.clipboard.writeText(link);
    avisar('Link copiado! Mande para seu amigo. 📋');
  } catch {
    prompt('Copie o link:', link);
  }
};

function voltarAoMenu() {
  fecharDialogo();
  pararRush();
  corresp = null;
  treino = null;
  assistindo = null;
  salaDeTorneio = null;
  if (socket) {
    socket.emit('sair-sala');
    // Com conta, a conexão continua aberta para receber convites dos amigos
    if (!conta) {
      socket.disconnect();
      socket = null;
    }
  }
  salaAtual = null;
  amigoParaConvidar = null;
  premove = null;
  sairDaFila(false);
  try { sessionStorage.removeItem('xadrez-sala'); } catch { /* ok */ }
  history.replaceState(null, '', location.pathname);
  partidaId++;
  ativo = false;
  pensando = false;
  girando = false;
  relogio.rodando = false;
  mostrar('menu');
}

function prepararTelaDeJogo() {
  selecionada = null;
  destinos = [];
  ultima = null;
  dica = null;
  pensando = false;
  girando = false;
  empateEnviado = false;
  revancheEnviada = false;
  fimExtra = null;
  ultimoVencedor = undefined;
  premove = null;
  partidaId++;
  $('btn-auto').hidden = modo !== 'local';
  $('btn-girar').hidden = modo === 'problema';
  atualizarBotaoAuto();
  $('info').textContent = '';
  $('elo-mudanca').hidden = true;
  $('espectadores').hidden = true;
  $('convite').hidden = true;
  $('chat').hidden = modo !== 'online';
  $('chat-form').hidden = !!assistindo; // quem assiste só lê o chat
  mostrar('jogo');
}

function iniciarRelogio(valor) {
  const [min, inc] = String(valor || '0+0').split('+').map(Number);
  relogio = { ligado: min > 0, w: min * 60000, b: min * 60000, inc: (inc || 0) * 1000, vez: 'w', desde: performance.now(), rodando: min > 0 };
}

/* ============================================================
   INICIAR PARTIDAS
============================================================ */
// Posição de onde a partida começou (null = posição normal). Vem do ✏️ Editor ou do Xadrez 960.
let fenInicial = null;
// Variante da partida atual (normal, 960, reimorro, 3xeques, atomico) e o placar de xeques (3 Xeques)
let variante = 'normal';
let estadoVar = { xeques: { w: 0, b: 0 } };
const semDesfazer = () => variante === 'atomico' || variante === '3xeques'; // explosões e xeques não dá para voltar

function iniciarLocal(fen = null) {
  modo = 'local';
  variante = typeof fen === 'string' ? 'normal' : $('variante-local').value;
  estadoVar = { xeques: { w: 0, b: 0 } };
  fenInicial = typeof fen === 'string' ? fen : ehVariante(variante) && variante === '960' ? fenInicialDa('960') : null;
  jogo = fenInicial ? new Chess(fenInicial) : new Chess();
  orientacao = 'w';
  ativo = true;
  prepararTelaDeJogo();
  iniciarRelogio($('relogio-local').value);
  $('info').textContent = (ehVariante(variante) ? `${VARIANTES[variante].icone} ${VARIANTES[variante].nome} · ` : '') + 'Dois jogadores no mesmo aparelho. O tabuleiro gira a cada jogada.';
  SONS.inicio();
  renderizar();
  atualizarStatus();
}

// Bot "do meu nível": ELO 0–299 → nível 2, e sobe 1 nível a cada 200 pontos (1700+ → nível 10)
function nivelPeloElo() {
  if (!conta) return 4;
  const elo = Number(conta.elo) || 0;
  return Math.max(2, Math.min(10, 2 + Math.floor((elo - 100) / 200)));
}

function iniciarBot(fen = null, corForcada = null) {
  modo = 'bot';
  variante = typeof fen === 'string' ? 'normal' : $('variante-bot').value;
  estadoVar = { xeques: { w: 0, b: 0 } };
  fenInicial = typeof fen === 'string' ? fen : variante === '960' ? fenInicialDa('960') : null;
  minhaCor = corForcada || ($('cor-bot').value === 'aleatorio' ? (Math.random() < 0.5 ? 'w' : 'b') : $('cor-bot').value);
  const peloElo = $('nivel-bot').value === 'elo';
  nivel = peloElo ? nivelPeloElo() : Number($('nivel-bot').value);
  orientacao = minhaCor;
  jogo = fenInicial ? new Chess(fenInicial) : new Chess();
  ativo = true;
  prepararTelaDeJogo();
  iniciarRelogio($('relogio-bot').value);
  $('info').textContent = (ehVariante(variante) ? `${VARIANTES[variante].icone} ${VARIANTES[variante].nome} · ` : '') + `Você joga de ${minhaCor === 'w' ? 'brancas' : 'pretas'}.` +
    (peloElo ? (conta ? ` 🎯 Bot nível ${nivel}, escolhido pelo seu ELO (${conta.elo ?? 0}).` : ` 🎯 Bot nível ${nivel}. Entre na sua conta para o bot seguir o seu ELO.`) : '');
  SONS.inicio();
  renderizar();
  atualizarStatus();
  if (jogo.turn() !== minhaCor) jogarBot();
}

function iniciarProblema(i, ehRush = false) {
  if (!ehRush) pararRush();
  modo = 'problema';
  variante = 'normal';
  problemaAtual = i;
  problemaDoDia = false;
  const p = PROBLEMAS[i];
  jogo = new Chess(p.fen);
  minhaCor = jogo.turn();
  orientacao = minhaCor;
  lancesRestantes = p.n;
  ativo = true;
  prepararTelaDeJogo();
  relogio = { ligado: false, rodando: false };
  $('info').textContent = `Problema ${i + 1} de ${PROBLEMAS.length}: ${p.nome} ${resolvidos.has(i) ? '✅' : ''}`;
  renderizar();
  atualizarStatus();
}

function atualizarProgressoProblemas() {
  $('progresso-problemas').textContent = `${resolvidos.size} de ${PROBLEMAS.length} resolvidos`;
  atualizarInfoDoDia();
  // Grade com todos os problemas (verde = resolvido)
  const filtro = Number($('filtro-problemas').value);
  const grade = $('grade-problemas');
  grade.innerHTML = '';
  PROBLEMAS.forEach((p, i) => {
    if (filtro && p.n !== filtro) return;
    const b = document.createElement('button');
    b.className = 'prob' + (resolvidos.has(i) ? ' feito' : '') + (p.n === 2 ? ' m2' : '');
    b.textContent = i + 1;
    b.title = `${p.nome}${resolvidos.has(i) ? ' ✅' : ''}`;
    b.onclick = () => iniciarProblema(i);
    grade.appendChild(b);
  });
}

/* ============================================================
   TABULEIRO
============================================================ */
function animacoesDoLance(from, to) {
  const lista = [{ from, to }];
  const p = jogo.get(to);
  if (p && p.type === 'k' && Math.abs(COLUNAS.indexOf(from[0]) - COLUNAS.indexOf(to[0])) === 2) {
    const linha = from[1];
    const ladoDoRei = to[0] === 'g';
    lista.push({ from: (ladoDoRei ? 'h' : 'a') + linha, to: (ladoDoRei ? 'f' : 'd') + linha });
  }
  return lista;
}

function renderizar(animacoes = []) {
  const tab = $('tabuleiro');
  const origens = animacoes.map((a) => {
    const el = tab.querySelector(`[data-casa="${a.from}"]`);
    return el ? el.getBoundingClientRect() : null;
  });

  tab.innerHTML = '';
  const linhas = orientacao === 'w' ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
  const colunas = orientacao === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  const emXeque = jogo.inCheck() ? jogo.turn() : null;

  for (const r of linhas) {
    for (const c of colunas) {
      const casa = COLUNAS[c] + r;
      const div = document.createElement('div');
      div.className = 'casa ' + ((c + r) % 2 === 1 ? 'escura' : 'clara');
      div.dataset.casa = casa;

      const peca = jogo.get(casa);
      if (casa === selecionada) div.classList.add('selecionada');
      if (ultima && (casa === ultima.from || casa === ultima.to)) div.classList.add('ultima');
      if (dica && (casa === dica.from || casa === dica.to)) div.classList.add('dica');
      if (premove && (casa === premove.from || casa === premove.to)) div.classList.add('premove');
      if (peca && peca.type === 'k' && peca.color === emXeque) div.classList.add('xeque');

      const destino = destinos.find((m) => m.to === casa);
      if (destino) {
        div.classList.add('destino');
        if (peca || destino.flags.includes('e')) div.classList.add('captura');
      }

      if (peca) {
        const span = document.createElement('span');
        span.className = 'peca ' + (peca.color === 'w' ? 'branca' : 'preta');
        span.innerHTML = svgPeca(peca.type);
        div.appendChild(span);
      }

      if (c === colunas[0]) div.appendChild(coordenada(String(r), 'rank'));
      if (r === linhas[7]) div.appendChild(coordenada(COLUNAS[c], 'file'));

      tab.appendChild(div);
    }
  }

  animacoes.forEach((a, i) => {
    const de = origens[i];
    const peca = tab.querySelector(`[data-casa="${a.to}"] .peca`);
    if (!de || !peca) return;
    const para = peca.parentElement.getBoundingClientRect();
    peca.style.transition = 'none';
    peca.style.zIndex = '20';
    peca.style.transform = `translate(${de.left - para.left}px, ${de.top - para.top}px)`;
    peca.getBoundingClientRect();
    peca.style.transition = `transform ${ANIMACAO_MS}ms cubic-bezier(0.22, 0.8, 0.3, 1)`;
    peca.style.transform = 'translate(0, 0)';
    setTimeout(() => {
      peca.style.zIndex = '';
      peca.style.transition = '';
      peca.style.transform = '';
    }, ANIMACAO_MS + 50);
  });

  atualizarJogadores();
}

function girarAnimado() {
  const id = partidaId;
  const tab = $('tabuleiro');
  girando = true;
  const opcoes = { duration: GIRO_MS, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' };
  const giro = tab.animate(
    [
      { transform: 'rotate(0deg) scale(1)' },
      { transform: 'rotate(90deg) scale(0.72)', offset: 0.5 },
      { transform: 'rotate(180deg) scale(1)' },
    ],
    opcoes
  );
  tab.querySelectorAll('.peca').forEach((p) =>
    p.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-180deg)' }], opcoes));
  tab.querySelectorAll('.coord').forEach((c) =>
    c.animate([{ opacity: 1 }, { opacity: 0 }], opcoes));

  return new Promise((resolve) => {
    giro.onfinish = () => {
      if (id === partidaId) {
        orientacao = orientacao === 'w' ? 'b' : 'w';
        renderizar();
        girando = false;
      }
      giro.cancel();
      resolve();
    };
  });
}

async function girarParaProximoJogador(pausa) {
  if (modo !== 'local' || !autoGiro || !ativo || jogo.isGameOver() || orientacao === jogo.turn()) return;
  const id = partidaId;
  girando = true;
  await new Promise((r) => setTimeout(r, pausa));
  if (id !== partidaId) return;
  if (!autoGiro) {
    girando = false;
    return;
  }
  await girarAnimado();
}

function coordenada(texto, tipo) {
  const s = document.createElement('span');
  s.className = 'coord ' + tipo;
  s.textContent = texto;
  return s;
}

/* ---------- Ligas de ELO (todo mundo começa com 0, como Iniciante) ---------- */
const LIGAS = [
  { min: 0, nome: 'Iniciante', icone: '🪵' },
  { min: 100, nome: 'Bronze', icone: '🥉' },
  { min: 300, nome: 'Prata', icone: '🥈' },
  { min: 600, nome: 'Ouro', icone: '🥇' },
  { min: 1000, nome: 'Platina', icone: '💠' },
  { min: 1500, nome: 'Diamante', icone: '💎' },
  { min: 2000, nome: 'Mestre', icone: '👑' },
];
const liga = (elo) => [...LIGAS].reverse().find((l) => elo >= l.min) || LIGAS[0];
const eloTexto = (elo) => `${liga(elo).icone} ${elo}`;

const oposta = (cor) => (cor === 'w' ? 'b' : 'w');
const nomeDaCor = (cor) => (cor === 'w' ? 'Brancas' : 'Pretas');

function nomeDoJogador(cor) {
  const eu = $('apelido').value.trim() || 'Você';
  if (modo === 'bot') return cor === minhaCor ? eu : `🤖 Bot (${NOMES_NIVEL[nivel]})`;
  if (modo === 'online') {
    const vazio = jogo.history().length || fimExtra ? 'Saiu da sala' : 'Aguardando...';
    const j = nomesOnline[cor];
    const n = (j?.avatar ? j.avatar + ' ' : '') + (j?.nome || (cor === minhaCor ? eu : vazio)) + (j && !j.conta ? ' (convidado)' : '');
    const elo = j?.conta && j.elo != null ? ` · ${eloTexto(j.elo)}` : '';
    return (cor === minhaCor ? `${n} (você)` : n) + elo;
  }
  if (modo === 'problema') return cor === minhaCor ? eu : 'Defesa';
  if (modo === 'abertura') return cor === minhaCor ? eu : '📖 Livro de aberturas';
  if (modo === 'corresp' && corresp) return `${cor === 'w' ? corresp.branco_nome : corresp.preto_nome}${cor === minhaCor ? ' (você)' : ''}`;
  return nomeDaCor(cor);
}

function contarPecas(g) {
  const cont = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } };
  for (const linha of g.board()) {
    for (const c of linha) if (c && c.type !== 'k') cont[c.color][c.type]++;
  }
  return cont;
}

function analisarMaterial() {
  const cont = contarPecas(jogo);
  // Partida do editor: o "conjunto inicial" é o que havia na posição montada
  const inicio = fenInicial && (modo === 'bot' || modo === 'local') ? contarPecas(new Chess(fenInicial)) : null;
  const res = {};
  for (const cor of ['w', 'b']) {
    const c = cont[cor];
    const INICIAL = inicio ? inicio[cor] : INICIAL_PADRAO;
    let promovidas = 0;
    for (const t of ['n', 'b', 'r', 'q']) promovidas += Math.max(0, c[t] - INICIAL[t]);
    const perdidas = [];
    for (const t of ['q', 'r', 'b', 'n']) {
      for (let i = 0; i < Math.max(0, INICIAL[t] - c[t]); i++) perdidas.push(t);
    }
    for (let i = 0; i < Math.max(0, INICIAL.p - c.p - promovidas); i++) perdidas.push('p');
    const pontos = Object.keys(PONTOS).reduce((soma, t) => soma + c[t] * PONTOS[t], 0);
    res[cor] = { perdidas, pontos };
  }
  return res;
}

function emAndamento() {
  return ativo && !jogo.isGameOver();
}

function atualizarBotoes() {
  const online = modo === 'online';
  const terminou = !emAndamento();
  if (assistindo) {
    // Só olhando: quase nenhum botão
    for (const id of ['btn-novo', 'btn-proximo', 'btn-desfazer', 'btn-dica', 'btn-desistir', 'btn-empate', 'btn-revanche', 'btn-auto']) $(id).hidden = true;
    $('btn-rever').hidden = !(terminou && jogo.history().length > 0);
    return;
  }
  $('btn-novo').hidden = online;
  $('btn-novo').textContent = modo === 'problema' ? '↻ Tentar de novo' : '↻ Novo jogo';
  $('btn-proximo').hidden = modo !== 'problema';
  $('btn-rever').hidden = !(terminou && modo !== 'problema' && jogo.history().length > 0);
  $('btn-desfazer').hidden = online || modo === 'problema' || semDesfazer();
  $('btn-dica').hidden = online;
  $('btn-dica').disabled = terminou || pensando;
  $('btn-desistir').hidden = !(online || modo === 'bot');
  $('btn-desistir').disabled = terminou;
  $('btn-empate').hidden = !online;
  $('btn-empate').disabled = terminou || empateEnviado;
  const podeRevanche = online && salaAtual && !salaDeTorneio && terminou && nomesOnline.w && nomesOnline.b && jogo.history().length + (fimExtra ? 1 : 0) > 0;
  $('btn-revanche').hidden = !podeRevanche;
  $('btn-revanche').disabled = revancheEnviada;
  if (modo === 'abertura') {
    $('btn-desfazer').hidden = true;
    $('btn-rever').hidden = true;
    $('btn-novo').textContent = '↻ Recomeçar';
  }
  if (modo === 'corresp') {
    for (const id of ['btn-novo', 'btn-desfazer', 'btn-dica', 'btn-empate']) $(id).hidden = true;
    $('btn-desistir').hidden = corresp?.estado !== 'andamento';
    $('btn-desistir').disabled = false;
    $('btn-rever').hidden = !(corresp?.estado === 'terminada' && jogo.history().length);
  }
  // Puzzle Rush: sem dica, sem tentar de novo, sem pular
  if (rush) for (const id of ['btn-novo', 'btn-proximo', 'btn-dica', 'btn-rever']) $(id).hidden = true;
}

function atualizarJogadores() {
  const topo = orientacao === 'w' ? 'b' : 'w';
  const material = analisarMaterial();
  for (const [id, cor] of [['jog-topo', topo], ['jog-base', orientacao]]) {
    const el = $(id);
    const op = oposta(cor);
    el.dataset.cor = cor;
    el.dataset.modo = modo;
    el.dataset.bot = modo === 'bot' && cor !== minhaCor ? '1' : '0';
    el.querySelector('.nome').textContent = nomeDoJogador(cor);
    // No online, clicar no nome de quem tem conta abre o perfil
    const jog = modo === 'online' ? nomesOnline[cor] : null;
    el.querySelector('.nome').classList.toggle('clicavel', !!jog?.conta);
    el.querySelector('.nome').onclick = jog?.conta ? () => abrirPerfilPublico(jog.nome) : null;
    el.classList.toggle('vez', emAndamento() && jogo.turn() === cor);
    el.classList.toggle('offline', modo === 'online' && nomesOnline[cor] && !nomesOnline[cor].conectado);
    el.querySelector('.capturadas').innerHTML = material[op].perdidas
      .map((t) => `<span class="peca mini ${op === 'w' ? 'branca' : 'preta'}">${svgPeca(t)}</span>`)
      .join('');
    const vantagem = material[cor].pontos - material[op].pontos;
    el.querySelector('.vantagem').textContent = vantagem > 0 ? `+${vantagem}` : '';
  }
  desenharRelogios();
  atualizarBotoes();
}

/* ============================================================
   RELÓGIO
============================================================ */
function tempoDe(cor) {
  if (!relogio.ligado) return null;
  let t = relogio[cor];
  if (relogio.rodando && relogio.vez === cor) t -= performance.now() - relogio.desde;
  return Math.max(0, t);
}

function formatarTempo(ms) {
  const s = Math.ceil(ms / 1000);
  if (ms < 10000) return (ms / 1000).toFixed(1);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

let ultimoTic = 0;
function desenharRelogios() {
  for (const id of ['jog-topo', 'jog-base']) {
    const el = $(id);
    const span = el.querySelector('.relogio');
    const t = tempoDe(el.dataset.cor);
    span.hidden = t === null;
    if (t === null) continue;
    span.textContent = formatarTempo(t);
    span.classList.toggle('pouco', t < 20000);
    span.classList.toggle('correndo', relogio.rodando && relogio.vez === el.dataset.cor);
  }
}

// Depois de um lance (bot/local): desconta o tempo de quem jogou e passa a vez
function trocarRelogio() {
  if (!relogio.ligado || !relogio.rodando) return;
  const agora = performance.now();
  const quem = relogio.vez;
  relogio[quem] = Math.max(0, relogio[quem] - (agora - relogio.desde)) + relogio.inc;
  relogio.vez = jogo.turn();
  relogio.desde = agora;
}

function pararRelogio() {
  if (!relogio.ligado || !relogio.rodando) return;
  relogio[relogio.vez] = tempoDe(relogio.vez);
  relogio.rodando = false;
}

setInterval(() => {
  if (!relogio.ligado || $('jogo').hidden) return;
  desenharRelogios();
  if (!relogio.rodando || !ativo) return;
  const t = tempoDe(relogio.vez);
  // tique-taque nos últimos 10 segundos de quem está jogando aqui
  const souEu = modo === 'local' || relogio.vez === minhaCor;
  if (souEu && t < 10000 && t > 0 && Math.ceil(t / 1000) !== ultimoTic) {
    ultimoTic = Math.ceil(t / 1000);
    SONS.tic();
  }
  if (t <= 0 && modo !== 'online') {
    const perdeu = relogio.vez;
    terminar(`Tempo esgotado! ${nomeDaCor(oposta(perdeu))} venceram. ⏰`, oposta(perdeu));
  }
}, 100);

/* ---------- Janelas de pergunta e avisos ---------- */
let fecharDialogo = () => {};

function perguntar(texto, textoSim, textoNao) {
  return new Promise((resolve) => {
    fecharDialogo();
    $('dialogo-texto').textContent = texto;
    $('dialogo-sim').textContent = textoSim;
    $('dialogo-nao').textContent = textoNao;
    const fechar = (resposta) => {
      $('dialogo').hidden = true;
      fecharDialogo = () => {};
      resolve(resposta);
    };
    $('dialogo-sim').onclick = () => fechar(true);
    $('dialogo-nao').onclick = () => fechar(false);
    fecharDialogo = () => fechar(null);
    $('dialogo').hidden = false;
  });
}

let temporizadorAviso;
function avisar(texto) {
  const el = $('aviso');
  el.textContent = texto;
  el.hidden = false;
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => (el.hidden = true), 3500);
}

function minhaVez() {
  return modo === 'local' || jogo.turn() === minhaCor;
}

/* ============================================================
   JOGADAS
============================================================ */
/* ---------- Pré-lance: marcar a próxima jogada enquanto o oponente pensa ---------- */
let premove = null; // { from, to }
const podePremove = () => (modo === 'online' || modo === 'bot') && ativo && !jogo.isGameOver() && jogo.turn() !== minhaCor;

// Lances da minha peça como se fosse a minha vez (para escolher o pré-lance)
function lancesSeFosseMinhaVez(casa) {
  const partes = jogo.fen().split(' ');
  partes[1] = minhaCor;
  partes[3] = '-';
  try {
    return new Chess(partes.join(' ')).moves({ square: casa, verbose: true });
  } catch {
    return [];
  }
}

function cliqueDePremove(casa) {
  if (selecionada && destinos.some((m) => m.to === casa)) {
    premove = { from: selecionada, to: casa };
    selecionada = null;
    destinos = [];
  } else if (jogo.get(casa)?.color === minhaCor && casa !== selecionada) {
    premove = null;
    selecionada = casa;
    destinos = lancesSeFosseMinhaVez(casa);
  } else {
    premove = null;
    selecionada = null;
    destinos = [];
  }
  renderizar();
}

// Chegou a minha vez: se tinha pré-lance e ele é válido, joga na hora
function tentarPremove() {
  if (!premove) return;
  const p = premove;
  premove = null;
  if (!ativo || jogo.isGameOver() || !minhaVez()) return renderizar();
  const valido = lancesLegais(jogo, variante, p.from).find((m) => m.to === p.to);
  if (!valido) return renderizar();
  setTimeout(() => {
    if (ativo && minhaVez() && !jogo.isGameOver()) executar(p.from, p.to, valido.promotion ? 'q' : undefined);
  }, ANIMACAO_MS + 30);
}

async function aoClicar(casa) {
  if (assistindo || !ativo || girando || escolhendoPromocao || jogo.isGameOver()) return;
  if (!minhaVez() || (pensando && modo === 'bot')) {
    if (podePremove()) cliqueDePremove(casa);
    return;
  }
  if (pensando) return;

  if (selecionada) {
    const alvo = destinos.filter((m) => m.to === casa);
    if (alvo.length) {
      let promocao;
      if (alvo[0].promotion) {
        escolhendoPromocao = true;
        promocao = await pedirPromocao(jogo.turn());
        escolhendoPromocao = false;
      }
      return executar(alvo[0].from, casa, promocao);
    }
  }

  const peca = jogo.get(casa);
  if (peca && peca.color === jogo.turn()) {
    selecionada = casa;
    destinos = lancesLegais(jogo, variante, casa);
  } else {
    selecionada = null;
    destinos = [];
  }
  renderizar();
}

/* ---------- Clicar ou ARRASTAR as peças (mouse e dedo) ---------- */
let arraste = null; // { origem, fantasma, x0, y0, moveu }
const casaNoPonto = (x, y) => document.elementFromPoint(x, y)?.closest?.('#tabuleiro .casa')?.dataset.casa || null;

$('tabuleiro').addEventListener('pointerdown', async (e) => {
  if (e.button !== 0) return;
  const casa = e.target.closest('.casa')?.dataset.casa;
  if (!casa) return;
  e.preventDefault();
  await aoClicar(casa);
  // Começa a arrastar se a peça clicada ficou selecionada
  if (selecionada !== casa) return;
  const peca = $('tabuleiro').querySelector(`[data-casa="${casa}"] .peca`);
  if (!peca) return;
  const r = peca.getBoundingClientRect();
  const fantasma = peca.cloneNode(true);
  fantasma.classList.add('fantasma');
  fantasma.style.width = r.width + 'px';
  fantasma.style.height = r.height + 'px';
  fantasma.style.left = e.clientX - r.width / 2 + 'px';
  fantasma.style.top = e.clientY - r.height / 2 + 'px';
  fantasma.hidden = true; // só aparece se o dedo/mouse andar um pouco
  document.body.appendChild(fantasma);
  arraste = { origem: casa, fantasma, x0: e.clientX, y0: e.clientY, moveu: false, peca };
});

window.addEventListener('pointermove', (e) => {
  if (!arraste) return;
  if (!arraste.moveu && Math.hypot(e.clientX - arraste.x0, e.clientY - arraste.y0) > 6) {
    arraste.moveu = true;
    arraste.fantasma.hidden = false;
    arraste.peca.style.opacity = '0.3';
  }
  if (arraste.moveu) {
    const f = arraste.fantasma;
    f.style.left = e.clientX - f.offsetWidth / 2 + 'px';
    f.style.top = e.clientY - f.offsetHeight / 2 + 'px';
  }
});

window.addEventListener('pointerup', (e) => {
  if (!arraste) return;
  const { origem, fantasma, moveu, peca } = arraste;
  arraste = null;
  fantasma.remove();
  peca.style.opacity = '';
  if (!moveu) return; // foi só um clique: a peça continua selecionada
  const destino = casaNoPonto(e.clientX, e.clientY);
  if (destino && destino !== origem && destinos.some((m) => m.to === destino)) aoClicar(destino);
  else renderizar();
});

// Botão direito no tabuleiro cancela o pré-lance
$('tabuleiro').addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (premove || (selecionada && !minhaVez())) {
    premove = null;
    selecionada = null;
    destinos = [];
    renderizar();
  }
});

function pedirPromocao(cor) {
  return new Promise((resolve) => {
    const lista = $('promo-opcoes');
    lista.innerHTML = '';
    for (const tipo of ['q', 'r', 'b', 'n']) {
      const b = document.createElement('button');
      b.className = 'promo-btn ' + (cor === 'w' ? 'branca' : 'preta');
      b.title = NOMES_PECA[tipo];
      b.innerHTML = svgPeca(tipo);
      b.onclick = () => {
        $('promocao').hidden = true;
        resolve(tipo);
      };
      lista.appendChild(b);
    }
    $('promocao').hidden = false;
  });
}

function executar(from, to, promotion) {
  const res = aplicarLance(jogo, { from, to, promotion }, variante, estadoVar);
  if (!res) return renderizar();
  const r = res.lance;
  ultima = { from: r.from, to: r.to };
  selecionada = null;
  destinos = [];
  dica = null;

  if (modo === 'online') socket.emit('jogada', { from, to, promotion });
  else trocarRelogio();

  renderizar(animacoesDoLance(r.from, r.to));
  somDoUltimoLance();

  if (modo === 'problema') return conferirProblema();
  if (modo === 'abertura') return conferirAbertura();
  if (modo === 'corresp') return enviarLanceCorresp(r);
  if (res.fim && modo !== 'online') return fimDaVariante(res.fim);

  atualizarStatus();
  if (modo === 'bot' && !jogo.isGameOver()) jogarBot();
  if (modo === 'local') girarParaProximoJogador(ANIMACAO_MS + PAUSA_GIRO_MS);
}

function desfazer() {
  if (pensando || girando || modo === 'online' || modo === 'problema' || modo === 'abertura' || semDesfazer() || !ativo) return;
  if (jogo.history().length === 0) return;
  jogo.undo();
  if (modo === 'bot' && jogo.turn() !== minhaCor) jogo.undo();
  ultima = null;
  selecionada = null;
  destinos = [];
  dica = null;
  if (relogio.ligado) {
    relogio.vez = jogo.turn();
    relogio.desde = performance.now();
  }
  renderizar();
  atualizarStatus();
  if (modo === 'bot' && !jogo.isGameOver() && jogo.turn() !== minhaCor) jogarBot();
  if (modo === 'local') girarParaProximoJogador(150);
}

// Fim por motivo de fora do tabuleiro (tempo, desistência). vencedor = 'w' | 'b' | null
function terminar(texto, vencedor) {
  ativo = false;
  pararRelogio();
  fimExtra = texto;
  fecharDialogo();
  atualizarStatus();
  comemorar(vencedor);
}

function comemorar(vencedor) {
  ultimoVencedor = vencedor;
  const euVenci = modo === 'local' ? vencedor !== null : vencedor === minhaCor;
  // Salva o resultado contra o bot na conta
  if (modo === 'bot' && conta && !fenInicial && !ehVariante(variante)) { // partidas do editor e variantes não contam
    const resultado = vencedor === null ? 'e' : euVenci ? 'v' : 'd';
    api('/progresso/bot', { resultado, nivel }).then((r) => (conta = r.usuario)).catch(() => {});
  }
  if (vencedor === null) SONS.empate();
  else if (euVenci) {
    if (jogo.isCheckmate()) {
      SONS.mate();
      confete();
      setTimeout(confete, 700); // xeque-mate ganha confete em dobro
    } else {
      SONS.vitoria();
      confete();
    }
    vibrar([60, 40, 60, 40, 160]);
  } else {
    SONS.derrota();
    vibrar(300);
  }
}

function atualizarStatus() {
  const vez = jogo.turn() === 'w' ? 'brancas' : 'pretas';
  let texto;
  let fim = false;

  if (fimExtra) {
    texto = fimExtra;
    fim = true;
  } else if (jogo.isCheckmate()) {
    const vencedor = oposta(jogo.turn());
    const nomeVencedor = modo === 'online' ? nomesOnline[vencedor]?.nome || 'O oponente' : nomeDoJogador(vencedor);
    if (assistindo) texto = `Xeque-mate! ${nomeVencedor} venceu. 🏆`;
    else if (modo === 'bot' || modo === 'online') texto = vencedor === minhaCor ? 'Xeque-mate! Você venceu! 🏆' : `Xeque-mate! ${nomeVencedor} venceu.`;
    else texto = `Xeque-mate! ${nomeDaCor(vencedor)} venceram. 🏆`;
    fim = true;
  } else if (jogo.isStalemate()) { texto = 'Empate por afogamento.'; fim = true; }
  else if (jogo.isThreefoldRepetition()) { texto = 'Empate por repetição de posição.'; fim = true; }
  else if (jogo.isInsufficientMaterial()) { texto = 'Empate por material insuficiente.'; fim = true; }
  else if (jogo.isDraw()) { texto = 'Empate.'; fim = true; }
  else if (modo === 'corresp' && corresp) {
    texto = corresp.estado !== 'andamento' ? 'Partida encerrada.'
      : jogo.turn() === minhaCor && ativo ? `Sua vez! Você tem ${prazoTexto(corresp.prazo)} para jogar.` + (jogo.inCheck() ? ' Xeque!' : '')
        : `Vez de ${corresp.oponente}. Prazo dele(a): ${prazoTexto(corresp.prazo)}. Você será avisado. 📨`;
  } else if (modo === 'abertura' && treino) {
    texto = minhaVez() ? `Sua vez! Qual é o próximo lance da ${treino.nome}? (${Math.ceil((treino.idx + 1) / 2)}º lance)` : '📖 O livro responde...';
  } else if (modo === 'problema') {
    texto = `${nomeDaCor(minhaCor)} jogam e dão mate em ${lancesRestantes}.`;
  } else if (assistindo) {
    texto = `👁 Assistindo · vez de ${nomesOnline[jogo.turn()]?.nome || vez}` + (jogo.inCheck() ? ' · Xeque!' : '');
  } else if (modo === 'online' && !ativo) {
    texto = 'Aguardando o oponente entrar...';
  } else if (modo === 'online') {
    texto = jogo.turn() === minhaCor ? 'Sua vez!' + (jogo.inCheck() ? ' Xeque!' : '') : 'Aguardando o oponente...';
  } else {
    texto = `Vez das ${vez}.` + (jogo.inCheck() ? ' Xeque!' : '');
  }

  if (variante === '3xeques' && !fim) texto += `  ·  Xeques: ⚪ ${estadoVar.xeques.w}/3  ⚫ ${estadoVar.xeques.b}/3`;

  // Fim de jogo pelo tabuleiro nos modos locais: para o relógio e comemora uma vez
  if (fim && !fimExtra && ativo && modo !== 'online' && modo !== 'problema' && modo !== 'abertura' && modo !== 'corresp') {
    ativo = false;
    pararRelogio();
    comemorar(jogo.isCheckmate() ? oposta(jogo.turn()) : null);
  }

  $('status').textContent = texto;
  $('status').className = fim ? 'fim' : '';
  atualizarHistorico();
  atualizarJogadores();
}

function atualizarHistorico() {
  const el = $('historico');
  const lances = jogo.history();
  el.hidden = lances.length === 0 || modo === 'problema';
  let html = '';
  for (let i = 0; i < lances.length; i += 2) {
    html += `<span class="n">${i / 2 + 1}.</span><span class="l">${lances[i]}</span>`;
    if (lances[i + 1]) html += `<span class="l">${lances[i + 1]}</span>`;
  }
  el.innerHTML = html;
  el.scrollTop = el.scrollHeight;
}

/* ============================================================
   DICA
============================================================ */
function mostrarDica() {
  if (!emAndamento() || pensando || girando || !minhaVez() || modo === 'online') return;
  $('status').textContent = 'Procurando uma boa jogada... 💡';
  $('status').className = 'pensando';
  setTimeout(async () => {
    const copia = new Chess(jogo.fen());
    let san;
    if (modo === 'abertura') san = lanceEsperado();
    else if (modo === 'problema') san = copia.moves().find((m) => { copia.move(m); const ok = copia.isCheckmate() || (lancesRestantes > 1 && defesaPerde(copia, lancesRestantes - 1)); copia.undo(); return ok; });
    else {
      const r = await perguntarStockfish(jogo.fen(), { skill: 20, depth: 12, tempo: 1500 });
      san = r ? r.lance : escolherJogadaDoBot(copia, 3);
    }
    if (!san) return atualizarStatus();
    // Nas variantes, a dica respeita as regras (e mostra o lance que ganha, se houver)
    if (ehVariante(variante) && (modo === 'bot' || modo === 'local')) {
      const mv = typeof san === 'string' ? new Chess(jogo.fen()).move(san) : san;
      san = ajustarLanceDaVariante({ from: mv.from, to: mv.to, promotion: mv.promotion });
    }
    const m = copia.move(san);
    dica = { from: m.from, to: m.to };
    const id = partidaId;
    atualizarStatus();
    renderizar();
    avisar(`💡 Dica: ${m.san}`);
    setTimeout(() => {
      if (id === partidaId && dica && dica.from === m.from) {
        dica = null;
        renderizar();
      }
    }, DICA_MS);
  }, 30);
}

/* ============================================================
   PROBLEMAS
============================================================ */
// O lado da vez consegue dar mate em até n lances, não importa a defesa?
function mateEm(g, n) {
  for (const m of g.moves()) {
    g.move(m);
    const ok = g.isCheckmate() || (n > 1 && !g.isGameOver() && defesaPerde(g, n - 1));
    g.undo();
    if (ok) return true;
  }
  return false;
}
// Quem defende (lado da vez) leva mate em n, qualquer que seja a resposta?
function defesaPerde(g, n) {
  if (g.isGameOver()) return false;
  return g.moves().every((r) => {
    g.move(r);
    const x = mateEm(g, n);
    g.undo();
    return x;
  });
}

function conferirProblema() {
  const id = partidaId;
  if (rush && jogo.isCheckmate()) return respostaRush(true);
  if (jogo.isCheckmate()) {
    ativo = false;
    resolvidos.add(problemaAtual);
    guardar.salvar('xadrez-resolvidos', [...resolvidos]);
    if (conta) api('/progresso/problemas', { resolvidos: [problemaAtual] }).then((r) => (conta = r.usuario)).catch(() => {});
    $('status').textContent = 'Resolvido! Muito bem! ✅';
    $('status').className = 'fim';
    $('info').textContent = `Problema ${problemaAtual + 1} de ${PROBLEMAS.length}: ${PROBLEMAS[problemaAtual].nome} ✅`;
    if (problemaDoDia) {
      $('info').textContent = '📅 Problema do dia resolvido! ✅ Volte amanhã para um novo.';
      registrarProblemaDoDia();
    }
    SONS.vitoria();
    confete();
    atualizarJogadores();
    return;
  }

  const copia = new Chess(jogo.fen());
  if (lancesRestantes > 1 && defesaPerde(copia, lancesRestantes - 1)) {
    // Lance certo! A defesa responde com qualquer lance (todos perdem)
    lancesRestantes--;
    pensando = true;
    $('status').textContent = 'Boa! Agora a defesa responde...';
    $('status').className = 'pensando';
    setTimeout(() => {
      if (id !== partidaId) return;
      const respostas = jogo.moves();
      const r = jogo.move(respostas[Math.floor(Math.random() * respostas.length)]);
      ultima = { from: r.from, to: r.to };
      pensando = false;
      renderizar(animacoesDoLance(r.from, r.to));
      somDoUltimoLance();
      atualizarStatus();
    }, 700);
    return;
  }

  // Lance errado: volta (no Rush, perde uma vida e passa para o próximo)
  if (rush) return respostaRush(false);
  pensando = true;
  SONS.erro();
  $('status').textContent = 'Não é esse lance. Tente de novo! ❌';
  $('status').className = '';
  atualizarJogadores();
  setTimeout(() => {
    if (id !== partidaId) return;
    jogo.undo();
    ultima = null;
    pensando = false;
    renderizar();
    atualizarStatus();
  }, 900);
}

/* ============================================================
   BOT (minimax com poda alfa-beta)
============================================================ */
const VALOR = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

function avaliar(g) {
  let total = 0;
  const tab = g.board();
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) {
      const p = tab[i][j];
      if (!p) continue;
      let v = VALOR[p.type];
      const centro = 3.5 - Math.abs(3.5 - j) + (3.5 - Math.abs(3.5 - i));
      if (p.type === 'n' || p.type === 'b') v += centro * 4;
      if (p.type === 'p') {
        const avanco = p.color === 'w' ? 7 - i : i;
        v += centro * 2 + avanco * 5;
      }
      total += p.color === 'w' ? v : -v;
    }
  }
  return total;
}

function ordenar(jogadas) {
  const peso = (m) => (m.includes('x') ? 2 : 0) + (m.includes('+') ? 1 : 0);
  return jogadas.sort((a, b) => peso(b) - peso(a));
}

function minimax(g, profundidade, alfa, beta) {
  const jogadas = g.moves();
  if (jogadas.length === 0) {
    if (!g.inCheck()) return 0;
    return g.turn() === 'w' ? -100000 - profundidade : 100000 + profundidade;
  }
  if (profundidade === 0) return avaliar(g);

  ordenar(jogadas);
  if (g.turn() === 'w') {
    let melhor = -Infinity;
    for (const m of jogadas) {
      g.move(m);
      melhor = Math.max(melhor, minimax(g, profundidade - 1, alfa, beta));
      g.undo();
      alfa = Math.max(alfa, melhor);
      if (beta <= alfa) break;
    }
    return melhor;
  }
  let melhor = Infinity;
  for (const m of jogadas) {
    g.move(m);
    melhor = Math.min(melhor, minimax(g, profundidade - 1, alfa, beta));
    g.undo();
    beta = Math.min(beta, melhor);
    if (beta <= alfa) break;
  }
  return melhor;
}

function embaralhar(lista) {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}

function escolherJogadaDoBot(g, nivelBot) {
  const jogadas = g.moves();
  if (nivelBot === 1) return jogadas[Math.floor(Math.random() * jogadas.length)];

  const profundidade = nivelBot === 2 ? 2 : 3;
  const brancas = g.turn() === 'w';
  let melhorJogada = null;
  let melhorValor = brancas ? -Infinity : Infinity;

  for (const m of ordenar(embaralhar(jogadas))) {
    g.move(m);
    const valor = minimax(g, profundidade - 1, -Infinity, Infinity);
    g.undo();
    if (brancas ? valor > melhorValor : valor < melhorValor) {
      melhorValor = valor;
      melhorJogada = m;
    }
  }
  return melhorJogada;
}

/* ---------- Stockfish (motor de xadrez de verdade, roda no navegador) ---------- */
const STOCKFISH_URL = 'https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js';
// Nível 1 = jogadas aleatórias; 2 a 10 = Stockfish ficando cada vez mais forte
const NIVEIS_SF = {
  2: { skill: 0, depth: 1, tempo: 300 }, 3: { skill: 2, depth: 2, tempo: 400 }, 4: { skill: 4, depth: 3, tempo: 500 },
  5: { skill: 6, depth: 5, tempo: 700 }, 6: { skill: 9, depth: 7, tempo: 900 }, 7: { skill: 12, depth: 9, tempo: 1200 },
  8: { skill: 15, depth: 11, tempo: 1600 }, 9: { skill: 18, depth: 13, tempo: 2200 }, 10: { skill: 20, depth: 16, tempo: 3000 },
};
let sfPromessa = null;
let sfFila = Promise.resolve();

function iniciarStockfish() {
  if (sfPromessa) return sfPromessa;
  sfPromessa = new Promise((resolve, reject) => {
    try {
      const blob = new Blob([`importScripts('${STOCKFISH_URL}');`], { type: 'application/javascript' });
      const w = new Worker(URL.createObjectURL(blob));
      const desistir = setTimeout(() => reject(new Error('Stockfish demorou para carregar')), 20000);
      w.onmessage = (e) => {
        if (String(e.data).startsWith('uciok')) {
          clearTimeout(desistir);
          resolve(w);
        }
      };
      w.onerror = (e) => {
        clearTimeout(desistir);
        reject(e);
      };
      w.postMessage('uci');
    } catch (e) {
      reject(e);
    }
  });
  sfPromessa.catch(() => (sfPromessa = null)); // tenta de novo numa próxima vez
  return sfPromessa;
}

// Pergunta ao Stockfish. Devolve { lance: {from,to,promotion}, aval: {cp|mate} do ponto de vista de quem joga } ou null
function perguntarStockfish(fen, { skill = 20, depth = 12, tempo = 1500 } = {}) {
  const tarefa = sfFila.then(async () => {
    let w;
    try {
      w = await iniciarStockfish();
    } catch {
      return null;
    }
    return new Promise((resolve) => {
      let aval = null;
      const limite = setTimeout(() => w.postMessage('stop'), tempo + 4000);
      w.onmessage = (e) => {
        const linha = String(e.data);
        const m = linha.match(/score (cp|mate) (-?\d+)/);
        if (linha.startsWith('info') && m && !linha.includes('lowerbound') && !linha.includes('upperbound')) {
          aval = { tipo: m[1], valor: Number(m[2]) };
        }
        if (linha.startsWith('bestmove')) {
          clearTimeout(limite);
          const uci = linha.split(' ')[1];
          if (!uci || uci === '(none)') return resolve(null);
          resolve({ lance: { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }, aval });
        }
      };
      w.postMessage(`setoption name Skill Level value ${skill}`);
      w.postMessage(`position fen ${fen}`);
      w.postMessage(`go depth ${depth} movetime ${tempo}`);
    });
  });
  sfFila = tarefa.catch(() => null);
  return tarefa;
}

// Escolhe o lance do bot (Stockfish; se não carregar, usa o bot simples daqui)
async function lanceDoBot(fen, nivelBot) {
  const g = new Chess(fen);
  if (nivelBot <= 1) {
    const lista = g.moves({ verbose: true });
    return lista[Math.floor(Math.random() * lista.length)];
  }
  const r = await perguntarStockfish(fen, NIVEIS_SF[nivelBot] || NIVEIS_SF[5]);
  if (r) return r.lance;
  const san = escolherJogadaDoBot(g, nivelBot >= 6 ? 3 : 2);
  return g.move(san);
}

// Fim pela regra da variante (rei no centro, 3 xeques, rei explodido)
function fimDaVariante(fim) {
  const porque = MOTIVOS_VARIANTE[fim.motivo] || fim.motivo;
  let texto;
  if (modo === 'bot') texto = fim.vencedor === minhaCor ? `Você venceu: ${porque}! 🏆` : `O bot venceu: ${porque}.`;
  else texto = `${nomeDaCor(fim.vencedor)} venceram: ${porque}! 🏆`;
  terminar(texto, fim.vencedor);
}

// O bot joga xadrez normal (Stockfish), mas pega na hora um lance que ganha pela variante,
// e nunca faz um lance que a variante proíbe
function ajustarLanceDaVariante(lance) {
  if (!ehVariante(variante) || variante === '960') return lance;
  const ganha = lanceQueGanha(Chess, jogo, variante);
  if (ganha && (variante !== '3xeques' || estadoVar.xeques[jogo.turn()] >= 2)) {
    return { from: ganha.from, to: ganha.to, promotion: ganha.promotion };
  }
  const validos = lancesLegais(jogo, variante);
  if (validos.some((m) => m.from === lance.from && m.to === lance.to)) return lance;
  const m = validos[Math.floor(Math.random() * validos.length)];
  return m ? { from: m.from, to: m.to, promotion: m.promotion } : lance;
}

function jogarBot() {
  const id = partidaId;
  const inicio = Date.now();
  const atraso = relogio.ligado ? ATRASO_BOT_RELOGIO_MS : ATRASO_BOT_MS;
  pensando = true;
  $('status').textContent = 'Bot pensando... 🤔';
  $('status').className = 'pensando';
  atualizarJogadores();

  setTimeout(async () => {
    if (id !== partidaId || !ativo) return;
    const lance = await lanceDoBot(jogo.fen(), nivel);
    const resto = Math.max(0, atraso - (Date.now() - inicio));
    setTimeout(() => {
      if (id !== partidaId || !ativo || !lance) return;
      const escolhido = ajustarLanceDaVariante(lance);
      const res = aplicarLance(jogo, escolhido, variante, estadoVar);
      if (!res) return;
      const r = res.lance;
      ultima = { from: r.from, to: r.to };
      pensando = false;
      if (res.fim) {
        trocarRelogio();
        renderizar(animacoesDoLance(r.from, r.to));
        somDoUltimoLance();
        return fimDaVariante(res.fim);
      }
      selecionada = null;
      destinos = [];
      trocarRelogio();
      renderizar(animacoesDoLance(r.from, r.to));
      somDoUltimoLance();
      atualizarStatus();
      tentarPremove();
    }, resto);
  }, 60);
}

/* ============================================================
   ONLINE (Socket.IO)
============================================================ */
function linkDaSala() {
  return `${location.origin}${location.pathname}?sala=${salaAtual}`;
}

function entrarNaSala(codigo) {
  salaAtual = codigo;
  const s = conectar();
  if (s.connected) s.emit('entrar-sala', { codigo, nome: meuNome(), id: meuId, sessao: minhaSessao });
}

// Monta o jogo a partir da lista de lances (assim a lista de jogadas e as regras de empate funcionam)
function jogoDoHistorico(historico) {
  const r = reconstruir(Chess, variante, fenInicial, historico);
  estadoVar = r.estado;
  return r.chess;
}

function relogioDoServidor(r) {
  if (!r) return;
  relogio = { ligado: r.ligado, w: r.w, b: r.b, inc: 0, vez: r.vez, desde: performance.now(), rodando: r.rodando };
}

const TEXTOS_FIM = {
  mate: null, // o próprio tabuleiro explica
  afogamento: null,
  repeticao: null,
  material: null,
  empate: null,
  tempo: (v, eu) => (v === eu ? 'O tempo do oponente acabou. Você venceu! ⏰🏆' : 'Seu tempo acabou. ⏰'),
  desistencia: (v, eu) => (v === eu ? 'Seu oponente desistiu. Você venceu! 🏆' : 'Você desistiu.'),
  acordo: () => 'Empate por acordo. 🤝',
  abandono: (v, eu) => (v === eu ? 'Seu oponente abandonou a partida. Você venceu! 🏆' : 'Você abandonou a partida.'),
  explosao: (v, eu) => (v === eu ? 'O rei adversário explodiu! Você venceu! 💥🏆' : 'Seu rei explodiu! 💥'),
  'rei-centro': (v, eu) => (v === eu ? 'Seu rei chegou ao centro! Você venceu! ⛰️🏆' : 'O rei do oponente chegou ao centro. ⛰️'),
  'tres-xeques': (v, eu) => (v === eu ? 'Você deu 3 xeques! Você venceu! ✅🏆' : 'Você levou 3 xeques. ✅'),
};

function conectar() {
  if (socket) return socket;
  socket = io();

  socket.on('connect', () => {
    $('conexao').hidden = true; // conexão nova (o servidor nunca reconecta sozinho quem ele derrubou)
    if (assistindo) socket.emit('assistir', assistindo);
    else if (salaAtual) socket.emit('entrar-sala', { codigo: salaAtual, nome: meuNome(), id: meuId, sessao: minhaSessao });
    else if (naFila) socket.emit('fila-entrar', naFila); // caiu a conexão enquanto esperava: volta para a fila
  });

  socket.on('fila-aguardando', () => {
    $('fila').hidden = false;
  });

  socket.on('disconnect', (motivo) => {
    // O servidor derrubou a conexão de propósito (ex.: conta bloqueada pelo administrador)
    if (motivo === 'io server disconnect') {
      $('conexao').textContent = '⛔ Você foi desconectado pelo servidor. Recarregue a página.';
      $('conexao').hidden = false;
      return;
    }
    $('conexao').textContent = '⚠️ Conexão perdida. Tentando reconectar...';
    if (socket && salaAtual) $('conexao').hidden = false;
  });

  socket.on('sala', (s) => {
    sairDaFila(false);
    assistindo = null;
    salaDeTorneio = s.torneio || null;
    const novaSala = salaAtual !== s.codigo || modo !== 'online' || $('jogo').hidden;
    const novaPartida = novaSala || minhaCor !== s.cor || s.historico.length < jogo.history().length;
    modo = 'online';
    salaAtual = s.codigo;
    try { sessionStorage.setItem('xadrez-sala', s.codigo); } catch { /* ok */ }
    history.replaceState(null, '', `?sala=${s.codigo}`);
    minhaCor = s.cor;
    nomesOnline = s.jogadores;

    if (novaSala) {
      prepararTelaDeJogo();
      $('chat-msgs').innerHTML = '';
    } else if (novaPartida) {
      // revanche: limpa o estado da partida mas mantém o chat
      fimExtra = null;
      $('elo-mudanca').hidden = true;
      empateEnviado = false;
      revancheEnviada = false;
      ultima = null;
      partidaId++;
    }
    if (novaPartida) orientacao = s.cor;

    variante = s.variante || 'normal';
    fenInicial = ehVariante(variante) ? s.fenInicial : null;
    jogo = jogoDoHistorico(s.historico);
    ativo = s.iniciada && !s.encerrada;
    relogioDoServidor(s.relogio);
    fimExtra = null;
    if (s.encerrada && s.resultado) aplicarFimOnline(s.resultado, false);

    const esperando = !s.iniciada;
    $('convite').hidden = !esperando;
    if (esperando) {
      if (amigoParaConvidar) {
        socket.emit('convidar', amigoParaConvidar.id);
        avisar(`Convite enviado para ${amigoParaConvidar.nome}! 📨`);
        amigoParaConvidar = null;
      }
      mostrarAmigosParaConvidar();
    }
    $('codigo-sala').textContent = s.codigo;
    const tempo = s.base ? ` · ⏱ ${s.base / 60000} min${s.incremento ? ` + ${s.incremento / 1000}s` : ''}` : '';
    $('info').textContent = (s.torneio ? `🏟️ ${s.torneio.nome} · ${s.torneio.rodada} · ` : `Sala ${s.codigo} · `) +
      `Você joga de ${s.cor === 'w' ? 'brancas' : 'pretas'}${tempo}` + (ehVariante(variante) ? ` · ${VARIANTES[variante].icone} ${VARIANTES[variante].nome} (não vale ELO)` : '');
    if (s.torneio) $('convite').hidden = true; // no torneio o oponente já foi chamado

    renderizar();
    atualizarStatus();
    if (s.iniciada && !s.encerrada && s.historico.length === 0) {
      SONS.inicio();
      if (novaPartida && !novaSala) avisar('Revanche! As cores foram trocadas. 🔁');
    }
  });

  socket.on('estado', ({ historico, ultima: u, relogio: r }) => {
    relogioDoServidor(r);
    const atual = jogo.history();
    const igual = historico.length === atual.length && historico.every((m, i) => m === atual[i]);
    if (igual) {
      atualizarStatus();
      return;
    }
    jogo = jogoDoHistorico(historico);
    if (u) ultima = u;
    selecionada = null;
    destinos = [];
    const doOponente = u && (assistindo || jogo.turn() === minhaCor);
    renderizar(doOponente ? animacoesDoLance(u.from, u.to) : []);
    if (doOponente) somDoUltimoLance();
    atualizarStatus();
    if (doOponente && !assistindo) tentarPremove();
  });

  socket.on('empate-proposto', async () => {
    if (!ativo || assistindo) return;
    SONS.msg();
    const r = await perguntar('Seu oponente propôs empate. Você aceita?', 'Aceitar', 'Recusar');
    if (r !== null) socket.emit('responder-empate', r);
  });

  socket.on('empate-recusado', () => {
    empateEnviado = false;
    avisar('O oponente recusou o empate.');
    atualizarBotoes();
  });

  socket.on('fim', (resultado) => {
    relogioDoServidor(resultado.relogio);
    if (resultado.jogadores) nomesOnline = resultado.jogadores;
    aplicarFimOnline(resultado, true);
  });

  socket.on('revanche-pedida', () => {
    if (assistindo) return;
    SONS.msg();
    avisar('Seu oponente quer revanche! 🔁');
    $('btn-revanche').textContent = '🔁 Aceitar revanche';
  });

  socket.on('oponente-desconectou', ({ segundos }) => {
    if (assistindo) return avisar(`Um dos jogadores caiu. Esperando ele voltar (até ${segundos}s)...`);
    nomesOnline[oposta(minhaCor)] = { ...(nomesOnline[oposta(minhaCor)] || {}), conectado: false };
    avisar(`Seu oponente caiu. Esperando ele voltar (até ${segundos}s)...`);
    atualizarJogadores();
  });

  socket.on('oponente-voltou', ({ jogadores }) => {
    nomesOnline = jogadores;
    avisar(assistindo ? 'O jogador voltou! 👋' : 'Seu oponente voltou! 👋');
    atualizarJogadores();
  });

  socket.on('oponente-saiu', () => {
    if (assistindo) return;
    fecharDialogo();
    const op = oposta(minhaCor);
    nomesOnline[op] = null;
    if (ativo) ativo = false;
    avisar('Seu oponente saiu da sala.');
    atualizarStatus();
  });

  socket.on('chat', ({ id, nome, cor, texto, usuarioId }) => {
    const chaveSilencio = usuarioId ? 'u' + usuarioId : 'n' + nome;
    if (cor !== minhaCor && silenciadosPorMim.has(chaveSilencio)) return; // eu silenciei essa pessoa
    const div = document.createElement('div');
    div.className = 'msg' + (cor === minhaCor ? ' minha' : '');
    const b = document.createElement('b');
    b.textContent = nome + ': ';
    const span = document.createElement('span');
    span.className = 'msg-texto';
    span.textContent = texto;
    div.append(b, span);
    if (cor !== minhaCor && id && !assistindo) {
      const btn = document.createElement('button');
      btn.className = 'denunciar';
      btn.title = 'Denunciar mensagem';
      btn.textContent = '🚩';
      btn.onclick = () => abrirDenuncia({ id, nome, texto, botao: btn });
      // 🔇 Silenciar: esconde as mensagens dessa pessoa (só para mim)
      const mudo = document.createElement('button');
      mudo.className = 'denunciar';
      mudo.title = `Silenciar ${nome}`;
      mudo.textContent = '🔇';
      mudo.onclick = () => {
        silenciadosPorMim.add(chaveSilencio);
        guardar.salvar('xadrez-silenciados', [...silenciadosPorMim]);
        [...$('chat-msgs').querySelectorAll('.msg')].forEach((m) => m.dataset.chave === chaveSilencio && m.remove());
        avisar(`🔇 ${nome} foi silenciado. Você não verá mais as mensagens dessa pessoa.`);
      };
      div.dataset.chave = chaveSilencio;
      div.append(btn, mudo);
    }
    $('chat-msgs').appendChild(div);
    $('chat-msgs').scrollTop = $('chat-msgs').scrollHeight;
    if (cor !== minhaCor) SONS.msg();
  });

  socket.on('aviso-admin', ({ texto }) => avisar(texto));
  socket.on('connect_error', (e) => {
    if (e.message === 'banido') {
      $('conexao').textContent = '🚫 Seu acesso foi bloqueado pelo administrador.';
      $('conexao').hidden = false;
    }
  });

  // Só chega para o administrador
  // 👁 Começou a assistir (ou a partida que assisto recomeçou numa revanche)
  socket.on('assistir-sala', (s) => {
    const nova = assistindo !== s.codigo || $('jogo').hidden;
    assistindo = s.codigo;
    salaAtual = null;
    modo = 'online';
    minhaCor = null;
    nomesOnline = s.jogadores;
    if (nova) {
      prepararTelaDeJogo();
      $('chat-msgs').innerHTML = '';
      orientacao = 'w';
    }
    fimExtra = null;
    variante = s.variante || 'normal';
    fenInicial = ehVariante(variante) ? s.fenInicial : null;
    jogo = jogoDoHistorico(s.historico);
    ativo = s.iniciada && !s.encerrada;
    relogioDoServidor(s.relogio);
    if (s.encerrada && s.resultado) aplicarFimOnline(s.resultado, false);
    $('info').textContent = `👁 Você está assistindo${s.torneio ? ` · 🏟️ ${s.torneio}` : ''} · sala ${s.codigo}`;
    renderizar();
    atualizarStatus();
  });

  socket.on('espectadores', ({ n }) => {
    const el = $('espectadores');
    el.textContent = n ? `👁 ${n} assistindo` : '';
    el.hidden = !n;
  });

  // 💬 Mensagem privada de um amigo
  socket.on('mensagem', (m) => {
    if (!$('dm').hidden && dmAberta?.id === m.de) {
      adicionarDm({ minha: false, texto: m.texto, quando: m.quando });
      api('/mensagens/' + m.de).catch(() => {}); // marca como lida
    } else {
      SONS.msg();
      avisar(`💬 ${m.nome}: ${m.texto.slice(0, 60)}`);
      atualizarNaoLidas();
      if (!$('perfil').hidden) carregarAmigos();
    }
  });

  // 🏟️ Torneios
  socket.on('torneios-mudou', ({ id }) => {
    if (!$('torneios').hidden) carregarTorneios(torneioAberto || id);
  });
  socket.on('torneio-novo', ({ nome }) => avisar(`🏟️ Novo torneio: ${nome}. Clique em 🏟️ para se inscrever!`));
  socket.on('torneio-campeao', ({ torneio, nome }) => avisar(`🏆 ${nome} venceu o torneio ${torneio}!`));
  socket.on('torneio-partida', async ({ torneio, codigo, oponente }) => {
    SONS.inicio();
    if (emAndamento() && modo !== 'problema' && !assistindo) {
      avisar(`🏟️ Sua partida no torneio contra ${oponente} está pronta! Termine esta e abra 🏟️ Torneios.`);
      return;
    }
    const r = await perguntar(`🏟️ ${torneio}: sua partida contra ${oponente} está pronta! Você tem 3 minutos para entrar.`, 'Jogar agora', 'Depois');
    if (r) jogarPartidaTorneio(codigo);
  });

  // ⚡ Arena: a próxima partida entra sozinha (se você não estiver no meio de outra coisa)
  socket.on('arena-partida', ({ torneio, codigo, oponente }) => {
    SONS.inicio();
    vibrar([80, 60, 80]);
    if (emAndamento() && !assistindo) {
      avisar(`⚡ ${torneio}: sua partida contra ${oponente} está pronta! Abra 🏟️ Torneios quando puder (1 minuto).`);
      return;
    }
    avisar(`⚡ ${torneio}: partida contra ${oponente}!`);
    jogarPartidaTorneio(codigo);
  });
  // 📨 Correspondência: alguém jogou, aceitou, desafiou...
  socket.on('corresp', ({ id, texto }) => {
    SONS.msg();
    avisar(texto);
    if (modo === 'corresp' && corresp?.id === id && !$('jogo').hidden) abrirCorresp(id);
    if (!$('perfil').hidden) carregarCorresp();
  });
  socket.on('torneio-cancelado', ({ nome, motivo }) => avisar(`🏟️ "${nome}" foi cancelado: ${motivo}.`));
  socket.on('torneio-comecou', ({ nome }) => avisar(`⚡ "${nome}" começou! Abra 🏟️ Torneios para entrar.`));

  socket.on('missao-completa', ({ nome, icone, moedas }) => {
    SONS.vitoria();
    mostrarToastMissao(`🎯 Missão completa: ${icone} ${nome}! Resgate ${moedas} 🪙 no botão 🎯`);
  });

  socket.on('aviso-geral', (aviso) => {
    if (aviso?.texto) SONS.msg();
    mostrarAvisoGeral(aviso);
  });

  // Ganhou uma conquista nova!
  socket.on('conquista', ({ icone, nome, desc }) => {
    SONS.vitoria();
    confete();
    mostrarConquista(icone, nome, desc);
  });

  socket.on('nova-denuncia', ({ de, contra }) => {
    SONS.msg();
    avisar(`🚩 Nova denúncia: ${de} denunciou ${contra}.`);
    if (!$('admin').hidden) carregarAdmin();
    else atualizarBadgeAdmin();
  });

  // Fim de partida valendo ELO: mostra quanto ganhou/perdeu
  socket.on('elo', (mudanca) => {
    for (const cor of ['w', 'b']) {
      if (nomesOnline[cor] && mudanca[cor]) nomesOnline[cor].elo = mudanca[cor].elo;
    }
    const meu = mudanca[minhaCor];
    if (meu) {
      const antes = meu.elo - meu.delta;
      const el = $('elo-mudanca');
      const sinal = meu.delta > 0 ? '+' : meu.delta < 0 ? '−' : '±';
      el.textContent = `${sinal}${Math.abs(meu.delta)} ELO  →  ${eloTexto(meu.elo)} (${liga(meu.elo).nome})`;
      const r = mudanca.ritmo?.[minhaCor];
      if (r) {
        const nomeR = { bullet: '⚡ Bullet', blitz: '🔥 Blitz', rapida: '🕐 Rápida' }[mudanca.ritmo.nome];
        el.textContent += `  ·  ${nomeR}: ${r.delta >= 0 ? '+' : '−'}${Math.abs(r.delta)} → ${eloTexto(r.elo)}`;
      }
      el.className = meu.delta > 0 ? 'ganhou' : meu.delta < 0 ? 'perdeu' : '';
      el.hidden = false;
      if (liga(meu.elo).min > liga(antes).min) {
        setTimeout(() => avisar(`Você subiu para a liga ${liga(meu.elo).icone} ${liga(meu.elo).nome}! 🎉`), 600);
      } else if (liga(meu.elo).min < liga(antes).min) {
        setTimeout(() => avisar(`Você caiu para a liga ${liga(meu.elo).icone} ${liga(meu.elo).nome}.`), 600);
      }
      if (conta) {
        conta.elo = meu.elo;
        aplicarConta(conta);
      }
    }
    atualizarJogadores();
  });

  socket.on('amigos-mudou', ({ texto } = {}) => {
    if (texto) {
      avisar(texto);
      SONS.msg();
    }
    if (!$('perfil').hidden) carregarAmigos();
    if (!$('convite').hidden) mostrarAmigosParaConvidar();
  });

  socket.on('convite', async ({ de, codigo }) => {
    SONS.msg();
    if (emAndamento() && modo !== 'problema') {
      avisar(`${de} te convidou para jogar, mas você está numa partida.`);
      return;
    }
    const r = await perguntar(`${de} te convidou para uma partida online! ♟️`, 'Jogar', 'Agora não');
    if (!r) return;
    if (salaAtual && salaAtual !== codigo) socket.emit('sair-sala');
    escolherModo('online');
    entrarNaSala(codigo);
  });

  socket.on('erro-sala', (mensagem) => {
    avisar(mensagem);
    SONS.erro();
    if (!$('jogo').hidden && modo === 'online') return;
    // não conseguiu entrar: volta ao menu limpo
    salaAtual = null;
    try { sessionStorage.removeItem('xadrez-sala'); } catch { /* ok */ }
    history.replaceState(null, '', location.pathname);
    mostrar('menu');
  });

  return socket;
}

function aplicarFimOnline({ vencedor, motivo }, comemorarAgora) {
  ultimoVencedor = vencedor;
  const wasAtivo = ativo;
  ativo = false;
  relogio.rodando = false;
  empateEnviado = false;
  revancheEnviada = false;
  $('btn-revanche').textContent = '🔁 Revanche';
  fecharDialogo();
  const f = TEXTOS_FIM[motivo];
  if (assistindo) {
    // Texto neutro para quem só assiste
    const quem = vencedor ? nomesOnline[vencedor]?.nome || nomeDaCor(vencedor) : null;
    const NEUTRO = { tempo: 'o tempo do oponente acabou', desistencia: 'o oponente desistiu', abandono: 'o oponente abandonou', acordo: 'empate combinado' };
    fimExtra = f ? (quem ? `${quem} venceu (${NEUTRO[motivo]}). 🏆` : 'Empate por acordo. 🤝') : null;
    return atualizarStatus();
  }
  fimExtra = f ? f(vencedor, minhaCor) : null;
  atualizarStatus();
  if (comemorarAgora && (wasAtivo || motivo !== 'abandono')) comemorar(vencedor);
}

// Denúncia de mensagem do chat
let denunciaAtual = null;
function abrirDenuncia(d) {
  denunciaAtual = d;
  $('denuncia-msg').textContent = `${d.nome}: ${d.texto}`;
  $('denuncia-form').reset();
  $('denuncia').hidden = false;
}
$('denuncia-cancelar').onclick = () => ($('denuncia').hidden = true);
$('denuncia-form').onsubmit = (e) => {
  e.preventDefault();
  const d = denunciaAtual;
  $('denuncia').hidden = true;
  if (!d || !socket) return;
  socket.emit('denunciar', { id: d.id, motivo: $('denuncia-motivo').value, detalhes: $('denuncia-detalhes').value }, (r) => {
    avisar(r?.texto || 'Denúncia enviada.');
    if (r && !r.erro) {
      d.botao.disabled = true;
      d.botao.title = 'Denunciada';
    }
  });
};

// Chat
$('chat-form').onsubmit = (e) => {
  e.preventDefault();
  const texto = $('chat-texto').value.trim();
  if (!texto || !socket) return;
  socket.emit('chat', texto);
  $('chat-texto').value = '';
};

/* ============================================================
   RANKING
============================================================ */
// Link que abre o perfil público de alguém
function linkPerfil(nome) {
  const a = document.createElement('a');
  a.href = '#';
  a.className = 'link-perfil';
  a.textContent = nome;
  a.onclick = (e) => {
    e.preventDefault();
    abrirPerfilPublico(nome);
  };
  return a;
}

const NOMES_MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const nomeMes = (t) => `${NOMES_MESES[Number(t.slice(5, 7)) - 1]}/${t.slice(0, 4)}`;

let abaRanking = 'geral';
document.querySelectorAll('.aba-rk').forEach((b) => (b.onclick = () => {
  abaRanking = b.dataset.aba;
  carregarRanking();
}));

async function carregarRanking() {
  document.querySelectorAll('.aba-rk').forEach((b) => b.classList.toggle('ativa', b.dataset.aba === abaRanking));
  const corpo = $('ranking-lista');
  const cab = $('ranking-cabecalho');
  const RITMOS_RK = { bullet: '⚡ Bullet (1–2 min)', blitz: '🔥 Blitz (3–5 min)', rapida: '🕐 Rápida (10+ min)' };
  const ehRitmo = !!RITMOS_RK[abaRanking];
  const cabecalhos = ehRitmo ? ['', 'Jogador', `ELO ${RITMOS_RK[abaRanking]}`, 'Partidas'] : {
    geral: ['', 'Jogador', 'ELO', 'Partidas'],
    mes: ['', 'Jogador', 'ELO ganho no mês', 'Partidas'],
    campeoes: ['Mês', 'Lugar', 'Jogador', 'ELO ganho'],
  }[abaRanking];
  cab.innerHTML = '';
  for (const c of cabecalhos) {
    const th = document.createElement('th');
    th.textContent = c;
    cab.appendChild(th);
  }
  const mensagem = (t) => (corpo.innerHTML = `<tr><td colspan="4">${t}</td></tr>`);
  mensagem('Carregando...');
  try {
    const url = abaRanking === 'campeoes' ? '/api/temporadas' : abaRanking === 'mes' ? '/api/ranking?periodo=mes'
      : ehRitmo ? '/api/ranking?ritmo=' + abaRanking : '/api/ranking';
    const lista = await (await fetch(url)).json();
    if (!lista.length) {
      return mensagem(abaRanking === 'campeoes' ? 'Nenhum mês terminou ainda. O pódio aparece aqui no começo de cada mês.' : 'Ninguém no ranking ainda. Jogue uma partida online!');
    }
    corpo.innerHTML = '';
    lista.forEach((j, i) => {
      const tr = document.createElement('tr');
      const medalha = (p) => ['🥇', '🥈', '🥉'][p] || `${p + 1}º`;
      const comAvatar = () => { const s = document.createElement('span'); s.append((j.avatar || '') + ' ', linkPerfil(j.nome)); return s; };
      const celulas = ehRitmo ? [medalha(i), comAvatar(), eloTexto(j.elo), j.partidas]
        : abaRanking === 'geral' ? [medalha(i), comAvatar(), eloTexto(j.elo), `${j.v}V ${j.e}E ${j.d}D`]
        : abaRanking === 'mes' ? [medalha(i), linkPerfil(j.nome), `+${j.pontos}`, j.partidas]
          : [nomeMes(j.temporada), medalha(j.posicao - 1), linkPerfil(j.nome), `+${j.pontos}`];
      for (const valor of celulas) {
        const td = document.createElement('td');
        if (valor instanceof Node) td.appendChild(valor);
        else td.textContent = valor;
        tr.appendChild(td);
      }
      corpo.appendChild(tr);
    });
  } catch {
    mensagem('Não foi possível carregar o ranking.');
  }
}

$('btn-ranking').onclick = () => {
  $('ranking').hidden = false;
  $('ligas').textContent = LIGAS.map((l) => `${l.icone} ${l.nome} ${l.min ? l.min + '+' : ''}`.trim()).join('  ·  ');
  carregarRanking();
};

/* ---------- Perfil público ---------- */
/* ---------- 📊 Estatísticas do jogador ---------- */
async function carregarEstatisticas(nome) {
  const el = $('pp-estatisticas');
  el.textContent = 'Carregando...';
  let s;
  try { s = await api('/estatisticas/' + encodeURIComponent(nome)); } catch { el.textContent = 'Não foi possível carregar.'; return; }
  el.innerHTML = '';
  if (!s.total) {
    el.textContent = 'Ainda sem partidas online entre contas para mostrar estatísticas.';
    return;
  }
  const n = (x) => x.v + x.e + x.d;
  const pct = (x) => (n(x) ? Math.round((100 * x.v) / n(x)) : 0);
  const caixa = (titulo, largo) => {
    const d = document.createElement('div');
    d.className = 'est' + (largo ? ' largo' : '');
    const b = document.createElement('b');
    b.textContent = titulo;
    d.appendChild(b);
    el.appendChild(d);
    return d;
  };
  const barra = (x) => {
    const b = document.createElement('div');
    b.className = 'barra-vde';
    for (const k of ['v', 'e', 'd']) {
      const s2 = document.createElement('span');
      s2.className = k;
      s2.style.width = (n(x) ? (100 * x[k]) / n(x) : 0) + '%';
      b.appendChild(s2);
    }
    return b;
  };
  const texto = (t) => Object.assign(document.createElement('small'), { textContent: t });

  for (const [cor, nomeCor] of [['w', '⚪ De brancas'], ['b', '⚫ De pretas']]) {
    const x = s.porCor[cor];
    const d = caixa(nomeCor);
    d.append(barra(x), texto(`${pct(x)}% de vitórias · ${x.v}V ${x.e}E ${x.d}D`));
  }
  const RITMOS = { bullet: '⚡ Bullet (1–2 min)', blitz: '🔥 Blitz (3–5 min)', rapida: '🕐 Rápida (10+ min)', livre: '♾️ Sem relógio' };
  for (const [k, rot] of Object.entries(RITMOS)) {
    const x = s.porRitmo[k];
    if (!n(x)) continue;
    const d = caixa(rot);
    d.append(barra(x), texto(`${pct(x)}% · ${n(x)} partidas`));
  }
  const geral = caixa('📌 Resumo');
  const linhas = [`${s.total} partidas`, `${s.mediaLances} lances por partida (média)`];
  if (s.primeiroLance) linhas.push(`Lance favorito de brancas: 1.${s.primeiroLance}`);
  if (s.melhorHora) linhas.push(`Melhor horário: ${s.melhorHora.hora}h–${(s.melhorHora.hora + 1) % 24}h (${Math.round(s.melhorHora.pct * 100)}% de vitórias)`);
  for (const l of linhas) geral.append(texto(l), document.createElement('br'));

  if (s.aberturas.length) {
    const d = caixa('📖 Aberturas mais jogadas', true);
    for (const a of s.aberturas) {
      const linha = document.createElement('div');
      linha.className = 'est-ab';
      linha.append(
        Object.assign(document.createElement('span'), { textContent: `${a.cor === 'w' ? '⚪' : '⚫'} ${a.nome}` }),
        Object.assign(document.createElement('span'), { className: 'nota', textContent: `${n(a)}× · ${pct(a)}% vitórias` })
      );
      d.appendChild(linha);
    }
  }
}

async function abrirPerfilPublico(nome) {
  let p;
  try {
    p = await api('/perfil/' + encodeURIComponent(nome));
  } catch (err) {
    return avisar(err.message);
  }
  document.querySelectorAll('.overlay').forEach((o) => (o.hidden = true));
  $('perfil-pub').hidden = false;
  const lg = liga(p.elo);
  $('pp-nome').textContent = `${p.avatar || '👤'} ${p.nome}`;
  $('pp-sub').textContent = `${p.jogando ? '🟡 jogando agora' : p.online ? '🟢 online' : '⚪ offline'} · jogando desde ${new Date(p.criado_em).toLocaleDateString('pt-BR')}` + (p.clube ? ` · ${p.clube.icone} ${p.clube.nome} [${p.clube.tag}]` : '');
  $('pp-elo').textContent = eloTexto(p.elo);
  $('pp-liga').textContent = `ELO · liga ${lg.nome}`;
  $('pp-online').textContent = `${p.vitorias}/${p.empates}/${p.derrotas}`;
  $('pp-seq').textContent = p.sequencia >= 3 ? `🔥 ${p.sequencia}` : p.sequencia;
  $('pp-problemas').textContent = p.problemas;
  // ELO de cada ritmo (só aparece o ritmo em que a pessoa já jogou)
  const ritmos = $('pp-ritmos');
  ritmos.innerHTML = '';
  for (const [k, rot] of [['bullet', '⚡ Bullet'], ['blitz', '🔥 Blitz'], ['rapida', '🕐 Rápida']]) {
    const d = document.createElement('div');
    d.append(
      Object.assign(document.createElement('b'), { textContent: p['jogos_' + k] ? eloTexto(p['elo_' + k]) : '—' }),
      Object.assign(document.createElement('small'), { textContent: `${rot} · ${p['jogos_' + k] || 0} partidas` })
    );
    ritmos.appendChild(d);
  }

  // Títulos de temporada (pódio de meses passados)
  const tit = $('pp-titulos');
  tit.innerHTML = '';
  for (const t of p.titulos) {
    const s = document.createElement('span');
    s.className = 'titulo';
    s.textContent = `${['🥇', '🥈', '🥉'][t.posicao - 1]} ${t.posicao}º lugar · ${nomeMes(t.temporada)}`;
    tit.appendChild(s);
  }

  // Ações: adicionar amigo / desafiar
  const acoes = $('pp-acoes');
  acoes.innerHTML = '';
  if (p.jogando && p.sala) acoes.appendChild(botaoAdmin('👁 Assistir partida ao vivo', () => assistirPartida(p.sala), 'destaque'));
  if (conta && !p.souEu) {
    if (!p.amizade) {
      acoes.appendChild(botaoAdmin('➕ Adicionar amigo', async () => {
        try { avisar((await api('/amigos/pedir', { nome: p.nome })).texto); } catch (err) { avisar(err.message); }
        abrirPerfilPublico(p.nome);
      }, 'destaque'));
    } else {
      const s = document.createElement('span');
      s.className = 'nota';
      s.textContent = { amigos: '✅ Vocês são amigos', enviado: '⏳ Pedido de amizade enviado', recebido: '📩 Essa pessoa te mandou um pedido (veja em Minha conta)' }[p.amizade];
      acoes.appendChild(s);
    }
  }

  desenharGraficoElo($('pp-grafico'), p.historicoElo);
  carregarEstatisticas(p.nome);

  const conqEl = $('pp-conquistas');
  conqEl.innerHTML = '';
  const todas = await todasConquistas();
  const tem = new Map(p.conquistas.map((c) => [c.codigo, c]));
  $('pp-conq-n').textContent = `${p.conquistas.length} de ${Object.keys(todas).length}`;
  for (const [codigo, c] of Object.entries(todas)) {
    const d = document.createElement('div');
    const ganha = tem.get(codigo);
    d.className = 'conquista' + (ganha ? ' ganha' : '');
    d.title = c.desc + (ganha ? ` — conquistada em ${new Date(ganha.criado_em).toLocaleDateString('pt-BR')}` : ' — ainda não conquistada');
    const i = document.createElement('span');
    i.className = 'ic';
    i.textContent = c.icone;
    const n = document.createElement('small');
    n.textContent = c.nome;
    d.append(i, n);
    conqEl.appendChild(d);
  }

  const part = $('pp-partidas');
  part.innerHTML = '';
  if (!p.partidas.length) part.textContent = 'Nenhuma partida online ainda.';
  for (const x of p.partidas) {
    const div = document.createElement('div');
    div.className = 'partida ' + x.resultado;
    const s = document.createElement('span');
    const icone = { vitoria: '🏆 Vitória', derrota: '❌ Derrota', empate: '🤝 Empate' }[x.resultado];
    s.textContent = `${icone} contra ${x.oponente} · ${MOTIVOS[x.motivo] || x.motivo} · ${new Date(x.quando).toLocaleDateString('pt-BR')}`;
    div.appendChild(s);
    if (x.temReplay) div.appendChild(botaoReplay(x.id, x.cor));
    part.appendChild(div);
  }
}
$('pp-fechar').onclick = () => ($('perfil-pub').hidden = true);

// Cartão "Conquista desbloqueada!" que aparece por alguns segundos
function mostrarConquista(icone, nome, desc) {
  const d = document.createElement('div');
  d.className = 'toast-conquista';
  const i = document.createElement('span');
  i.className = 'ic';
  i.textContent = icone;
  const t = document.createElement('div');
  const b = document.createElement('b');
  b.textContent = `Conquista desbloqueada: ${nome}`;
  const s = document.createElement('small');
  s.textContent = desc;
  t.append(b, s);
  d.append(i, t);
  document.body.appendChild(d);
  setTimeout(() => d.classList.add('saindo'), 5000);
  setTimeout(() => d.remove(), 5600);
}

let cacheConquistas = null;
async function todasConquistas() {
  if (!cacheConquistas) cacheConquistas = await api('/conquistas');
  return cacheConquistas;
}

function desenharGraficoElo(svg, pontos) {
  if (!pontos.length) {
    svg.innerHTML = '<text x="200" y="64" text-anchor="middle" class="g-texto">Jogue partidas online para ver o gráfico</text>';
    return;
  }
  const valores = [pontos[0].elo - pontos[0].delta, ...pontos.map((p) => p.elo)];
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const faixa = Math.max(20, max - min);
  const x = (i) => 8 + (i / Math.max(1, valores.length - 1)) * 384;
  const y = (v) => 108 - ((v - min) / faixa) * 92;
  const linha = valores.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  svg.innerHTML =
    `<polyline points="${linha}" class="g-linha"/>` +
    valores.map((v, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="2.5" class="g-ponto"><title>${v}</title></circle>`).join('') +
    `<text x="4" y="12" class="g-texto">${max}</text><text x="4" y="118" class="g-texto">${min}</text>`;
}

$('btn-meu-perfil').onclick = () => conta && abrirPerfilPublico(conta.nome);
$('ranking-fechar').onclick = () => ($('ranking').hidden = true);

/* ============================================================
   REVER PARTIDA: replay lance a lance, análise do Stockfish e PGN
============================================================ */
const rp = {
  historico: [], posicoes: [], lances: [], indice: 0, orientacao: 'w',
  brancas: 'Brancas', pretas: 'Pretas', resultado: '*', data: new Date(),
  aval: [], analise: [], analisando: false,
};

// Desenha um tabuleiro "de enfeite" (sem cliques) num elemento
function desenharMini(el, fen, orient, marcas = {}) {
  const g = new Chess(fen);
  el.innerHTML = '';
  const linhas = orient === 'w' ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
  const colunas = orient === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  for (const r of linhas) {
    for (const c of colunas) {
      const casa = COLUNAS[c] + r;
      const div = document.createElement('div');
      div.className = 'casa ' + ((c + r) % 2 === 1 ? 'escura' : 'clara');
      if (marcas.ultima && (casa === marcas.ultima.from || casa === marcas.ultima.to)) div.classList.add('ultima');
      if (marcas.melhor && (casa === marcas.melhor.from || casa === marcas.melhor.to)) div.classList.add('dica');
      if (marcas.destaque === casa) div.classList.add('selecionada');
      const p = g.get(casa);
      if (marcas.pontos?.includes(casa)) div.classList.add('destino', ...(p ? ['captura'] : []));
      if (p && p.type === 'k' && g.inCheck() && p.color === g.turn()) div.classList.add('xeque');
      if (p) {
        const span = document.createElement('span');
        span.className = 'peca ' + (p.color === 'w' ? 'branca' : 'preta');
        span.innerHTML = svgPeca(p.type);
        div.appendChild(span);
      }
      if (c === colunas[0]) div.appendChild(coordenada(String(r), 'rank'));
      if (r === linhas[7]) div.appendChild(coordenada(COLUNAS[c], 'file'));
      el.appendChild(div);
    }
  }
}

function abrirReplay({ historico, brancas, pretas, resultado = '*', data = new Date(), orientacao = 'w', titulo, fen = null, variante: tipoVar = 'normal' }) {
  const g = fen ? new Chess(fen) : new Chess();
  rp.fen = fen;
  rp.variante = tipoVar;
  rp.posicoes = [g.fen()];
  rp.lances = [];
  const est = { xeques: { w: 0, b: 0 } };
  for (const san of historico) {
    const res = aplicarLance(g, san, tipoVar, est);
    if (!res) break;
    const m = res.lance;
    rp.lances.push(m);
    rp.posicoes.push(g.fen());
  }
  Object.assign(rp, { historico, brancas, pretas, resultado, data, orientacao, indice: historico.length, aval: [], analise: [], analisando: false });
  $('replay-titulo').textContent = titulo || `🔍 ${brancas} × ${pretas}`;
  $('replay-resumo').hidden = true;
  $('replay-grafico').setAttribute('hidden', '');
  $('replay-progresso').hidden = true;
  $('replay-barra').style.visibility = 'hidden';
  // O Stockfish só entende xadrez normal (o 960 sem roque também serve)
  const analisavel = !ehVariante(tipoVar) || tipoVar === '960';
  $('rp-analisar').disabled = !analisavel;
  $('rp-analisar').textContent = analisavel ? '🔬 Analisar com Stockfish' : '🔬 Análise não disponível nesta variante';
  $('replay').hidden = false;
  desenharListaReplay();
  irPara(rp.indice);
}

const SIMBOLOS = { grave: '??', erro: '?', imprecisao: '?!', melhor: '★' };
const NOMES_CLASSE = { grave: 'Erro grave', erro: 'Erro', imprecisao: 'Imprecisão', melhor: 'Melhor lance' };

function desenharListaReplay() {
  const el = $('replay-lances');
  el.innerHTML = '';
  rp.lances.forEach((m, i) => {
    if (i % 2 === 0) {
      const n = document.createElement('span');
      n.className = 'n';
      n.textContent = `${i / 2 + 1}.`;
      el.appendChild(n);
    }
    const b = document.createElement('button');
    b.className = 'lance-rp';
    b.dataset.i = i + 1;
    const a = rp.analise[i];
    b.textContent = m.san + (a?.classe ? SIMBOLOS[a.classe] : '');
    if (a?.classe) b.classList.add(a.classe);
    b.onclick = () => irPara(i + 1);
    el.appendChild(b);
  });
}

// Avaliação em "centipeões" do ponto de vista das BRANCAS (+ = brancas melhor)
function avalTexto(cp) {
  if (Math.abs(cp) >= 9000) return (cp > 0 ? '+' : '-') + 'M';
  return (cp > 0 ? '+' : '') + (cp / 100).toFixed(1);
}

function irPara(i) {
  rp.indice = Math.max(0, Math.min(rp.posicoes.length - 1, i));
  const lance = rp.lances[rp.indice - 1];
  const a = rp.analise[rp.indice - 1];
  desenharMini($('replay-tabuleiro'), rp.posicoes[rp.indice], rp.orientacao, {
    ultima: lance ? { from: lance.from, to: lance.to } : null,
    melhor: a && a.classe && a.classe !== 'melhor' ? a.melhor : null,
  });
  document.querySelectorAll('.lance-rp').forEach((b) => b.classList.toggle('atual', Number(b.dataset.i) === rp.indice));
  document.querySelector('.lance-rp.atual')?.scrollIntoView({ block: 'nearest' });

  // Barra de avaliação
  const av = rp.aval[rp.indice];
  if (av !== undefined) {
    $('replay-barra').style.visibility = 'visible';
    const pct = 50 + 50 * Math.tanh(av / 600);
    $('replay-barra-branca').style.height = pct + '%';
    $('replay-barra').classList.toggle('girada', rp.orientacao === 'b');
    $('replay-barra-num').textContent = avalTexto(av);
  }

  // Comentário do lance
  const c = $('replay-comentario');
  if (!lance) c.textContent = 'Posição inicial. Use ◀ ▶ (ou as setas do teclado) para andar pelos lances.';
  else {
    const quem = lance.color === 'w' ? rp.brancas : rp.pretas;
    let t = `${Math.ceil(rp.indice / 2)}${lance.color === 'w' ? '.' : '...'} ${lance.san} — ${quem}`;
    if (a?.classe === 'melhor') t += ' · ★ Melhor lance!';
    else if (a?.classe) {
      const quanto = a.perda >= 900 ? 'deixou o jogo perdido' : `perdeu ${(a.perda / 100).toFixed(1)} peões de vantagem`;
      t += ` · ${SIMBOLOS[a.classe]} ${NOMES_CLASSE[a.classe]} (${quanto}). Melhor era ${a.melhorSan} (marcado em verde).`;
    }
    else if (a) t += ' · Bom lance.';
    if (rp.indice === rp.posicoes.length - 1 && rp.resultado !== '*') t += `  Resultado: ${rp.resultado}`;
    c.textContent = t;
  }
}

$('rp-inicio').onclick = () => irPara(0);
$('rp-voltar').onclick = () => irPara(rp.indice - 1);
$('rp-avancar').onclick = () => irPara(rp.indice + 1);
$('rp-fim').onclick = () => irPara(rp.posicoes.length - 1);
$('rp-girar').onclick = () => {
  rp.orientacao = rp.orientacao === 'w' ? 'b' : 'w';
  irPara(rp.indice);
};
$('replay-fechar').onclick = () => {
  rp.analisando = false;
  $('replay').hidden = true;
};
document.addEventListener('keydown', (e) => {
  if ($('replay').hidden || e.target.matches('input, textarea, select')) return;
  if (e.key === 'ArrowLeft') irPara(rp.indice - 1);
  else if (e.key === 'ArrowRight') irPara(rp.indice + 1);
  else if (e.key === 'Home') irPara(0);
  else if (e.key === 'End') irPara(rp.posicoes.length - 1);
  else return;
  e.preventDefault();
});

// Avalia cada posição com o Stockfish e classifica os lances
$('rp-analisar').onclick = async () => {
  if (rp.analisando || !rp.lances.length) return;
  rp.analisando = true;
  $('rp-analisar').disabled = true;
  $('replay-progresso').hidden = false;
  const total = rp.posicoes.length;
  const melhores = [];
  for (let i = 0; i < total; i++) {
    if (!rp.analisando) return; // fechou a janela
    $('replay-progresso').textContent = `Analisando posição ${i + 1} de ${total}... ⏳`;
    const g = new Chess(rp.posicoes[i]);
    if (g.isCheckmate()) { rp.aval[i] = g.turn() === 'w' ? -10000 : 10000; continue; }
    if (g.isDraw() || g.isStalemate()) { rp.aval[i] = 0; continue; }
    const r = await perguntarStockfish(rp.posicoes[i], { skill: 20, depth: 11, tempo: 700 });
    if (!r) {
      $('replay-progresso').textContent = 'Não consegui carregar o Stockfish. Verifique a internet e tente de novo.';
      rp.analisando = false;
      $('rp-analisar').disabled = false;
      return;
    }
    let v = 0;
    if (r.aval) v = r.aval.tipo === 'mate' ? (r.aval.valor > 0 ? 10000 - r.aval.valor : -10000 - r.aval.valor) : r.aval.valor;
    rp.aval[i] = g.turn() === 'w' ? v : -v;
    melhores[i] = r.lance;
    if (i === rp.indice) irPara(rp.indice);
  }

  // Classifica: quanto o lance piorou a posição para quem jogou
  const limitar = (x) => Math.max(-1500, Math.min(1500, x));
  const contagem = { w: { grave: 0, erro: 0, imprecisao: 0, perda: 0, n: 0 }, b: { grave: 0, erro: 0, imprecisao: 0, perda: 0, n: 0 } };
  rp.lances.forEach((m, i) => {
    const sinal = m.color === 'w' ? 1 : -1;
    const perda = Math.max(0, (limitar(rp.aval[i]) - limitar(rp.aval[i + 1])) * sinal);
    const melhor = melhores[i];
    const jogouOMelhor = melhor && melhor.from === m.from && melhor.to === m.to;
    let classe = null;
    if (perda >= 300) classe = 'grave';
    else if (perda >= 150) classe = 'erro';
    else if (perda >= 70) classe = 'imprecisao';
    else if (jogouOMelhor) classe = 'melhor';
    let melhorSan = '';
    if (melhor && classe && classe !== 'melhor') {
      try { melhorSan = new Chess(rp.posicoes[i]).move(melhor).san; } catch { /* ok */ }
    }
    rp.analise[i] = { classe, perda, melhor, melhorSan };
    const ct = contagem[m.color];
    ct.n++;
    ct.perda += Math.min(perda, 1000);
    if (classe && classe !== 'melhor') ct[classe]++;
  });

  // Precisão (0 a 100%) de cada lado, a partir da perda média
  const precisao = (ct) => (ct.n ? Math.max(0, Math.round(100 * Math.exp(-ct.perda / ct.n / 120))) : 100);
  const resumo = $('replay-resumo');
  resumo.innerHTML = '';
  for (const [cor, nome] of [['w', rp.brancas], ['b', rp.pretas]]) {
    const ct = contagem[cor];
    const d = document.createElement('div');
    d.textContent = `${cor === 'w' ? '⚪' : '⚫'} ${nome}: precisão ${precisao(ct)}% · ${ct.grave} ?? · ${ct.erro} ? · ${ct.imprecisao} ?!`;
    resumo.appendChild(d);
  }
  resumo.hidden = false;
  $('replay-progresso').hidden = true;
  desenharGraficoReplay();
  desenharListaReplay();
  irPara(rp.indice);
  rp.analisando = false;
  $('rp-analisar').textContent = '✅ Analisada';
};

function desenharGraficoReplay() {
  const svg = $('replay-grafico');
  const n = rp.aval.length;
  if (n < 2) return;
  const pts = rp.aval.map((v, i) => `${(i / (n - 1)) * 300},${40 - 38 * Math.tanh(v / 600)}`);
  svg.innerHTML = `<rect x="0" y="0" width="300" height="80" class="g-fundo"/>` +
    `<polygon points="0,40 ${pts.join(' ')} 300,40" class="g-area"/>` +
    `<line x1="0" y1="40" x2="300" y2="40" class="g-meio"/>`;
  svg.removeAttribute('hidden'); // em SVG, "svg.hidden = false" não funciona
  svg.onclick = (e) => {
    const r = svg.getBoundingClientRect();
    irPara(Math.round(((e.clientX - r.left) / r.width) * (n - 1)));
  };
}

// PGN: formato padrão de partidas de xadrez (abre no Lichess, Chess.com etc.)
$('rp-pgn').onclick = () => {
  const g = rp.fen ? new Chess(rp.fen) : new Chess(); // posição do editor entra no PGN como [FEN]
  const d = rp.data;
  const data = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  g.header('Event', 'Partida no Xadrez', 'Site', location.origin, 'Date', data, 'White', rp.brancas, 'Black', rp.pretas, 'Result', rp.resultado);
  for (const san of rp.historico) g.move(san);
  const texto = g.pgn() + (rp.resultado !== '*' && !g.pgn().trim().endsWith(rp.resultado) ? ' ' + rp.resultado : '') + '\n';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([texto], { type: 'application/x-chess-pgn' }));
  a.download = `xadrez_${rp.brancas}_x_${rp.pretas}_${data}.pgn`.replace(/[^\w.\-]+/g, '_');
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};

// Resultado no formato PGN da partida que acabou de terminar
function resultadoAtualPgn() {
  if (jogo.isCheckmate()) return jogo.turn() === 'w' ? '0-1' : '1-0';
  if (jogo.isDraw() || jogo.isStalemate()) return '1/2-1/2';
  if (ultimoVencedor === 'w') return '1-0';
  if (ultimoVencedor === 'b') return '0-1';
  if (ultimoVencedor === null && fimExtra) return '1/2-1/2';
  return '*';
}
let ultimoVencedor; // guardado quando a partida termina por tempo/desistência

// Botão "▶ Rever" para uma partida salva no servidor
function botaoReplay(id, orientacao = 'w') {
  const b = document.createElement('button');
  b.className = 'mini-btn';
  b.textContent = '▶ Rever';
  b.onclick = async () => {
    try {
      const p = await api('/partida/' + id);
      const resultado = p.vencedor === 'w' ? '1-0' : p.vencedor === 'b' ? '0-1' : '1/2-1/2';
      document.querySelectorAll('.overlay:not(#replay)').forEach((o) => (o.hidden = true));
      abrirReplay({ historico: p.historico, brancas: p.branco_nome, pretas: p.preto_nome, resultado, data: new Date(p.criado_em), orientacao });
    } catch (err) {
      avisar(err.message);
    }
  };
  return b;
}

$('btn-rever').onclick = () => {
  const nome = (cor) => (modo === 'online' ? nomesOnline[cor]?.nome || nomeDaCor(cor) : nomeDoJogador(cor).replace(/^🤖 /, ''));
  abrirReplay({
    historico: jogo.history(),
    brancas: nome('w'),
    pretas: nome('b'),
    resultado: resultadoAtualPgn(),
    orientacao: modo === 'local' ? 'w' : minhaCor,
    fen: modo === 'online' && !ehVariante(variante) ? null : fenInicial,
    variante,
  });
};

/* ============================================================
   CONTAS, PROGRESSO E AMIGOS
============================================================ */
let conta = null;            // perfil do usuário logado (ou null)
let amigoParaConvidar = null; // { id, nome } para convidar quando a sala for criada

async function api(caminho, corpo) {
  const opcoes = corpo === undefined
    ? { credentials: 'same-origin' }
    : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) };
  const resp = await fetch('/api' + caminho, opcoes);
  const dados = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new Error(dados.erro || 'Algo deu errado. Tente de novo.');
  return dados;
}

// Depois de entrar/sair: a conexão online precisa saber quem é você
function renovarConexao() {
  if (socket && !salaAtual) {
    socket.disconnect();
    socket = null;
  }
  if (conta) conectar();
}

async function aplicarConta(usuario) {
  conta = usuario;
  $('btn-conta').textContent = conta ? `${conta.avatar || '👤'} ${conta.nome} · ${eloTexto(conta.elo)}` : '👤 Entrar';
  if (conta) atualizarNaoLidas();
  else $('btn-conta').dataset.badge = '';
  $('btn-admin').hidden = !conta?.admin;
  if (conta?.admin) atualizarBadgeAdmin();
  $('apelido').disabled = !!conta;
  $('apelido').parentElement.title = conta ? 'Seu nome é o da sua conta' : '';
  $('btn-missoes').hidden = !conta;
  if (!conta) return atualizarTravasLoja();
  $('apelido').value = conta.nome;
  if (conta.tema) aplicarTema(conta.tema);
  atualizarTravasLoja();
  // Junta os problemas resolvidos neste aparelho com os da conta
  const daConta = new Set(conta.problemas || []);
  const soAqui = [...resolvidos].filter((i) => !daConta.has(i));
  resolvidos = new Set([...resolvidos, ...daConta]);
  guardar.salvar('xadrez-resolvidos', [...resolvidos]);
  if (soAqui.length) {
    try { conta = (await api('/progresso/problemas', { resolvidos: soAqui })).usuario; } catch { /* tenta de novo depois */ }
  }
  if (!$('opcoes-problema').hidden) atualizarProgressoProblemas();
}

async function carregarConta() {
  try {
    const r = await api('/eu');
    $('btn-conta').hidden = !r.contas;
    emailAtivo = !!r.emailAtivo;
    $('btn-esqueci').hidden = !emailAtivo;
    await aplicarConta(r.usuario);
    if (conta) conectar();
  } catch {
    $('btn-conta').hidden = true;
  }
}

/* ---------- Tela de entrar / criar conta ---------- */
let abaLogin = 'entrar';
function trocarAbaLogin(aba) {
  abaLogin = aba;
  document.querySelectorAll('.aba').forEach((b) => b.classList.toggle('ativa', b.dataset.aba === aba));
  const cadastro = aba === 'cadastrar';
  $('login-nome-label').hidden = !cadastro;
  $('login-nome').required = cadastro;
  $('login-email').autocomplete = cadastro ? 'email' : 'username';
  $('login-confirmar-label').hidden = !cadastro;
  $('login-dica').hidden = !cadastro;
  $('login-senha').autocomplete = cadastro ? 'new-password' : 'current-password';
  $('login-enviar').textContent = cadastro ? 'Criar conta' : 'Entrar';
  $('login-erro').hidden = true;
}
document.querySelectorAll('.aba').forEach((b) => (b.onclick = () => trocarAbaLogin(b.dataset.aba)));

$('btn-conta').onclick = () => {
  if (conta) return abrirPerfil();
  trocarAbaLogin('entrar');
  $('login-form').reset();
  $('login').hidden = false;
  $('login-email').focus();
};
$('login-fechar').onclick = () => ($('login').hidden = true);

/* ---------- Esqueci minha senha / confirmar e-mail ---------- */
let emailAtivo = false;
$('btn-esqueci').onclick = async () => {
  const email = $('login-email').value.trim();
  const erro = (t) => { $('login-erro').textContent = t; $('login-erro').hidden = false; };
  if (!email) return erro('Digite seu e-mail no campo acima e clique de novo em "Esqueci minha senha".');
  try {
    const r = await api('/esqueci-senha', { email });
    $('login').hidden = true;
    avisar('📧 ' + r.texto);
  } catch (err) {
    erro(err.message);
  }
};

let tokenRedefinir = null;
$('redefinir-form').onsubmit = async (e) => {
  e.preventDefault();
  const nova = $('redefinir-senha').value;
  const erro = (t) => { $('redefinir-erro').textContent = t; $('redefinir-erro').hidden = false; };
  if (nova !== $('redefinir-confirmar').value) return erro('As senhas não são iguais.');
  try {
    const r = await api('/redefinir-senha', { token: tokenRedefinir, nova });
    $('redefinir').hidden = true;
    await aplicarConta(r.usuario);
    renovarConexao();
    avisar('🔑 ' + r.texto);
  } catch (err) {
    erro(err.message);
  }
};
$('redefinir-fechar').onclick = () => ($('redefinir').hidden = true);

// Links que chegam por e-mail: ?redefinir=... e ?confirmar=...
async function tratarLinksDeEmail() {
  const p = new URLSearchParams(location.search);
  const limpar = () => history.replaceState(null, '', location.pathname);
  if (p.get('redefinir')) {
    tokenRedefinir = p.get('redefinir');
    limpar();
    $('redefinir').hidden = false;
    $('redefinir-senha').focus();
  } else if (p.get('confirmar')) {
    const token = p.get('confirmar');
    limpar();
    try {
      avisar((await api('/confirmar-email', { token })).texto);
      if (conta) conta.email_confirmado = true;
    } catch (err) {
      avisar(err.message);
    }
  }
}

$('login-form').onsubmit = async (e) => {
  e.preventDefault();
  const email = $('login-email').value.trim();
  const nome = $('login-nome').value.trim();
  const senha = $('login-senha').value;
  const erro = (t) => {
    $('login-erro').textContent = t;
    $('login-erro').hidden = false;
  };
  if (abaLogin === 'cadastrar' && senha !== $('login-confirmar').value) return erro('As senhas não são iguais.');
  $('login-enviar').disabled = true;
  try {
    const r = abaLogin === 'cadastrar'
      ? await api('/cadastrar', { email, nome, senha })
      : await api('/entrar', { email, senha });
    $('login').hidden = true;
    $('login-form').reset();
    await aplicarConta(r.usuario);
    renovarConexao();
    avisar(abaLogin === 'cadastrar' ? `Conta criada! Bem-vindo, ${conta.nome}! 🎉` : `Olá de novo, ${conta.nome}! 👋`);
  } catch (err) {
    erro(err.message);
  } finally {
    $('login-enviar').disabled = false;
  }
};

/* ---------- Minha conta ---------- */
async function abrirPerfil() {
  $('perfil').hidden = false;
  try {
    conta = (await api('/eu')).usuario || conta;
  } catch { /* mostra o que já tem */ }
  if (!conta) {
    $('perfil').hidden = true;
    return aplicarConta(null);
  }
  $('perfil-nome').textContent = conta.nome;
  $('perfil-email').textContent = conta.email || '';
  carregarCorresp();
  atualizarBotaoNotificacoes();
  // Situação do e-mail (confirmado ou não)
  const st = $('email-status');
  st.innerHTML = '';
  st.hidden = !conta.email || !emailAtivo;
  if (conta.email && emailAtivo) {
    const s = document.createElement('span');
    s.className = 'nota';
    s.textContent = conta.email_confirmado ? '✅ E-mail confirmado' : '⚠️ E-mail ainda não confirmado';
    st.appendChild(s);
    if (!conta.email_confirmado) {
      st.appendChild(botaoAdmin('📧 Reenviar confirmação', async () => {
        try { avisar((await api('/reenviar-confirmacao', {})).texto); } catch (err) { avisar(err.message); }
      }));
    }
  }
  $('email-form').hidden = !!conta.email;
  $('st-elo').textContent = eloTexto(conta.elo);
  const proxima = LIGAS.find((l) => l.min > conta.elo);
  $('st-elo-liga').textContent = `ELO · ${liga(conta.elo).nome}` + (proxima ? ` (faltam ${proxima.min - conta.elo} p/ ${proxima.nome})` : '');
  $('st-online').textContent = `${conta.vitorias}/${conta.empates}/${conta.derrotas}`;
  $('st-bot').textContent = `${conta.bot_vitorias}/${conta.bot_empates}/${conta.bot_derrotas}`;
  $('st-problemas').textContent = `${resolvidos.size}/${PROBLEMAS.length}`;
  carregarAmigos();
  carregarPartidas();
  mostrarAvatares();
}
$('perfil-fechar').onclick = () => ($('perfil').hidden = true);

$('btn-sair-conta').onclick = async () => {
  try { await api('/sair', {}); } catch { /* sai mesmo assim */ }
  $('perfil').hidden = true;
  $('apelido').value = '';
  guardar.salvar('xadrez-nome', '');
  await aplicarConta(null);
  renovarConexao();
  avisar('Você saiu da conta.');
};

$('senha-form').onsubmit = async (e) => {
  e.preventDefault();
  try {
    await api('/trocar-senha', { atual: $('senha-atual').value, nova: $('senha-nova').value });
    $('senha-form').reset();
    avisar('Senha trocada! 🔑');
  } catch (err) {
    avisar(err.message);
  }
};

const MOTIVOS = { mate: 'xeque-mate', tempo: 'tempo', desistencia: 'desistência', abandono: 'abandono', acordo: 'acordo', afogamento: 'afogamento', repeticao: 'repetição', material: 'material insuficiente', empate: 'empate' };

async function carregarPartidas() {
  const el = $('partidas-lista');
  el.textContent = 'Carregando...';
  try {
    const lista = await api('/partidas');
    el.innerHTML = '';
    if (!lista.length) el.textContent = 'Nenhuma partida online ainda.';
    for (const p of lista) {
      const div = document.createElement('div');
      div.className = 'partida ' + p.resultado;
      const icone = { vitoria: '🏆 Vitória', derrota: '❌ Derrota', empate: '🤝 Empate' }[p.resultado];
      const data = new Date(p.quando).toLocaleDateString('pt-BR');
      const span = document.createElement('span');
      span.textContent = `${icone} contra ${p.oponente} · ${MOTIVOS[p.motivo] || p.motivo} · ${data}`;
      div.appendChild(span);
      if (p.temReplay) div.appendChild(botaoReplay(p.id, p.cor));
      el.appendChild(div);
    }
  } catch {
    el.textContent = 'Não foi possível carregar.';
  }
}

function linhaAmigo(texto, botoes, nome) {
  const div = document.createElement('div');
  div.className = 'amigo';
  const span = document.createElement('span');
  if (nome) span.append(linkPerfil(nome), document.createTextNode(texto));
  else span.textContent = texto;
  div.appendChild(span);
  for (const [rotulo, acao, destaque] of botoes) {
    const b = document.createElement('button');
    b.textContent = rotulo;
    if (destaque) b.className = 'destaque';
    b.onclick = acao;
    div.appendChild(b);
  }
  return div;
}

async function acaoAmigo(caminho, id) {
  try {
    await api(caminho, { id });
  } catch (err) {
    avisar(err.message);
  }
  carregarAmigos();
}

function desafiar(amigo) {
  $('perfil').hidden = true;
  amigoParaConvidar = amigo;
  const [minutos, incremento] = $('relogio-online').value.split('+').map(Number);
  salaAtual = null;
  conectar().emit('criar-sala', { nome: meuNome(), id: meuId, sessao: minhaSessao, minutos, incremento });
}

async function carregarAmigos() {
  const lista = $('amigos-lista');
  const recebidos = $('amigos-recebidos');
  const enviados = $('amigos-enviados');
  try {
    const r = await api('/amigos');
    recebidos.innerHTML = '';
    lista.innerHTML = '';
    enviados.innerHTML = '';
    for (const a of r.recebidos) {
      recebidos.appendChild(linhaAmigo(`📩 ${a.nome} quer ser seu amigo`, [
        ['Aceitar', () => acaoAmigo('/amigos/aceitar', a.id), true],
        ['Recusar', () => acaoAmigo('/amigos/remover', a.id)],
      ]));
    }
    if (!r.amigos.length) {
      const p = document.createElement('p');
      p.className = 'nota';
      p.textContent = 'Você ainda não tem amigos aqui. Adicione pelo nome de usuário!';
      lista.appendChild(p);
    }
    for (const a of r.amigos) {
      const estado = a.jogando ? '🟡 jogando' : a.online ? '🟢 online' : '⚪ offline';
      const botoes = [];
      if (a.online && !a.jogando) botoes.push(['⚔️ Desafiar', () => desafiar(a), true]);
      if (a.jogando && a.sala) botoes.push(['👁 Assistir', () => assistirPartida(a.sala)]);
      botoes.push([a.naoLidas ? `💬 ${a.naoLidas}` : '💬', () => abrirDm(a), !!a.naoLidas]);
      botoes.push(['📨', async () => {
        const ok = await perguntarPorCima(`Desafiar ${a.nome} para uma partida por correspondência (1 dia por lance)?`);
        if (!ok) return;
        try { avisar((await api('/corresp/desafiar', { nome: a.nome })).texto); } catch (err) { avisar(err.message); }
        carregarCorresp();
      }]);
      botoes.push(['✕', async () => {
        const ok = await perguntarPorCima(`Desfazer a amizade com ${a.nome}?`);
        if (ok) acaoAmigo('/amigos/remover', a.id);
      }]);
      const linha = linhaAmigo(` · ${eloTexto(a.elo)} ELO · ${estado}`, botoes, a.nome);
      if (a.avatar) linha.firstChild.prepend(a.avatar + ' ');
      linha.lastChild.title = 'Desfazer amizade';
      lista.appendChild(linha);
    }
    for (const a of r.enviados) {
      enviados.appendChild(linhaAmigo(`⏳ Pedido enviado para ${a.nome}`, [['Cancelar', () => acaoAmigo('/amigos/remover', a.id)]]));
    }
  } catch (err) {
    lista.textContent = err.message;
  }
}

// O diálogo de pergunta fica por baixo do perfil; esconde o perfil enquanto pergunta
async function perguntarPorCima(texto) {
  $('perfil').hidden = true;
  const r = await perguntar(texto, 'Sim', 'Não');
  $('perfil').hidden = false;
  return r;
}

$('amigo-form').onsubmit = async (e) => {
  e.preventDefault();
  const nome = $('amigo-nome').value.trim();
  if (!nome) return;
  try {
    const r = await api('/amigos/pedir', { nome });
    $('amigo-nome').value = '';
    avisar(r.texto);
  } catch (err) {
    avisar(err.message);
  }
  carregarAmigos();
};

$('email-form').onsubmit = async (e) => {
  e.preventDefault();
  try {
    conta = (await api('/email', { email: $('email-novo').value.trim() })).usuario;
    await aplicarConta(conta);
    avisar('E-mail salvo! Agora você entra com ele. ✉️');
    abrirPerfil();
  } catch (err) {
    avisar(err.message);
  }
};

$('troca-email-form').onsubmit = async (e) => {
  e.preventDefault();
  try {
    const r = await api('/trocar-email', { email: $('troca-email-novo').value.trim(), senha: $('troca-email-senha').value });
    $('troca-email-form').reset();
    $('trocar-email').open = false;
    await aplicarConta(r.usuario);
    avisar(conta.admin ? 'E-mail trocado! Você agora tem acesso ao painel de admin. 🛠️' : 'E-mail trocado! ✉️');
    abrirPerfil();
  } catch (err) {
    avisar(err.message);
  }
};

/* ---------- Painel do administrador ---------- */
let abaAdmin = 'resumo';
const dataHora = (d) => (d ? new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—');

// Monta uma tabela com segurança (textContent, nunca HTML vindo do banco)
function tabela(colunas, linhas) {
  const t = document.createElement('table');
  t.className = 'admin-tabela';
  const cab = t.createTHead().insertRow();
  for (const c of colunas) {
    const th = document.createElement('th');
    th.textContent = c;
    cab.appendChild(th);
  }
  const corpo = t.createTBody();
  for (const celulas of linhas) {
    const tr = corpo.insertRow();
    for (const valor of celulas) {
      const td = tr.insertCell();
      if (valor instanceof Node) td.appendChild(valor);
      else td.textContent = valor ?? '—';
    }
  }
  if (!linhas.length) {
    const td = corpo.insertRow().insertCell();
    td.colSpan = colunas.length;
    td.textContent = 'Nada por aqui ainda.';
  }
  return t;
}

function botaoAdmin(texto, acao, classe = '') {
  const b = document.createElement('button');
  b.textContent = texto;
  b.className = classe;
  b.onclick = acao;
  return b;
}

async function acaoAdmin(caminho, corpo, confirmacao) {
  $('admin').hidden = true;
  const ok = confirmacao ? await perguntar(confirmacao, 'Confirmar', 'Cancelar') : true;
  $('admin').hidden = false;
  if (!ok) return;
  try {
    const r = await api(caminho, corpo);
    avisar(r.texto || 'Feito!');
  } catch (err) {
    avisar(err.message);
  }
  carregarAdmin();
}

async function carregarAdmin() {
  const el = $('admin-conteudo');
  document.querySelectorAll('.aba-admin').forEach((b) => b.classList.toggle('ativa', b.dataset.aba === abaAdmin));
  el.textContent = 'Carregando...';
  try {
    if (abaAdmin === 'resumo') {
      const r = await api('/admin/resumo');
      el.innerHTML = '';
      const grade = document.createElement('div');
      grade.className = 'stats admin-stats';
      const itens = [
        [r.contas, 'contas'], [r.contas_hoje, 'contas novas (24h)'], [r.usuarios_online, 'contas online agora'],
        [r.conexoes, 'pessoas no site agora'], [r.logins_hoje, 'logins (24h)'], [r.falhas_hoje, 'logins errados (24h)'],
        [r.salas.filter((s) => s.estado === 'jogando').length, 'partidas acontecendo'], [r.partidas_hoje, 'partidas (24h)'],
        [r.partidas_total, 'partidas no total'], [r.bloqueadas, 'contas bloqueadas'],
        [r.denuncias_abertas, 'denúncias para analisar'],
      ];
      mostrarBadge(r.denuncias_abertas);
      for (const [n, rotulo] of itens) {
        const d = document.createElement('div');
        const b = document.createElement('b');
        b.textContent = n;
        const s = document.createElement('small');
        s.textContent = rotulo;
        d.append(b, s);
        grade.appendChild(d);
      }
      el.appendChild(grade);
      // 📢 Aviso para todos (faixa no topo do site)
      const avisoBox = document.createElement('div');
      avisoBox.className = 'backup';
      const avTxt = document.createElement('p');
      avTxt.className = 'nota';
      avTxt.textContent = '📢 Aviso para todos: aparece numa faixa no topo do site para todo mundo (ex.: "Torneio hoje às 20h!"). Deixe vazio e publique para tirar o aviso.';
      const avLinha = document.createElement('div');
      avLinha.className = 'linha';
      const avInput = Object.assign(document.createElement('input'), { maxLength: 200, placeholder: 'Escreva o aviso...', style: 'flex:1;min-width:0' });
      try { avInput.value = (await (await fetch('/api/aviso')).json()).texto || ''; } catch { /* sem aviso */ }
      avLinha.append(avInput, botaoAdmin('📢 Publicar', async () => {
        try { avisar((await api('/admin/aviso', { texto: avInput.value })).texto); } catch (err) { avisar(err.message); }
      }, 'destaque'));
      avisoBox.append(avTxt, avLinha);
      el.appendChild(avisoBox);
      // Backup: baixa uma cópia de todo o banco (guarde no seu computador)
      const backup = document.createElement('div');
      backup.className = 'backup';
      const txt = document.createElement('p');
      txt.className = 'nota';
      txt.textContent = '💾 Backup: baixa um arquivo com todas as contas, partidas, amigos e conquistas. Guarde no seu computador ou no Google Drive (tem e-mails, então não compartilhe).';
      backup.append(txt, botaoAdmin('⬇️ Baixar backup agora', () => { location.href = '/api/admin/backup'; }, 'destaque'));
      el.appendChild(backup);
    } else if (abaAdmin === 'denuncias') {
      const lista = await api('/admin/denuncias');
      mostrarBadge(lista.filter((d) => d.estado === 'aberta').length);
      const MOT = { ofensa: 'Ofensa', assedio: 'Assédio/ameaça', spam: 'Spam', trapaca: 'Trapaça', outro: 'Outro' };
      const EST = { aberta: '🔴 aberta', bloqueado: '⛔ bloqueado', ignorada: '⚪ ignorada' };
      el.innerHTML = '';
      el.appendChild(tabela(
        ['Quando', 'Estado', 'Denunciado', 'Mensagem', 'Motivo', 'Detalhes', 'Quem denunciou', 'Ações'],
        lista.map((d) => {
          const acoes = document.createElement('div');
          acoes.className = 'acoes';
          if (d.estado === 'aberta') {
            if (d.denunciado_id && !d.denunciado_admin && !d.ja_bloqueado) {
              acoes.appendChild(botaoAdmin('⛔ Bloquear', () =>
                acaoAdmin('/admin/denuncias/resolver', { id: d.id, acao: 'bloquear' }, `Bloquear ${d.denunciado_nome}? A pessoa sai na hora e não consegue mais entrar.`), 'perigo'));
            }
            if (!d.denunciado_id && d.denunciado_ip) {
              acoes.appendChild(botaoAdmin('🚫 Banir IP', () =>
                acaoAdmin('/admin/denuncias/resolver', { id: d.id, acao: 'banir-ip' }, `Banir o IP de ${d.denunciado_nome} (convidado)? Ninguém desse IP vai conseguir entrar no site.`), 'perigo'));
            }
            acoes.appendChild(botaoAdmin('Ignorar', () => acaoAdmin('/admin/denuncias/resolver', { id: d.id, acao: 'ignorar' })));
          } else {
            acoes.textContent = d.resolvido_em ? dataHora(d.resolvido_em) : '';
          }
          const quem = d.denunciado_nome + (d.denunciado_id ? '' : ' (convidado)') + (d.total_contra > 1 ? ` · ${d.total_contra} denúncias` : '');
          const msg = document.createElement('span');
          msg.className = 'msg-denunciada';
          msg.textContent = `“${d.mensagem}”`;
          return [dataHora(d.criado_em), EST[d.estado] || d.estado, quem, msg, MOT[d.motivo] || d.motivo, d.detalhes, d.denunciante_nome, acoes];
        })
      ));
    } else if (abaAdmin === 'contas') {
      el.innerHTML = '';
      const busca = document.createElement('input');
      busca.placeholder = 'Buscar por apelido ou e-mail...';
      busca.className = 'admin-busca';
      busca.value = carregarAdmin.busca || '';
      busca.onkeydown = (e) => {
        if (e.key === 'Enter') {
          carregarAdmin.busca = busca.value;
          carregarAdmin();
        }
      };
      el.appendChild(busca);
      const lista = await api('/admin/usuarios?busca=' + encodeURIComponent(carregarAdmin.busca || ''));
      el.appendChild(tabela(
        ['Apelido', 'E-mail', 'Status', 'ELO', 'Online V/E/D', 'Bot V/E/D', 'Probl.', 'Amigos', 'Criada', 'Último login', 'Ações'],
        lista.map((u) => {
          const acoes = document.createElement('div');
          acoes.className = 'acoes';
          if (!u.admin) {
            acoes.append(
              botaoAdmin(u.bloqueado ? 'Desbloquear' : 'Bloquear', () =>
                acaoAdmin('/admin/bloquear', { id: u.id, bloquear: !u.bloqueado }, u.bloqueado ? null : `Bloquear ${u.nome}? A pessoa sai na hora e não consegue mais entrar.`)),
              botaoAdmin(u.chat_bloqueado ? '🔊 Liberar chat' : '🔇 Silenciar', () =>
                acaoAdmin('/admin/silenciar', { id: u.id, silenciar: !u.chat_bloqueado }, u.chat_bloqueado ? null : `Proibir ${u.nome} de usar o chat e as mensagens? A pessoa continua podendo jogar.`)),
              botaoAdmin('Nova senha', async () => {
                $('admin').hidden = true;
                const nova = prompt(`Nova senha para ${u.nome} (mínimo 6 caracteres):`);
                $('admin').hidden = false;
                if (nova) acaoAdmin('/admin/senha', { id: u.id, nova });
              }),
              botaoAdmin('Excluir', () =>
                acaoAdmin('/admin/excluir', { id: u.id }, `Excluir a conta de ${u.nome} para sempre? Isso não pode ser desfeito.`), 'perigo'),
            );
          } else {
            acoes.textContent = '👑 admin';
          }
          const status = (u.bloqueado ? '⛔ bloqueada' : u.jogando ? '🟡 jogando' : u.online ? '🟢 online' : '⚪ offline') + (u.chat_bloqueado ? ' · 🔇' : '');
          return [u.nome, (u.email || '') + (u.email_confirmado ? ' ✅' : ''), status, eloTexto(u.elo), `${u.vitorias}/${u.empates}/${u.derrotas}`,
            `${u.bot_vitorias}/${u.bot_empates}/${u.bot_derrotas}`, u.problemas, u.amigos, dataHora(u.criado_em), dataHora(u.ultimo_login), acoes];
        })
      ));
    } else if (abaAdmin === 'logins') {
      const lista = await api('/admin/logins');
      const TIPOS = { login: 'login', cadastro: 'criou conta', 'troca-email': 'trocou e-mail', 'senha-errada': 'senha errada', 'conta-bloqueada': 'conta bloqueada',
        'bloqueado-tentativas': 'muitas tentativas', 'pediu-nova-senha': 'pediu nova senha', 'redefiniu-senha': 'trocou a senha pelo e-mail' };
      el.innerHTML = '';
      el.appendChild(tabela(
        ['Quando', 'Resultado', 'Conta', 'E-mail digitado', 'IP', 'Navegador', ''],
        lista.map((l) => [dataHora(l.quando), (l.sucesso ? '✅ ' : '❌ ') + (TIPOS[l.tipo] || l.tipo), l.nome, l.email, l.ip, l.navegador,
          l.ip ? botaoAdmin('🚫 Banir IP', () => acaoAdmin('/admin/banir-ip', { ip: l.ip, motivo: `login de ${l.nome || l.email}` },
            `Banir o IP ${l.ip}? Ninguém desse endereço vai conseguir entrar no site.`), 'perigo') : ''])
      ));
    } else if (abaAdmin === 'ips') {
      const lista = await api('/admin/ips');
      el.innerHTML = '';
      const form = document.createElement('form');
      form.className = 'linha';
      const input = Object.assign(document.createElement('input'), { placeholder: 'IP para banir (ex.: 200.100.50.25)' });
      const motivo = Object.assign(document.createElement('input'), { placeholder: 'Motivo (opcional)' });
      form.append(input, motivo, botaoAdmin('🚫 Banir', null, 'perigo'));
      form.onsubmit = (e) => {
        e.preventDefault();
        if (input.value.trim()) acaoAdmin('/admin/banir-ip', { ip: input.value.trim(), motivo: motivo.value });
      };
      el.appendChild(form);
      el.appendChild(tabela(['IP', 'Motivo', 'Desde', ''], lista.map((b) =>
        [b.ip, b.motivo, dataHora(b.criado_em), botaoAdmin('Liberar', () => acaoAdmin('/admin/desbanir-ip', { ip: b.ip }))])));
    } else if (abaAdmin === 'salas') {
      const lista = await api('/admin/salas');
      const nomeJ = (j) => (j ? `${j.nome}${j.conta ? '' : ' (convidado)'}${j.conectado ? '' : ' ⚠️'}` : '—');
      const ESTADOS = { esperando: '⏳ esperando', jogando: '♟️ jogando', terminada: '🏁 terminada' };
      el.innerHTML = '';
      el.appendChild(tabela(
        ['Código', 'Estado', 'Brancas', 'Pretas', 'Lances', 'Relógio'],
        lista.map((s) => [s.codigo, ESTADOS[s.estado], nomeJ(s.brancas), nomeJ(s.pretas), s.lances, s.relogio])
      ));
    } else if (abaAdmin === 'partidas') {
      const lista = await api('/admin/partidas');
      el.innerHTML = '';
      el.appendChild(tabela(
        ['Quando', 'Brancas', 'Pretas', 'Resultado', 'Motivo', 'Lances', ''],
        lista.map((p) => [dataHora(p.criado_em), p.branco_nome, p.preto_nome,
          p.vencedor === 'w' ? 'Brancas venceram' : p.vencedor === 'b' ? 'Pretas venceram' : 'Empate', MOTIVOS[p.motivo] || p.motivo, p.lances,
          p.tem_replay ? botaoAdmin(p.destaque ? '⭐ Destacada' : '☆ Destacar', () => acaoAdmin('/admin/destacar', { id: p.id, destaque: !p.destaque }), p.destaque ? 'destaque' : '') : ''])
      ));
    } else if (abaAdmin === 'trapaca') {
      await mostrarSuspeitos(el);
    }
  } catch (err) {
    el.textContent = err.message;
  }
}

// Número de denúncias abertas no botão Admin e na aba
function mostrarBadge(n) {
  $('admin-badge').textContent = n;
  $('admin-badge').hidden = !n;
  $('btn-admin').textContent = n ? `🛠️ Admin · 🚩${n}` : '🛠️ Admin';
}
async function atualizarBadgeAdmin() {
  if (!conta?.admin) return;
  try { mostrarBadge((await api('/admin/resumo')).denuncias_abertas); } catch { /* sem badge */ }
}

document.querySelectorAll('.aba-admin').forEach((b) => (b.onclick = () => {
  abaAdmin = b.dataset.aba;
  carregarAdmin();
}));
$('btn-admin').onclick = () => {
  $('admin').hidden = false;
  carregarAdmin();
};
$('admin-fechar').onclick = () => ($('admin').hidden = true);
$('admin-atualizar').onclick = carregarAdmin;

// Na sala de espera: botões para chamar amigos online
async function mostrarAmigosParaConvidar() {
  const el = $('convite-amigos');
  el.hidden = true;
  if (!conta) return;
  try {
    const { amigos } = await api('/amigos');
    const livres = amigos.filter((a) => a.online && !a.jogando);
    el.innerHTML = '';
    if (!livres.length) return;
    const t = document.createElement('small');
    t.textContent = 'Amigos online:';
    el.appendChild(t);
    for (const a of livres) {
      const b = document.createElement('button');
      b.textContent = `📨 ${a.nome}`;
      b.onclick = () => {
        socket.emit('convidar', a.id);
        b.disabled = true;
        b.textContent = `✓ ${a.nome}`;
      };
      el.appendChild(b);
    }
    el.hidden = false;
  } catch { /* sem amigos para mostrar */ }
}

/* ============================================================
   SOCIAL: avatar, mensagens privadas, assistir e torneios
============================================================ */

/* ---------- Avatar ---------- */
let listaAvatares = null;
async function mostrarAvatares() {
  const el = $('avatares');
  if (!listaAvatares) {
    try { listaAvatares = await api('/avatares'); } catch { return; }
  }
  el.innerHTML = '';
  // Avatares especiais comprados na 🛍️ loja entram no fim da lista
  const especiais = (conta?.compras || []).filter((i) => i.startsWith('avatar:')).map((i) => i.slice(7));
  for (const a of [...listaAvatares, ...especiais]) {
    const b = document.createElement('button');
    b.className = 'avatar-op' + (conta?.avatar === a ? ' ativo' : '');
    b.textContent = a;
    b.onclick = async () => {
      try {
        conta = (await api('/avatar', { avatar: a })).usuario;
        await aplicarConta(conta);
        renovarConexao(); // a conexão online passa a mostrar o avatar novo nas próximas partidas
        mostrarAvatares();
        avisar(`Avatar trocado para ${a}`);
      } catch (err) { avisar(err.message); }
    };
    el.appendChild(b);
  }
}

/* ---------- 💬 Mensagens privadas ---------- */
let dmAberta = null; // { id, nome }
function adicionarDm({ minha, texto, quando }) {
  const d = document.createElement('div');
  d.className = 'dm-msg' + (minha ? ' minha' : '');
  const t = document.createElement('span');
  t.textContent = texto;
  const h = document.createElement('small');
  h.textContent = new Date(quando).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  d.append(t, h);
  $('dm-msgs').appendChild(d);
  $('dm-msgs').scrollTop = $('dm-msgs').scrollHeight;
}
async function abrirDm(amigo) {
  dmAberta = amigo;
  $('perfil').hidden = true;
  $('dm-titulo').textContent = `💬 ${amigo.avatar || ''} ${amigo.nome}`;
  $('dm-msgs').innerHTML = '<p class="nota">Carregando...</p>';
  $('dm').hidden = false;
  try {
    const msgs = await api('/mensagens/' + amigo.id);
    $('dm-msgs').innerHTML = msgs.length ? '' : '<p class="nota">Nenhuma mensagem ainda. Diga oi! 👋</p>';
    msgs.forEach(adicionarDm);
  } catch (err) {
    $('dm-msgs').textContent = err.message;
  }
  atualizarNaoLidas();
  $('dm-texto').focus();
}
$('dm-form').onsubmit = async (e) => {
  e.preventDefault();
  const texto = $('dm-texto').value.trim();
  if (!texto || !dmAberta) return;
  $('dm-texto').value = '';
  try {
    if ($('dm-msgs').querySelector('.nota')) $('dm-msgs').innerHTML = '';
    adicionarDm(await api('/mensagens', { para: dmAberta.id, texto }));
  } catch (err) {
    avisar(err.message);
  }
};
$('dm-fechar').onclick = () => {
  $('dm').hidden = true;
  dmAberta = null;
  abrirPerfil();
};
async function atualizarNaoLidas() {
  if (!conta) return;
  try {
    const { n } = await api('/mensagens-nao-lidas');
    $('btn-conta').dataset.badge = n || '';
  } catch { /* sem badge */ }
}

/* ---------- 👁 Assistir ---------- */
function assistirPartida(codigo) {
  document.querySelectorAll('.overlay').forEach((o) => (o.hidden = true));
  if (salaAtual && socket) socket.emit('sair-sala');
  salaAtual = null;
  assistindo = codigo;
  const s = conectar();
  if (s.connected) s.emit('assistir', codigo);
}

async function carregarAoVivo() {
  const el = $('ao-vivo-lista');
  el.textContent = 'Carregando...';
  try {
    const lista = await (await fetch('/api/ao-vivo')).json();
    el.innerHTML = '';
    if (!lista.length) {
      el.innerHTML = '<p class="nota">Nenhuma partida acontecendo agora. Que tal começar uma? ⚡</p>';
      return;
    }
    for (const p of lista) {
      const d = document.createElement('div');
      d.className = 'ao-vivo-item';
      const t = document.createElement('div');
      const nomeJ = (j) => `${j.avatar ? j.avatar + ' ' : ''}${j.nome}${j.elo != null ? ` (${j.elo})` : ''}`;
      const b = document.createElement('b');
      b.textContent = `${nomeJ(p.brancas)}  ×  ${nomeJ(p.pretas)}`;
      const s = document.createElement('small');
      s.className = 'nota';
      s.textContent = `${p.torneio ? '🏟️ ' + p.torneio + ' · ' : ''}${p.lances} lances · ${p.relogio}${p.espectadores ? ` · 👁 ${p.espectadores}` : ''}`;
      t.append(b, s);
      d.append(t, botaoAdmin('👁 Assistir', () => assistirPartida(p.codigo), 'destaque'));
      el.appendChild(d);
    }
  } catch {
    el.textContent = 'Não foi possível carregar.';
  }
}
$('btn-ao-vivo').onclick = () => {
  $('ao-vivo').hidden = false;
  carregarAoVivo();
};
$('ao-vivo-atualizar').onclick = carregarAoVivo;
$('ao-vivo-fechar').onclick = () => ($('ao-vivo').hidden = true);

/* ---------- 🏟️ Torneios ---------- */
let torneioAberto = null;
function jogarPartidaTorneio(codigo) {
  document.querySelectorAll('.overlay').forEach((o) => (o.hidden = true));
  assistindo = null;
  escolherModo('online');
  entrarNaSala(codigo);
}

async function carregarTorneios(abrirId) {
  const lista = $('torneios-lista');
  $('torneio-criar').hidden = !conta?.admin;
  $('torneio-auto').hidden = !conta?.admin;
  if (conta?.admin) carregarTorneioAuto();
  try {
    const ts = await api('/torneios');
    lista.innerHTML = '';
    if (!ts.length) lista.innerHTML = '<p class="nota">Nenhum torneio ainda. ' + (conta?.admin ? 'Crie o primeiro acima!' : 'Fique de olho: o administrador cria os torneios.') + '</p>';
    const EST = { inscricoes: '🟢 inscrições abertas', andamento: '⚔️ em andamento', terminado: '🏁 terminado' };
    for (const t of ts) {
      const b = document.createElement('button');
      b.className = 'torneio-item' + (t.id === abrirId ? ' ativo' : '');
      const n = document.createElement('b');
      n.textContent = (t.tipo === 'arena' && !t.nome.startsWith('⚡') ? '⚡ ' : '') + t.nome + (t.inscrito ? ' ✅' : '');
      const s = document.createElement('small');
      s.textContent = `${EST[t.estado]} · ${t.inscritos}/${t.maximo} · ⏱ ${t.minutos}${t.incremento ? '+' + t.incremento : ''} min` + (textoRequisitos(t) ? ` · 📋 ${textoRequisitos(t)}` : '') + (t.estado === 'inscricoes' && t.comeca_em ? ` · ⏰ ${quandoTexto(t.comeca_em)}` : '') + (t.vencedor_nome ? ` · 🏆 ${t.vencedor_nome}` : '');
      b.append(n, s);
      b.onclick = () => carregarTorneios(t.id);
      lista.appendChild(b);
    }
    const id = abrirId || ts[0]?.id;
    if (id) await mostrarTorneio(id);
    else $('torneio-detalhe').innerHTML = '';
  } catch (err) {
    lista.textContent = err.message;
  }
}

// "ELO 300 a 900", "ELO 600 ou mais", "ELO até 300" (ou vazio = aberto a todos)
function textoRequisitos(t) {
  if (t.elo_min != null && t.elo_max != null) return `ELO ${t.elo_min} a ${t.elo_max}`;
  if (t.elo_min != null) return `ELO ${t.elo_min} ou mais`;
  if (t.elo_max != null) return `ELO até ${t.elo_max}`;
  return '';
}
function eloServe(t) {
  const elo = Math.round(Number(conta?.elo) || 0);
  return (t.elo_min == null || elo >= t.elo_min) && (t.elo_max == null || elo <= t.elo_max);
}

async function mostrarTorneio(id) {
  torneioAberto = id;
  const el = $('torneio-detalhe');
  let t;
  try { t = await api('/torneios/' + id); } catch (err) { el.textContent = err.message; return; }
  el.innerHTML = '';
  const h = document.createElement('h3');
  h.textContent = `🏟️ ${t.nome}`;
  const info = document.createElement('p');
  info.className = 'nota';
  const ritmoTxt = `⏱ ${t.minutos} min${t.incremento ? ` + ${t.incremento}s` : ''} · até ${t.maximo} jogadores`;
  info.textContent = t.tipo === 'arena'
    ? `⚡ Arena de ${t.duracao || 30} min · ${ritmoTxt} · vitória = 2 pontos, empate = 1 · depois de 2 vitórias seguidas 🔥 tudo vale o dobro · quem termina uma partida já entra na próxima`
    : `Mata-mata · ${ritmoTxt} · empate: quem jogou de pretas avança · quem não aparecer em 3 minutos perde por W.O.`;
  el.append(h, info);
  if (t.estado === 'inscricoes' && t.comeca_em) {
    el.appendChild(Object.assign(document.createElement('p'), { className: 'torneio-req', textContent: `⏰ Começa sozinho ${quandoTexto(t.comeca_em)}. Esteja online na hora!` }));
  }
  const req = textoRequisitos(t);
  if (req) {
    const p = document.createElement('p');
    p.className = 'torneio-req';
    p.textContent = `📋 Requisito: ${req}`;
    el.appendChild(p);
  }
  if (t.descricao) {
    const p = document.createElement('p');
    p.className = 'torneio-desc';
    p.textContent = t.descricao;
    el.appendChild(p);
  }
  // Pódio: 1º = vencedor da final, 2º = quem perdeu a final, 3º = vencedor da disputa de 3º lugar
  if (t.partidas.length && t.tipo !== 'arena') {
    const tot = Math.round(Math.log2(t.partidas.filter((p) => p.rodada === 1).length * 2));
    const fin = t.partidas.find((p) => p.rodada === tot && p.posicao === 0);
    const ter = tot >= 2 && t.partidas.find((p) => p.rodada === tot && p.posicao === 1);
    const perdeu = (p) => (p.vencedor_id === p.branco_id ? p.preto_nome : p.branco_nome);
    const podio = [];
    if (fin?.estado === 'terminada') podio.push(`🥇 ${fin.vencedor_nome}`, `🥈 ${perdeu(fin)}`);
    if (ter?.estado === 'terminada') podio.push(`🥉 ${ter.vencedor_nome}`);
    else if (fin?.estado === 'terminada' && !ter && tot >= 2) {
      // Sem disputa de 3º (uma semifinal foi folga, ou torneio antigo): 3º é quem perdeu semifinal de verdade
      for (const semi of t.partidas.filter((p) => p.rodada === tot - 1 && p.branco_id && p.preto_id && p.vencedor_id)) {
        podio.push(`🥉 ${perdeu(semi)}`);
      }
    }
    if (podio.length) {
      const c = document.createElement('p');
      c.className = 'campeao';
      c.textContent = podio.join('   ');
      el.appendChild(c);
    }
  }

  // Botões
  const acoes = document.createElement('div');
  acoes.className = 'linha';
  const inscrito = t.jogadores.some((j) => j.usuario_id === t.euId);
  const acao = (caminho, confirmar) => async () => {
    if (confirmar) {
      $('torneios').hidden = true;
      const ok = await perguntar(confirmar, 'Sim', 'Não');
      $('torneios').hidden = false;
      if (!ok) return;
    }
    try { avisar((await api(`/torneios/${id}/${caminho}`, {})).texto); } catch (err) { avisar(err.message); }
    carregarTorneios(caminho === 'cancelar' ? null : id);
  };
  if (t.estado === 'inscricoes') {
    if (!conta) acoes.appendChild(Object.assign(document.createElement('span'), { className: 'nota', textContent: 'Entre na sua conta para se inscrever.' }));
    else if (inscrito) acoes.appendChild(botaoAdmin('Sair do torneio', acao('sair')));
    else if (!eloServe(t)) acoes.appendChild(Object.assign(document.createElement('span'), { className: 'nota', textContent: `Seu ELO (${Math.round(conta.elo || 0)}) não está dentro do requisito deste torneio.` }));
    else if (t.jogadores.length < t.maximo) acoes.appendChild(botaoAdmin('✍️ Inscrever-me', acao('entrar'), 'destaque'));
    if (t.admin) acoes.appendChild(botaoAdmin('▶ Começar torneio', acao('comecar', `Começar "${t.nome}" com ${t.jogadores.length} jogadores? As inscrições fecham.`), 'destaque'));
  }
  const arenaAberta = t.tipo === 'arena' && t.estado === 'andamento' && new Date(t.termina_em) > new Date(t.agora);
  if (arenaAberta && conta) {
    const eu = t.jogadores.find((j) => j.usuario_id === t.euId);
    if (eu) acoes.appendChild(botaoAdmin(eu.pausado ? '▶ Voltar a jogar' : '⏸ Pausar', acao('pausar'), eu.pausado ? 'destaque' : ''));
    else if (eloServe(t) && t.jogadores.length < t.maximo) acoes.appendChild(botaoAdmin('⚡ Entrar na arena', acao('entrar'), 'destaque'));
  }
  if (t.admin) acoes.appendChild(botaoAdmin('✏️ Editar', () => editarTorneio(t)));
  if (t.admin && t.estado !== 'terminado') acoes.appendChild(botaoAdmin('Cancelar torneio', acao('cancelar', `Cancelar "${t.nome}"? Isso apaga o torneio.`), 'perigo'));
  el.appendChild(acoes);

  if (t.estado === 'inscricoes') {
    const h2 = document.createElement('h3');
    h2.textContent = `✍️ Inscritos (${t.jogadores.length}/${t.maximo})`;
    const ul = document.createElement('div');
    ul.className = 'inscritos';
    if (!t.jogadores.length) ul.textContent = 'Ninguém ainda. Seja o primeiro!';
    for (const j of t.jogadores) ul.appendChild(linkPerfil(j.nome));
    el.append(h2, ul);
    return;
  }
  if (t.tipo === 'arena') return mostrarArena(el, t);

  // Chaveamento: uma coluna por rodada
  const rodadas = Math.max(...t.partidas.map((p) => p.rodada));
  const primeira = t.partidas.filter((p) => p.rodada === 1).length;
  const total = Math.round(Math.log2(primeira * 2));
  const chave = document.createElement('div');
  chave.className = 'chave';
  const nomeRodada = (r) => (r === total ? 'Final' : r === total - 1 ? 'Semifinal' : r === total - 2 ? 'Quartas' : `Rodada ${r}`);
  for (let r = 1; r <= Math.max(rodadas, total); r++) {
    const col = document.createElement('div');
    col.className = 'chave-col';
    const tit = document.createElement('small');
    tit.textContent = nomeRodada(r);
    col.appendChild(tit);
    const partidas = t.partidas.filter((p) => p.rodada === r);
    const qtd = primeira / 2 ** (r - 1);
    // Na coluna da final também entra a disputa de 3º lugar (posição 1), se existir
    const temTerceiro = r === total && total >= 2 && partidas.some((x) => x.posicao === 1);
    for (let pos = 0; pos < qtd + (temTerceiro ? 1 : 0); pos++) {
      const p = partidas.find((x) => x.posicao === pos);
      if (pos === 1 && temTerceiro) {
        const t3 = document.createElement('small');
        t3.className = 'chave-terceiro';
        t3.textContent = '🥉 Disputa de 3º lugar';
        col.appendChild(t3);
      }
      const card = document.createElement('div');
      card.className = 'chave-jogo' + (p?.estado === 'jogando' ? ' ao-vivo' : '');
      if (!p) {
        card.textContent = 'aguardando...';
        card.classList.add('vazio');
      } else {
        for (const [id2, nome] of [[p.branco_id, p.branco_nome], [p.preto_id, p.preto_nome]]) {
          const linha = document.createElement('div');
          linha.className = 'chave-nome' + (p.vencedor_id && p.vencedor_id === id2 ? ' venceu' : '') + (p.vencedor_id && id2 && p.vencedor_id !== id2 ? ' perdeu' : '');
          linha.textContent = nome || '— folga —';
          card.appendChild(linha);
        }
        if (p.motivo) {
          const m = document.createElement('small');
          m.textContent = MOTIVOS[p.motivo] || p.motivo;
          card.appendChild(m);
        }
        if (p.estado === 'jogando' && p.sala) {
          const souJogador = t.euId && (p.branco_id === t.euId || p.preto_id === t.euId);
          card.appendChild(souJogador
            ? botaoAdmin('▶ Jogar minha partida', () => jogarPartidaTorneio(p.sala), 'destaque')
            : botaoAdmin('👁 Assistir', () => assistirPartida(p.sala)));
        }
      }
      col.appendChild(card);
    }
    chave.appendChild(col);
  }
  el.appendChild(chave);
}

// "sábado, 05/12 às 20:00"
function quandoTexto(iso) {
  const d = new Date(iso);
  return d.toLocaleString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' }) + ' às ' +
    d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

/* ---------- ⚡ Arena: classificação, relógio e partidas ---------- */
let relogioArena = null;
function mostrarArena(el, t) {
  clearInterval(relogioArena);
  const topo = document.createElement('div');
  topo.className = 'arena-topo';
  const rel = document.createElement('span');
  rel.className = 'arena-relogio';
  topo.appendChild(rel);
  // Relógio da arena (diferença entre o relógio do servidor e o deste aparelho é compensada)
  const desvio = new Date(t.agora).getTime() - Date.now();
  const fim = new Date(t.termina_em).getTime();
  const tic = () => {
    const resta = Math.max(0, fim - (Date.now() + desvio));
    if (t.estado === 'terminado') rel.textContent = '🏁 Arena encerrada';
    else if (resta <= 0) rel.textContent = '⏱ Tempo esgotado: terminando as últimas partidas...';
    else rel.textContent = `⏱ ${Math.floor(resta / 60000)}:${String(Math.floor(resta / 1000) % 60).padStart(2, '0')}`;
    if (resta <= 0) clearInterval(relogioArena);
  };
  tic();
  if (t.estado === 'andamento') relogioArena = setInterval(() => (document.body.contains(rel) ? tic() : clearInterval(relogioArena)), 1000);
  if (t.vencedor_nome) topo.appendChild(Object.assign(document.createElement('span'), { className: 'campeao', textContent: `🏆 ${t.vencedor_nome}` }));
  el.appendChild(topo);

  // Classificação
  const tab = document.createElement('table');
  tab.className = 'arena-tabela';
  tab.innerHTML = '<thead><tr><th>#</th><th>Jogador</th><th>Pontos</th><th>Partidas</th></tr></thead>';
  const corpo = document.createElement('tbody');
  t.jogadores.forEach((j, i) => {
    const tr = document.createElement('tr');
    if (j.usuario_id === t.euId) tr.className = 'eu';
    const nome = document.createElement('td');
    nome.append(linkPerfil(j.nome), j.fogo >= 2 ? ' 🔥' : '', j.pausado && t.estado === 'andamento' ? ' ⏸' : '');
    tr.append(
      Object.assign(document.createElement('td'), { textContent: ['🥇', '🥈', '🥉'][i] || i + 1 }),
      nome,
      Object.assign(document.createElement('td'), { className: 'pts', textContent: j.pontos }),
      Object.assign(document.createElement('td'), { textContent: `${j.jogos} (${j.vitorias}V)` })
    );
    corpo.appendChild(tr);
  });
  tab.appendChild(corpo);
  el.appendChild(tab);

  // Partidas (as que estão acontecendo primeiro)
  const jogos = document.createElement('div');
  jogos.className = 'arena-jogos';
  const lista = [...t.partidas].sort((a, b) => (a.estado === 'jogando' ? -1 : 0) - (b.estado === 'jogando' ? -1 : 0)).slice(0, 15);
  if (lista.length) jogos.appendChild(Object.assign(document.createElement('h3'), { textContent: '♟️ Partidas' }));
  for (const p of lista) {
    const d = document.createElement('div');
    d.className = 'arena-jogo';
    const res = p.estado === 'jogando' ? '🟡 jogando' : p.vencedor_nome ? `🏆 ${p.vencedor_nome}` : `🤝 ${MOTIVOS[p.motivo] || p.motivo || 'empate'}`;
    d.append(Object.assign(document.createElement('span'), { textContent: `${p.branco_nome} × ${p.preto_nome} · ${res}` }));
    if (p.estado === 'jogando' && p.sala) {
      const souJogador = t.euId && (p.branco_id === t.euId || p.preto_id === t.euId);
      d.appendChild(souJogador ? botaoAdmin('▶ Jogar', () => jogarPartidaTorneio(p.sala), 'destaque') : botaoAdmin('👁 Assistir', () => assistirPartida(p.sala)));
    }
    jogos.appendChild(d);
  }
  el.appendChild(jogos);
}

/* ---------- 🗓️ Torneio semanal automático (admin) ---------- */
async function carregarTorneioAuto() {
  if (!$('ta-hora').options.length) for (let h = 0; h < 24; h++) $('ta-hora').add(new Option(`${String(h).padStart(2, '0')}:00`, String(h)));
  try {
    const a = await api('/torneios/automatico');
    $('ta-ativo').checked = !!a.ativo;
    $('ta-dia').value = String(a.dia);
    $('ta-hora').value = String(a.hora);
    $('ta-tipo').value = a.tipo;
    const rel = `${a.minutos}+${a.incremento}`;
    if ([...$('ta-relogio').options].some((o) => o.value === rel)) $('ta-relogio').value = rel;
  } catch { /* sem permissão */ }
}
$('ta-salvar').onclick = async () => {
  const [minutos, incremento] = $('ta-relogio').value.split('+').map(Number);
  try {
    const r = await api('/torneios/automatico', {
      ativo: $('ta-ativo').checked, dia: Number($('ta-dia').value), hora: Number($('ta-hora').value),
      tipo: $('ta-tipo').value, minutos, incremento, duracao: 30, maximo: 32,
    });
    avisar(r.texto);
  } catch (err) { avisar(err.message); }
};

$('btn-torneios').onclick = () => {
  $('torneios').hidden = false;
  carregarTorneios(torneioAberto);
};
$('torneios-fechar').onclick = () => ($('torneios').hidden = true);
// O mesmo formulário serve para criar e para ✏️ editar
let torneioEditando = null;
const CAMPOS_TRAVADOS = ['tn-relogio', 'tn-maximo', 'tn-elo-min', 'tn-elo-max', 'tn-tipo', 'tn-duracao', 'tn-inicio'];
// Data para o campo datetime-local (no horário deste aparelho)
function paraDataLocal(iso) {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
$('tn-tipo').onchange = () => ($('tn-duracao').hidden = $('tn-tipo').value !== 'arena');
function limparFormTorneio() {
  torneioEditando = null;
  for (const id of ['tn-nome', 'tn-elo-min', 'tn-elo-max', 'tn-descricao', 'tn-inicio']) $(id).value = '';
  $('tn-relogio').value = '5+0';
  $('tn-maximo').value = '8';
  $('tn-tipo').value = 'mata';
  $('tn-duracao').value = '30';
  $('tn-duracao').hidden = true;
  for (const id of CAMPOS_TRAVADOS) $(id).disabled = false;
  $('tn-enviar').textContent = '➕ Criar torneio';
  $('tn-cancelar').hidden = true;
  $('torneio-criar').classList.remove('editando');
}
function editarTorneio(t) {
  torneioEditando = t.id;
  $('tn-nome').value = t.nome;
  $('tn-descricao').value = t.descricao || '';
  const relogio = `${t.minutos}+${t.incremento}`;
  if (![...$('tn-relogio').options].some((o) => o.value === relogio)) $('tn-relogio').add(new Option(`${t.minutos} min + ${t.incremento}s`, relogio));
  $('tn-relogio').value = relogio;
  $('tn-maximo').value = String(t.maximo);
  $('tn-elo-min').value = t.elo_min ?? '';
  $('tn-elo-max').value = t.elo_max ?? '';
  $('tn-tipo').value = t.tipo || 'mata';
  $('tn-duracao').value = String(t.duracao || 30);
  $('tn-duracao').hidden = $('tn-tipo').value !== 'arena';
  $('tn-inicio').value = t.comeca_em ? paraDataLocal(t.comeca_em) : '';
  // Depois que começa, só dá para mudar nome e descrição
  const travado = t.estado !== 'inscricoes';
  for (const id of CAMPOS_TRAVADOS) $(id).disabled = travado;
  $('tn-enviar').textContent = '💾 Salvar alterações';
  $('tn-cancelar').hidden = false;
  $('torneio-criar').classList.add('editando');
  $('torneio-criar').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  $('tn-nome').focus();
}
$('tn-cancelar').onclick = limparFormTorneio;
$('torneio-criar').onsubmit = async (e) => {
  e.preventDefault();
  const [minutos, incremento] = $('tn-relogio').value.split('+').map(Number);
  const dados = {
    nome: $('tn-nome').value.trim(), descricao: $('tn-descricao').value.trim(), minutos, incremento,
    maximo: Number($('tn-maximo').value), eloMin: $('tn-elo-min').value, eloMax: $('tn-elo-max').value,
    tipo: $('tn-tipo').value, duracao: Number($('tn-duracao').value),
    comecaEm: $('tn-inicio').value ? new Date($('tn-inicio').value).toISOString() : null,
  };
  try {
    const id = torneioEditando;
    const r = await api(id ? `/torneios/${id}/editar` : '/torneios', dados);
    limparFormTorneio();
    avisar(r.texto);
    carregarTorneios(id || r.id);
  } catch (err) {
    avisar(err.message);
  }
};

/* ============================================================
   🔔 NOTIFICAÇÕES NO CELULAR (Web Push)
============================================================ */
const pushSuportado = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
// A chave do servidor vem em base64url; o navegador quer os bytes
function chaveEmBytes(b64) {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}
async function inscricaoAtual() {
  if (!pushSuportado()) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  return reg ? reg.pushManager.getSubscription() : null;
}
async function atualizarBotaoNotificacoes() {
  const b = $('btn-notificacoes');
  if (!b) return;
  if (!pushSuportado()) {
    b.disabled = true;
    b.textContent = '🔕 Este navegador não tem notificações';
    if (/iPhone|iPad/.test(navigator.userAgent)) $('notif-info').textContent = 'No iPhone: primeiro instale o site (Compartilhar ⬆️ → Adicionar à Tela de Início) e abra pelo ícone. Aí este botão funciona.';
    return;
  }
  const ativa = !!(await inscricaoAtual());
  b.textContent = ativa ? '🔕 Desligar notificações neste aparelho' : '🔔 Ativar notificações neste aparelho';
  b.dataset.ativa = ativa ? '1' : '';
}
$('btn-notificacoes').onclick = async () => {
  try {
    const atual = await inscricaoAtual();
    if (atual) {
      await api('/push/cancelar', { endpoint: atual.endpoint }).catch(() => {});
      await atual.unsubscribe();
      avisar('🔕 Notificações desligadas neste aparelho.');
      return atualizarBotaoNotificacoes();
    }
    const permissao = await Notification.requestPermission();
    if (permissao !== 'granted') return avisar('Você não permitiu as notificações. Dá para mudar isso nas configurações do navegador.');
    const reg = await navigator.serviceWorker.ready;
    const { chave } = await api('/push/chave');
    const insc = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveEmBytes(chave) });
    avisar((await api('/push/inscrever', insc.toJSON())).texto);
  } catch (err) {
    avisar('Não consegui ligar as notificações: ' + err.message);
  }
  atualizarBotaoNotificacoes();
};

/* ============================================================
   🛡️ CLUBES
============================================================ */
let clubeAberto = null;
async function carregarClubes(abrirId) {
  let r;
  try { r = await (await fetch('/api/clubes', { credentials: 'same-origin' })).json(); } catch { $('clubes-lista').textContent = 'Não foi possível carregar.'; return; }
  if (r.erro) { $('clubes-lista').textContent = r.erro; return; }
  // Meu clube / criar clube
  const meu = $('clube-meu');
  meu.innerHTML = '';
  if (!conta) meu.innerHTML = '<p class="nota">Entre na sua conta para participar de um clube.</p>';
  else if (r.meu) meu.appendChild(Object.assign(document.createElement('p'), { textContent: `Seu clube: ${r.meu.icone} ${r.meu.nome} [${r.meu.tag}]` }));
  $('clube-criar').hidden = !conta || !!r.meu;
  if (!$('cl-icone').options.length) for (const i of r.icones) $('cl-icone').add(new Option(i, i));
  // Campeões das semanas passadas
  if (r.campeoes?.length) {
    meu.appendChild(Object.assign(document.createElement('small'), {
      className: 'nota',
      textContent: '🏆 Campeões: ' + r.campeoes.map((c) => `${c.icone} ${c.nome} (${new Date(c.semana + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}, ${c.pontos} pts)`).join(' · '),
    }));
  }
  const lista = $('clubes-lista');
  lista.innerHTML = '';
  if (!r.clubes.length) lista.innerHTML = '<p class="nota">Nenhum clube ainda. Crie o primeiro!</p>';
  r.clubes.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'torneio-item' + (c.id === abrirId ? ' ativo' : '');
    b.append(
      Object.assign(document.createElement('b'), { textContent: `${['🥇', '🥈', '🥉'][i] || ''} ${c.icone} ${c.nome}`.trim() }),
      Object.assign(document.createElement('small'), { textContent: `[${c.tag}] · ${c.membros} membros · força ${c.forca} · ⚔️ ${c.pontos_semana} pts na semana` })
    );
    b.onclick = () => carregarClubes(c.id);
    lista.appendChild(b);
  });
  const id = abrirId || r.meu?.id || r.clubes[0]?.id;
  if (id) mostrarClube(id);
  else $('clube-detalhe').innerHTML = '';
}

async function mostrarClube(id) {
  clubeAberto = id;
  const el = $('clube-detalhe');
  let c;
  try { c = await api('/clubes/' + id); } catch (err) { el.textContent = err.message; return; }
  el.innerHTML = '';
  el.append(
    Object.assign(document.createElement('h3'), { textContent: `${c.icone} ${c.nome} [${c.tag}]` }),
    Object.assign(document.createElement('p'), { className: 'nota', textContent: c.descricao || 'Sem descrição.' })
  );
  const acoes = document.createElement('div');
  acoes.className = 'linha';
  const acao = (caminho, corpo = {}, confirmar) => async () => {
    if (confirmar) {
      $('clubes').hidden = true;
      const ok = await perguntar(confirmar, 'Sim', 'Não');
      $('clubes').hidden = false;
      if (!ok) return;
    }
    try { avisar((await api(`/clubes/${id}/${caminho}`, corpo)).texto); } catch (err) { avisar(err.message); }
    carregarClubes(caminho === 'sair' ? null : id);
  };
  if (conta && !c.tenhoClube) acoes.appendChild(botaoAdmin('➕ Entrar no clube', acao('entrar'), 'destaque'));
  if (c.souMembro) acoes.appendChild(botaoAdmin('Sair do clube', acao('sair', {}, `Sair do clube ${c.nome}?`), 'perigo'));
  el.appendChild(acoes);
  const h = Object.assign(document.createElement('h3'), { textContent: `👥 Membros (${c.membros.length})` });
  const tab = document.createElement('table');
  tab.className = 'arena-tabela';
  const corpo = document.createElement('tbody');
  for (const m of c.membros) {
    const tr = document.createElement('tr');
    const nome = document.createElement('td');
    nome.append(m.avatar ? m.avatar + ' ' : '', linkPerfil(m.nome), m.id === c.dono ? ' 👑' : '');
    const fim = document.createElement('td');
    if (c.souDono && m.id !== c.euId) fim.appendChild(botaoAdmin('Remover', acao('remover', { usuario: m.id }, `Tirar ${m.nome} do clube?`)));
    tr.append(nome, Object.assign(document.createElement('td'), { textContent: eloTexto(m.elo) }), fim);
    corpo.appendChild(tr);
  }
  tab.appendChild(corpo);
  el.append(h, tab);
}

$('btn-clubes').onclick = () => {
  $('clubes').hidden = false;
  carregarClubes(clubeAberto);
};
$('clubes-fechar').onclick = () => ($('clubes').hidden = true);
$('clube-criar').onsubmit = async (e) => {
  e.preventDefault();
  try {
    const r = await api('/clubes', { nome: $('cl-nome').value, tag: $('cl-tag').value, icone: $('cl-icone').value, descricao: $('cl-desc').value });
    avisar(r.texto);
    for (const id of ['cl-nome', 'cl-tag', 'cl-desc']) $(id).value = '';
    carregarClubes(r.id);
  } catch (err) { avisar(err.message); }
};

/* ============================================================
   ⭐ PARTIDAS DA SEMANA
============================================================ */
$('btn-semana').onclick = async () => {
  $('semana').hidden = false;
  const el = $('semana-lista');
  el.textContent = 'Carregando...';
  try {
    const lista = await (await fetch('/api/semana')).json();
    el.innerHTML = '';
    if (!lista.length) el.innerHTML = '<p class="nota">Nenhuma partida forte nesta semana ainda. Jogue online!</p>';
    for (const p of lista) {
      const d = document.createElement('div');
      d.className = 'partida';
      const res = p.vencedor === 'w' ? '1-0' : p.vencedor === 'b' ? '0-1' : '½-½';
      d.append(Object.assign(document.createElement('span'), {
        textContent: `${p.destaque ? '⭐ ' : ''}${p.branco_nome} × ${p.preto_nome} · ${res} · ${p.abertura || ''} · ${Math.ceil(p.lances / 2)} lances · ${new Date(p.criado_em).toLocaleDateString('pt-BR')}`,
      }), botaoReplay(p.id, 'w'));
      el.appendChild(d);
    }
  } catch {
    el.textContent = 'Não foi possível carregar.';
  }
};
$('semana-fechar').onclick = () => ($('semana').hidden = true);

/* ============================================================
   🕵️ DETECTOR DE TRAPAÇA (painel do admin)
============================================================ */
// Precisão de UM jogador numa partida, com o Stockfish (no navegador do admin).
// Devolve { precisao, iguais } — iguais = % de lances iguais ao melhor lance do computador.
async function precisaoDoJogador(historico, cor, progresso) {
  const g = new Chess();
  const posicoes = [g.fen()];
  const lances = [];
  for (const san of historico) {
    const m = g.move(san);
    lances.push(m);
    posicoes.push(g.fen());
  }
  const aval = [];
  const melhores = [];
  const avaliar = async (i) => {
    if (aval[i] !== undefined) return;
    const p = new Chess(posicoes[i]);
    if (p.isCheckmate()) { aval[i] = p.turn() === 'w' ? -10000 : 10000; return; }
    if (p.isDraw() || p.isStalemate()) { aval[i] = 0; return; }
    const r = await perguntarStockfish(posicoes[i], { skill: 20, depth: 10, tempo: 450 });
    if (!r) throw new Error('Não consegui carregar o Stockfish.');
    let v = 0;
    if (r.aval) v = r.aval.tipo === 'mate' ? (r.aval.valor > 0 ? 10000 - r.aval.valor : -10000 - r.aval.valor) : r.aval.valor;
    aval[i] = p.turn() === 'w' ? v : -v;
    melhores[i] = r.lance;
  };
  const limitar = (x) => Math.max(-1500, Math.min(1500, x));
  let perda = 0;
  let n = 0;
  let iguais = 0;
  // Pula a abertura (6 primeiros lances de cada um): todo mundo joga parecido nela
  const meus = lances.map((m, i) => [m, i]).filter(([m, i]) => m.color === cor && i >= 12);
  for (const [k, [m, i]] of meus.entries()) {
    progresso?.(k + 1, meus.length);
    await avaliar(i);
    await avaliar(i + 1);
    const sinal = cor === 'w' ? 1 : -1;
    perda += Math.min(1000, Math.max(0, (limitar(aval[i]) - limitar(aval[i + 1])) * sinal));
    n++;
    if (melhores[i] && melhores[i].from === m.from && melhores[i].to === m.to) iguais++;
  }
  return { precisao: n ? Math.max(0, Math.round(100 * Math.exp(-perda / n / 120))) : null, iguais: n ? Math.round((100 * iguais) / n) : null, lances: n };
}

async function mostrarSuspeitos(el) {
  const lista = await api('/admin/suspeitos');
  el.innerHTML = '';
  el.appendChild(Object.assign(document.createElement('p'), {
    className: 'nota',
    textContent: '🕵️ Jogadores com sinais de alerta (muitas vitórias, subida de ELO muito rápida ou denúncias de trapaça). ' +
      'Clique em 🔬 Analisar: o Stockfish confere as últimas partidas. Precisão acima de 90% com mais de 60% de lances iguais ao do computador, em várias partidas, é muito suspeito. ' +
      'Não bloqueie só pelos números: jogadores fortes também jogam bem!',
  }));
  if (!lista.length) {
    el.appendChild(Object.assign(document.createElement('p'), { textContent: '✅ Nenhum jogador suspeito no momento.' }));
    return;
  }
  for (const s of lista) {
    const card = document.createElement('div');
    card.className = 'suspeito';
    const res = Object.assign(document.createElement('div'), { className: 'nota' });
    const analisar = botaoAdmin('🔬 Analisar', async () => {
      analisar.disabled = true;
      const resultados = [];
      try {
        for (const [k, p] of s.partidas.entries()) {
          const partida = await api('/partida/' + p.id);
          const hist = partida.historico || partida.lances || [];
          const r = await precisaoDoJogador(Array.isArray(hist) ? hist : String(hist).split(' '), p.de_brancas ? 'w' : 'b',
            (i, n) => { res.textContent = `Analisando partida ${k + 1} de ${s.partidas.length}: lance ${i} de ${n}... ⏳`; });
          if (r.precisao != null) resultados.push(r);
        }
      } catch (err) {
        res.textContent = err.message;
        analisar.disabled = false;
        return;
      }
      if (!resultados.length) { res.textContent = 'Sem partidas longas para analisar.'; return; }
      const media = (k) => Math.round(resultados.reduce((s2, r) => s2 + r[k], 0) / resultados.length);
      const alerta = media('precisao') >= 90 && media('iguais') >= 60;
      res.textContent = `${alerta ? '🚨 MUITO SUSPEITO' : '🙂 Parece normal'} · precisão média ${media('precisao')}% · lances iguais ao computador ${media('iguais')}% ` +
        `(${resultados.map((r) => `${r.precisao}%/${r.iguais}%`).join(', ')})`;
      res.className = alerta ? 'erro' : 'nota';
    }, 'destaque');
    card.append(
      Object.assign(document.createElement('b'), { textContent: `${s.nome} · ${eloTexto(s.elo)} ELO` }),
      Object.assign(document.createElement('small'), { textContent: ' — ' + s.razoes.join(' · ') }),
      res
    );
    const botoes = document.createElement('div');
    botoes.className = 'linha';
    if (s.partidas.length) botoes.appendChild(analisar);
    else botoes.appendChild(Object.assign(document.createElement('small'), { className: 'nota', textContent: 'Sem partidas salvas para analisar.' }));
    botoes.append(
      botaoAdmin('⛔ Bloquear conta', () => acaoAdmin('/admin/bloquear', { id: s.id, bloquear: true }, `Bloquear a conta de ${s.nome}?`), 'perigo'),
      botaoAdmin('✅ Conferido, está ok', () => acaoAdmin('/admin/suspeitos/ok', { id: s.id }))
    );
    card.appendChild(botoes);
    el.appendChild(card);
  }
}

/* ============================================================
   📨 PARTIDAS POR CORRESPONDÊNCIA (1 dia por lance)
============================================================ */
let corresp = null; // partida aberta agora (resumo vindo do servidor)

const prazoTexto = (iso) => {
  const h = Math.max(0, (new Date(iso) - Date.now()) / 3600_000);
  return h >= 1 ? `${Math.floor(h)}h` : `${Math.max(1, Math.round(h * 60))} min`;
};

async function carregarCorresp() {
  const el = $('corresp-lista');
  if (!el || !conta) return;
  let lista;
  try { lista = await api('/corresp'); } catch (err) { el.textContent = err.message; return; }
  el.innerHTML = '';
  if (!lista.length) el.innerHTML = '<p class="nota">Nenhuma partida por correspondência ainda.</p>';
  let minhaVez = 0;
  for (const p of lista) {
    const d = document.createElement('div');
    d.className = 'partida';
    let texto;
    const botoes = [];
    if (p.estado === 'convite') {
      if (p.convidadoSouEu) {
        texto = `📩 ${p.oponente} te desafiou (você joga de ${p.minhaCor === 'w' ? 'brancas' : 'pretas'})`;
        botoes.push(botaoAdmin('Aceitar', async () => { try { avisar((await api(`/corresp/${p.id}/aceitar`, {})).texto); } catch (err) { avisar(err.message); } carregarCorresp(); }, 'destaque'));
        botoes.push(botaoAdmin('Recusar', async () => { try { avisar((await api(`/corresp/${p.id}/recusar`, {})).texto); } catch (err) { avisar(err.message); } carregarCorresp(); }));
      } else {
        texto = `⏳ Esperando ${p.oponente} aceitar`;
        botoes.push(botaoAdmin('Cancelar', async () => { try { avisar((await api(`/corresp/${p.id}/desistir`, {})).texto); } catch (err) { avisar(err.message); } carregarCorresp(); }));
      }
    } else if (p.estado === 'andamento') {
      if (p.minhaVez) minhaVez++;
      texto = `${p.minhaVez ? '🟢 Sua vez' : '⏳ Vez dele(a)'} contra ${p.oponente} · lance ${Math.floor(p.historico.length / 2) + 1} · prazo ${prazoTexto(p.prazo)}`;
      botoes.push(botaoAdmin(p.minhaVez ? '▶ Jogar' : '👁 Ver', () => abrirCorresp(p.id), p.minhaVez ? 'destaque' : ''));
    } else {
      const res = p.vencedor == null ? '🤝 Empate' : p.vencedor === p.minhaCor ? '🏆 Vitória' : '❌ Derrota';
      texto = `${res} contra ${p.oponente} · ${MOTIVOS[p.motivo] || p.motivo}`;
      botoes.push(botaoAdmin('👁 Ver', () => abrirCorresp(p.id)));
    }
    d.append(Object.assign(document.createElement('span'), { textContent: texto }), ...botoes);
    el.appendChild(d);
  }
}

async function abrirCorresp(id) {
  let p;
  try { p = await api('/corresp/' + id); } catch (err) { return avisar(err.message); }
  document.querySelectorAll('.overlay').forEach((o) => (o.hidden = true));
  const mesma = modo === 'corresp' && corresp?.id === p.id && !$('jogo').hidden;
  corresp = p;
  modo = 'corresp';
  variante = 'normal';
  fenInicial = null;
  minhaCor = p.minhaCor;
  jogo = new Chess();
  for (const san of p.historico) jogo.move(san);
  ativo = p.minhaVez;
  if (!mesma) {
    orientacao = p.minhaCor;
    prepararTelaDeJogo();
  }
  relogio = { ligado: false, rodando: false };
  fimExtra = null;
  if (p.estado === 'terminada') {
    const porque = MOTIVOS[p.motivo] || p.motivo;
    fimExtra = p.vencedor == null ? `Empate (${porque}). 🤝` : p.vencedor === p.minhaCor ? `Você venceu (${porque})! 🏆` : `Você perdeu (${porque}).`;
  }
  $('info').textContent = `📨 Correspondência · ${p.branco_nome} (brancas) × ${p.preto_nome} (pretas) · 1 dia por lance`;
  const u = jogo.history({ verbose: true }).at(-1);
  ultima = u ? { from: u.from, to: u.to } : null;
  renderizar();
  atualizarStatus();
}

async function enviarLanceCorresp(r) {
  ativo = false;
  atualizarStatus();
  try {
    corresp = await api(`/corresp/${corresp.id}/lance`, { from: r.from, to: r.to, promotion: r.promotion });
    avisar('📨 Lance enviado! Agora é a vez do seu oponente.');
    if (corresp.estado === 'terminada') abrirCorresp(corresp.id);
    else atualizarStatus();
  } catch (err) {
    avisar(err.message);
    abrirCorresp(corresp.id); // volta para o que está no servidor
  }
}

/* ============================================================
   🎯 MISSÕES DIÁRIAS E 🛍️ LOJA
============================================================ */
function mostrarMoedas(n) {
  if (conta && n != null) conta.moedas = n;
  $('moedas').textContent = `🪙 ${conta?.moedas ?? 0}`;
}

async function carregarMissoes() {
  const lista = $('missoes-lista');
  lista.textContent = 'Carregando...';
  let m;
  let loja;
  try {
    [m, loja] = await Promise.all([api('/missoes'), api('/loja')]);
  } catch (err) {
    lista.textContent = err.message;
    return;
  }
  mostrarMoedas(m.moedas);
  lista.innerHTML = '';
  for (const x of m.missoes) {
    const d = document.createElement('div');
    d.className = 'missao' + (x.resgatada ? ' feita' : '');
    const meio = document.createElement('div');
    meio.className = 'meio';
    const barra = document.createElement('div');
    barra.className = 'barra';
    barra.appendChild(Object.assign(document.createElement('span'), { style: `width:${(100 * x.progresso) / x.meta}%` }));
    meio.append(
      Object.assign(document.createElement('b'), { textContent: x.nome }),
      barra,
      Object.assign(document.createElement('small'), { className: 'nota', textContent: `${x.progresso}/${x.meta} · prêmio: ${x.moedas} 🪙` })
    );
    d.append(Object.assign(document.createElement('span'), { className: 'ic', textContent: x.icone }), meio);
    if (x.resgatada) d.appendChild(Object.assign(document.createElement('span'), { textContent: '✅' }));
    else if (x.progresso >= x.meta) {
      d.appendChild(botaoAdmin(`Resgatar ${x.moedas} 🪙`, async () => {
        try {
          const r = await api('/missoes/resgatar', { codigo: x.codigo });
          SONS.vitoria();
          confete();
          avisar(r.texto);
          mostrarMoedas(r.moedas);
        } catch (err) { avisar(err.message); }
        carregarMissoes();
      }, 'destaque'));
    }
    lista.appendChild(d);
  }

  const el = $('loja-lista');
  el.innerHTML = '';
  for (const it of loja.itens) {
    const d = document.createElement('div');
    d.className = 'loja-item';
    d.append(
      Object.assign(document.createElement('span'), { className: 'ic', textContent: it.icone }),
      Object.assign(document.createElement('b'), { textContent: it.nome }),
      Object.assign(document.createElement('small'), { textContent: it.tenho ? '✅ Você tem' : `${it.preco} 🪙` })
    );
    const usar = () => {
      if (it.tipo === 'tema') { aplicarTema(it.valor); api('/preferencias', { tema: it.valor }).catch(() => {}); }
      else if (it.tipo === 'pecas') aplicarEstiloPecas(it.valor);
      else { $('missoes').hidden = true; abrirPerfil(); avisar('Escolha o avatar novo na lista do seu perfil. 🙂'); return; }
      avisar(`${it.icone} ${it.nome} aplicado!`);
    };
    if (it.tenho) d.appendChild(botaoAdmin(it.tipo === 'avatar' ? 'Escolher no perfil' : 'Usar', usar));
    else {
      const b = botaoAdmin('Comprar', async () => {
        try {
          const r = await api('/loja/comprar', { item: it.id });
          SONS.vitoria();
          avisar(r.texto);
          mostrarMoedas(r.moedas);
          conta.compras = [...(conta.compras || []), it.id];
          atualizarTravasLoja();
          if (it.tipo !== 'avatar') usar();
        } catch (err) { avisar(err.message); }
        carregarMissoes();
      }, 'destaque');
      b.disabled = (conta?.moedas ?? 0) < it.preco;
      d.appendChild(b);
    }
    el.appendChild(d);
  }
}
$('btn-missoes').onclick = () => {
  $('missoes').hidden = false;
  carregarMissoes();
};
$('missoes-fechar').onclick = () => ($('missoes').hidden = true);

function mostrarToastMissao(texto) {
  const d = Object.assign(document.createElement('div'), { className: 'toast-missao', textContent: texto });
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 4500);
}

/* ============================================================
   ⚡ PUZZLE RUSH (máximo de problemas em 3 minutos, 3 vidas)
============================================================ */
const RUSH_MS = 3 * 60_000;
let rush = null; // { pontos, vidas, fim, ordem, i, timer }

function iniciarRush() {
  pararRush();
  // Primeiro os mates em 1 (mais rápidos), depois os mais difíceis
  const idx = (f) => PROBLEMAS.map((p, i) => [p, i]).filter(([p]) => f(p.n)).map(([, i]) => i);
  const ordem = [...embaralhar(idx((n) => n === 1)), ...embaralhar(idx((n) => n > 1))];
  rush = { pontos: 0, vidas: 3, fim: Date.now() + RUSH_MS, ordem, i: 0, timer: null };
  rush.timer = setInterval(placarRush, 250);
  SONS.inicio();
  proximoRush();
}

function pararRush() {
  if (rush) clearInterval(rush.timer);
  rush = null;
}

function placarRush() {
  if (!rush) return;
  const resta = Math.max(0, rush.fim - Date.now());
  if (resta <= 0 && ativo) return fimRush('⏱ Acabou o tempo!');
  const s = Math.ceil(resta / 1000);
  $('info').innerHTML = '';
  $('info').appendChild(Object.assign(document.createElement('span'), {
    className: 'rush-placar' + (s <= 20 ? ' acabando' : ''),
    textContent: `⚡ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} · ✅ ${rush.pontos} · ${'❤️'.repeat(rush.vidas)}${'🖤'.repeat(3 - rush.vidas)}`,
  }));
}

function proximoRush() {
  if (!rush) return;
  if (rush.i >= rush.ordem.length) return fimRush('🏁 Você resolveu todos os problemas!');
  iniciarProblema(rush.ordem[rush.i++], true);
  placarRush();
}

// Chamado pelo conferirProblema: acertou (true) ou errou (false)
function respostaRush(acertou) {
  const id = partidaId;
  pensando = true;
  if (acertou) {
    rush.pontos++;
    SONS.captura();
    vibrar(30);
  } else {
    rush.vidas--;
    SONS.erro();
    vibrar(200);
    $('status').textContent = 'Errou! ❌';
  }
  placarRush();
  setTimeout(() => {
    if (id !== partidaId || !rush) return;
    pensando = false;
    if (rush.vidas <= 0) fimRush('💔 Acabaram as vidas!');
    else proximoRush();
  }, acertou ? 350 : 700);
}

async function fimRush(motivo) {
  if (!rush) return;
  const pontos = rush.pontos;
  pararRush();
  ativo = false;
  pensando = false;
  partidaId++;
  $('status').textContent = `${motivo} Você fez ${pontos} ponto${pontos === 1 ? '' : 's'}.`;
  $('status').className = 'fim';
  atualizarBotoes();
  let extra = '';
  if (conta) {
    try {
      const r = await api('/rush', { pontos });
      extra = r.novoRecorde && pontos > 0 ? ' 🎉 Novo recorde!' : ` Seu recorde: ${r.recorde}.`;
      if (r.novoRecorde && pontos > 0) confete();
    } catch { /* sem conta/servidor */ }
  } else {
    const melhor = Math.max(pontos, guardar.ler('xadrez-rush', 0));
    guardar.salvar('xadrez-rush', melhor);
    extra = ` Seu recorde neste aparelho: ${melhor}. (Entre na conta para aparecer no ranking.)`;
  }
  pontos > 0 ? SONS.vitoria() : SONS.derrota();
  const deNovo = await perguntar(`⚡ Puzzle Rush: ${pontos} ponto${pontos === 1 ? '' : 's'}!${extra}`, 'Jogar de novo', 'Voltar');
  if (deNovo) iniciarRush();
  else voltarAoMenu();
}

async function carregarRecordeRush() {
  try {
    const r = await (await fetch('/api/rush/ranking', { credentials: 'same-origin' })).json();
    const meu = conta ? r.meu : guardar.ler('xadrez-rush', 0);
    $('rush-recorde').textContent = meu ? `Seu recorde: ${meu} pontos` : '';
    return r;
  } catch { return null; }
}
$('btn-rush').onclick = iniciarRush;
$('btn-rush-ranking').onclick = async () => {
  const r = await carregarRecordeRush();
  const tb = $('rush-lista');
  tb.innerHTML = '';
  (r?.top || []).forEach((x, i) => {
    const tr = document.createElement('tr');
    const nomeTd = document.createElement('td');
    nomeTd.append(x.avatar ? x.avatar + ' ' : '', linkPerfil(x.nome));
    tr.append(Object.assign(document.createElement('td'), { textContent: ['🥇', '🥈', '🥉'][i] || i + 1 }), nomeTd,
      Object.assign(document.createElement('td'), { textContent: x.pontos }));
    tb.appendChild(tr);
  });
  if (!r?.top?.length) tb.innerHTML = '<tr><td colspan="3">Ninguém jogou ainda. Seja o primeiro! ⚡</td></tr>';
  $('rush-meu').textContent = conta ? (r?.meu != null ? `Seu recorde: ${r.meu}` : 'Você ainda não jogou.') : 'Entre na sua conta para aparecer no ranking.';
  $('rush-ranking').hidden = false;
};
$('rush-ranking-fechar').onclick = () => ($('rush-ranking').hidden = true);

/* ============================================================
   📖 TREINO DE ABERTURAS
============================================================ */
const LINHAS_TREINO = ABERTURAS.filter((a) => a.treino);
let treino = null; // { nome, lista, idx, erros, cor, chave }
const feitas = new Set(guardar.ler('xadrez-aberturas-feitas', []));

function prepararMenuAberturas() {
  const sel = $('abertura-linha');
  if (!sel.options.length) {
    LINHAS_TREINO.forEach((a, i) => sel.add(new Option(a.nome, String(i))));
    sel.onchange = prepararMenuAberturas;
    $('abertura-cor').onchange = prepararMenuAberturas;
  }
  const a = LINHAS_TREINO[Number(sel.value) || 0];
  $('abertura-desc').textContent = `${a.desc || ''} (${Math.ceil(a.lances.split(' ').length / 2)} lances)`;
  for (const op of sel.options) {
    const x = LINHAS_TREINO[Number(op.value)];
    const n = ['w', 'b'].filter((c) => feitas.has(`${x.nome}|${c}`)).length;
    op.textContent = x.nome + (n === 2 ? ' ✅✅' : n === 1 ? ' ✅' : '');
  }
  $('abertura-progresso').textContent = `Você já completou ${feitas.size} de ${LINHAS_TREINO.length * 2} treinos (cada abertura de brancas e de pretas).`;
}

function iniciarAbertura() {
  pararRush();
  const a = LINHAS_TREINO[Number($('abertura-linha').value) || 0];
  const cor = $('abertura-cor').value;
  treino = { nome: a.nome, lista: a.lances.split(' '), idx: 0, erros: 0, cor };
  modo = 'abertura';
  variante = 'normal';
  fenInicial = null;
  jogo = new Chess();
  minhaCor = cor;
  orientacao = cor;
  ativo = true;
  prepararTelaDeJogo();
  relogio = { ligado: false, rodando: false };
  $('info').textContent = `📖 ${a.nome} · você joga de ${cor === 'w' ? 'brancas' : 'pretas'}`;
  SONS.inicio();
  renderizar();
  atualizarStatus();
  if (cor === 'b') livroJoga();
}

function lanceEsperado() {
  return treino && treino.idx < treino.lista.length ? treino.lista[treino.idx] : null;
}

// O "livro" (o site) joga o próximo lance do outro lado
function livroJoga() {
  const id = partidaId;
  pensando = true;
  atualizarStatus();
  setTimeout(() => {
    if (id !== partidaId || modo !== 'abertura') return;
    const r = jogo.move(lanceEsperado());
    treino.idx++;
    ultima = { from: r.from, to: r.to };
    pensando = false;
    renderizar(animacoesDoLance(r.from, r.to));
    somDoUltimoLance();
    if (treino.idx >= treino.lista.length) concluirAbertura();
    else atualizarStatus();
  }, 550);
}

function conferirAbertura() {
  const id = partidaId;
  const feito = jogo.history().at(-1);
  if (feito === lanceEsperado()) {
    treino.idx++;
    treino.erros = 0;
    if (treino.idx >= treino.lista.length) return concluirAbertura();
    return livroJoga();
  }
  // Lance errado: volta e deixa tentar de novo
  pensando = true;
  treino.erros++;
  SONS.erro();
  $('status').textContent = `Não é esse! Na ${treino.nome} o lance aqui é outro. ❌`;
  $('status').className = '';
  setTimeout(() => {
    if (id !== partidaId) return;
    jogo.undo();
    ultima = null;
    pensando = false;
    if (treino.erros >= 2) {
      const g = new Chess(jogo.fen());
      const m = g.move(lanceEsperado());
      dica = { from: m.from, to: m.to };
      avisar(`💡 Dica: o lance certo é ${m.san}`);
    }
    renderizar();
    atualizarStatus();
  }, 800);
}

function concluirAbertura() {
  ativo = false;
  pensando = false;
  const chave = `${treino.nome}|${treino.cor}`;
  const primeira = !feitas.has(chave);
  feitas.add(chave);
  guardar.salvar('xadrez-aberturas-feitas', [...feitas]);
  $('status').textContent = `✅ Você completou a ${treino.nome}!`;
  $('status').className = 'fim';
  SONS.vitoria();
  confete();
  if (conta) api('/missoes/abertura', {}).catch(() => {});
  if (primeira) avisar('📖 Treino novo completado! Tente agora com a outra cor.');
  atualizarBotoes();
  atualizarHistorico();
}

$('btn-abertura').onclick = iniciarAbertura;

/* ============================================================
   ✏️ EDITOR DE POSIÇÃO
============================================================ */
const FEN_PADRAO = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const ed = { casas: {}, peca: 'wq', virado: false }; // casas: { e1: 'wk', ... }

function edCarregarFen(fen) {
  const [posicao, vez] = String(fen || '').trim().split(/\s+/);
  const linhas = (posicao || '').split('/');
  if (linhas.length !== 8) return false;
  const casas = {};
  for (let i = 0; i < 8; i++) {
    let col = 0;
    for (const ch of linhas[i]) {
      if (/[1-8]/.test(ch)) col += Number(ch);
      else if (/[prnbqkPRNBQK]/.test(ch) && col < 8) {
        casas[COLUNAS[col] + (8 - i)] = (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toLowerCase();
        col++;
      } else return false;
    }
    if (col !== 8) return false;
  }
  ed.casas = casas;
  $('ed-vez').value = vez === 'b' ? 'b' : 'w';
  return true;
}

function edFen() {
  const linhas = [];
  for (let r = 8; r >= 1; r--) {
    let s = '';
    let vazias = 0;
    for (let c = 0; c < 8; c++) {
      const p = ed.casas[COLUNAS[c] + r];
      if (!p) { vazias++; continue; }
      if (vazias) { s += vazias; vazias = 0; }
      s += p[0] === 'w' ? p[1].toUpperCase() : p[1];
    }
    linhas.push(s + (vazias || ''));
  }
  // Roque: vale se o rei e a torre ainda estão nas casas de origem
  const em = (casa, p) => ed.casas[casa] === p;
  let roque = '';
  if (em('e1', 'wk') && em('h1', 'wr')) roque += 'K';
  if (em('e1', 'wk') && em('a1', 'wr')) roque += 'Q';
  if (em('e8', 'bk') && em('h8', 'br')) roque += 'k';
  if (em('e8', 'bk') && em('a8', 'br')) roque += 'q';
  return `${linhas.join('/')} ${$('ed-vez').value} ${roque || '-'} - 0 1`;
}

// Confere se dá para jogar a partir desta posição. Devolve uma mensagem de erro (ou null)
function edProblema(fen) {
  const pecas = Object.entries(ed.casas);
  const reis = (cor) => pecas.filter(([, p]) => p === cor + 'k').length;
  if (reis('w') !== 1 || reis('b') !== 1) return 'Cada lado precisa ter exatamente 1 rei.';
  if (pecas.some(([casa, p]) => p[1] === 'p' && (casa[1] === '1' || casa[1] === '8'))) return 'Peão não pode ficar na primeira nem na última fileira.';
  let g;
  try { g = new Chess(fen); } catch { return 'Essa posição não é válida.'; }
  // O rei de quem NÃO vai jogar não pode estar em xeque (seria capturado)
  const outra = fen.replace(/ [wb] /, ($0) => ($0 === ' w ' ? ' b ' : ' w '));
  try { if (new Chess(outra).inCheck()) return `O rei das ${$('ed-vez').value === 'w' ? 'pretas' : 'brancas'} está em xeque, mas é a vez das ${$('ed-vez').value === 'w' ? 'brancas' : 'pretas'}. Troque "Quem joga".`; } catch { /* ok */ }
  if (g.isCheckmate()) return 'Essa posição já é xeque-mate. 😄';
  if (g.isStalemate()) return 'Essa posição já é afogamento (empate).';
  return null;
}

function edDesenhar() {
  const el = $('ed-tabuleiro');
  el.innerHTML = '';
  const linhas = ed.virado ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
  const colunas = ed.virado ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  for (const r of linhas) {
    for (const c of colunas) {
      const casa = COLUNAS[c] + r;
      const div = document.createElement('div');
      div.className = 'casa ' + ((c + r) % 2 === 1 ? 'escura' : 'clara');
      const p = ed.casas[casa];
      if (p) {
        const span = document.createElement('span');
        span.className = 'peca ' + (p[0] === 'w' ? 'branca' : 'preta');
        span.innerHTML = svgPeca(p[1]);
        div.appendChild(span);
      }
      if (c === colunas[0]) div.appendChild(coordenada(String(r), 'rank'));
      if (r === linhas[7]) div.appendChild(coordenada(COLUNAS[c], 'file'));
      div.onclick = () => {
        if (ed.peca === 'apagar' || ed.casas[casa] === ed.peca) delete ed.casas[casa];
        else {
          // Só um rei de cada cor: colocar outro tira o antigo do lugar
          if (ed.peca[1] === 'k') for (const [k, v] of Object.entries(ed.casas)) if (v === ed.peca) delete ed.casas[k];
          ed.casas[casa] = ed.peca;
        }
        edAtualizar();
      };
      el.appendChild(div);
    }
  }
}

function edAtualizar() {
  edDesenhar();
  const fen = edFen();
  $('ed-fen').value = fen;
  const problema = edProblema(fen);
  $('ed-erro').hidden = !problema;
  $('ed-erro').textContent = problema || '';
  for (const id of ['ed-bot', 'ed-local', 'ed-analisar']) $(id).disabled = !!problema;
  $('ed-melhor').hidden = true;
  guardar.salvar('xadrez-editor', fen);
}

function edPaletas() {
  for (const cor of ['b', 'w']) {
    const el = $(cor === 'w' ? 'ed-paleta-brancas' : 'ed-paleta-pretas');
    el.innerHTML = '';
    for (const t of ['k', 'q', 'r', 'b', 'n', 'p']) {
      const b = document.createElement('button');
      b.type = 'button';
      b.title = { k: 'Rei', q: 'Dama', r: 'Torre', b: 'Bispo', n: 'Cavalo', p: 'Peão' }[t];
      b.dataset.peca = cor + t;
      const span = document.createElement('span');
      span.className = 'peca ' + (cor === 'w' ? 'branca' : 'preta');
      span.innerHTML = svgPeca(t);
      b.appendChild(span);
      el.appendChild(b);
    }
    if (cor === 'w') {
      const b = document.createElement('button');
      b.type = 'button';
      b.title = 'Apagar casas';
      b.dataset.peca = 'apagar';
      b.textContent = '🧽';
      el.appendChild(b);
    }
  }
  document.querySelectorAll('.ed-paleta button').forEach((b) => {
    b.classList.toggle('ativa', b.dataset.peca === ed.peca);
    b.onclick = () => {
      ed.peca = b.dataset.peca;
      document.querySelectorAll('.ed-paleta button').forEach((x) => x.classList.toggle('ativa', x === b));
    };
  });
}

$('btn-editor').onclick = () => {
  if (!edCarregarFen(guardar.ler('xadrez-editor', FEN_PADRAO))) edCarregarFen(FEN_PADRAO);
  edPaletas();
  edAtualizar();
  $('editor').hidden = false;
};
$('ed-fechar').onclick = () => ($('editor').hidden = true);
$('ed-vez').onchange = edAtualizar;
$('ed-inicial').onclick = () => { edCarregarFen(FEN_PADRAO); edAtualizar(); };
$('ed-limpar').onclick = () => { ed.casas = {}; edAtualizar(); };
$('ed-virar').onclick = () => { ed.virado = !ed.virado; edDesenhar(); };
$('ed-fen').onchange = () => {
  if (edCarregarFen($('ed-fen').value)) edAtualizar();
  else avisar('FEN inválido. Confira o texto colado.');
};
$('ed-copiar').onclick = async () => {
  try { await navigator.clipboard.writeText($('ed-fen').value); avisar('FEN copiado! 📋'); } catch { $('ed-fen').select(); }
};
$('ed-bot').onclick = () => {
  const fen = edFen();
  if (edProblema(fen)) return;
  $('editor').hidden = true;
  // Você joga com o lado que tem a vez; o bot usa o nível escolhido em "Contra o bot"
  iniciarBot(fen, $('ed-vez').value);
  $('info').textContent = '✏️ Posição do editor (não conta para conquistas). ' + $('info').textContent;
};
$('ed-local').onclick = () => {
  const fen = edFen();
  if (edProblema(fen)) return;
  $('editor').hidden = true;
  iniciarLocal(fen);
  $('info').textContent = '✏️ Posição do editor · dois jogadores no mesmo aparelho.';
};
$('ed-analisar').onclick = async () => {
  const fen = edFen();
  if (edProblema(fen)) return;
  $('ed-melhor').hidden = false;
  $('ed-melhor').textContent = '🔬 Stockfish pensando...';
  const r = await perguntarStockfish(fen, { skill: 20, depth: 16, tempo: 2500 });
  if (edFen() !== fen) return; // mudou a posição enquanto pensava
  if (!r) { $('ed-melhor').textContent = 'Não consegui falar com o Stockfish agora. Tente de novo.'; return; }
  const g = new Chess(fen);
  const m = g.move(r.lance);
  let aval = '';
  if (r.aval) {
    // O Stockfish avalia do ponto de vista de quem joga; a barra usa o das brancas
    const sinal = $('ed-vez').value === 'w' ? 1 : -1;
    if (r.aval.tipo === 'mate') aval = ` · mate em ${Math.abs(r.aval.valor)}`;
    else aval = ` · avaliação ${avalTexto(sinal * r.aval.valor)} (+ = brancas melhor)`;
  }
  $('ed-melhor').textContent = `🔬 Melhor lance: ${m.san}${aval}`;
  // Marca o lance no tabuleiro do editor
  const casas = $('ed-tabuleiro').children;
  for (const div of casas) div.classList.remove('dica');
  const idx = (casa) => {
    const c = COLUNAS.indexOf(casa[0]);
    const r2 = Number(casa[1]);
    return ed.virado ? (r2 - 1) * 8 + (7 - c) : (8 - r2) * 8 + c;
  };
  casas[idx(m.from)]?.classList.add('dica');
  casas[idx(m.to)]?.classList.add('dica');
};

/* ============================================================
   INÍCIO
============================================================ */
aplicarTema(guardar.ler('xadrez-tema', 'madeira'));
atualizarBotaoSom();

// 🌐 Idioma: o escolhido, ou o do navegador na primeira visita
const idiomaSalvo = guardar.ler('xadrez-idioma', null) || (/^en/i.test(navigator.language) ? 'en' : /^es/i.test(navigator.language) ? 'es' : 'pt');
$('idioma').value = idiomaSalvo;
$('idioma').onchange = () => {
  guardar.salvar('xadrez-idioma', $('idioma').value);
  location.reload(); // recarrega já no idioma novo
};
iniciarIdioma(idiomaSalvo);
mostrar('menu');
await carregarConta();
await tratarLinksDeEmail();

/* ---------- 📲 App instalável (PWA) ---------- */
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => { /* sem app offline, tudo bem */ });
}
let pedidoInstalar = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault(); // guarda o pedido e mostra o nosso botão
  pedidoInstalar = e;
  $('btn-instalar').hidden = false;
});
$('btn-instalar').onclick = async () => {
  if (pedidoInstalar) {
    pedidoInstalar.prompt();
    const { outcome } = await pedidoInstalar.userChoice;
    if (outcome === 'accepted') avisar('📲 Instalado! Procure o ícone ♞ na sua tela inicial.');
    pedidoInstalar = null;
    $('btn-instalar').hidden = true;
  }
};
window.addEventListener('appinstalled', () => ($('btn-instalar').hidden = true));
// iPhone não tem o pedido automático: mostra a dica uma vez
const ehIphone = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;
if (ehIphone && !guardar.ler('xadrez-dica-iphone', false)) {
  guardar.salvar('xadrez-dica-iphone', true);
  setTimeout(() => avisar('📲 Dica: toque em Compartilhar ⬆️ e depois em "Adicionar à Tela de Início" para usar como app.'), 2500);
}

// Abriu um link de convite (?sala=XXXX) ou recarregou a página no meio de uma partida
const salaDoLink = new URLSearchParams(location.search).get('sala');
if (salaDoLink) {
  const codigo = salaDoLink.trim().toUpperCase().slice(0, 4);
  let recarregou = false;
  try { recarregou = sessionStorage.getItem('xadrez-sala') === codigo; } catch { /* ok */ }
  escolherModo('online');
  $('codigo').value = codigo;
  if (recarregou || $('apelido').value.trim()) {
    entrarNaSala(codigo);
  } else {
    $('convite-recebido').hidden = false;
    $('apelido').focus();
  }
}
