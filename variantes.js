// Variantes de xadrez. Usado pelo site (navegador) e pelo servidor (partidas online).
// As funções recebem a classe Chess (do chess.js) para funcionar nos dois lugares.
//
//  • 960 (Fischer): as peças de trás começam embaralhadas (bispos em cores diferentes, rei entre as torres).
//    Aqui é jogado sem roque, para simplificar.
//  • Rei do Morro: além do xeque-mate, ganha quem levar o próprio rei ao centro (d4, e4, d5, e5).
//  • 3 Xeques: ganha quem der 3 xeques (ou xeque-mate).
//  • Atômico: toda captura "explode": somem a peça que capturou e todas as peças vizinhas (menos peões).
//    Ganha quem explodir o rei adversário. O rei não pode capturar, e não vale explodir o próprio rei.
//    (Versão simplificada: fora as explosões, valem as regras normais de xeque.)

export const VARIANTES = {
  normal: { nome: 'Normal', icone: '♟️', desc: '' },
  '960': { nome: 'Xadrez 960', icone: '🎲', desc: 'As peças de trás começam embaralhadas. Decorar aberturas não adianta! (sem roque)' },
  reimorro: { nome: 'Rei do Morro', icone: '⛰️', desc: 'Ganha quem levar o próprio rei ao centro (d4, e4, d5 ou e5) — ou der xeque-mate.' },
  '3xeques': { nome: '3 Xeques', icone: '✅', desc: 'Ganha quem der 3 xeques — ou xeque-mate.' },
  atomico: { nome: 'Atômico', icone: '💥', desc: 'Toda captura explode as peças em volta (menos peões). Exploda o rei adversário para ganhar!' },
};

export const MOTIVOS_VARIANTE = {
  'rei-centro': 'rei chegou ao centro ⛰️',
  'tres-xeques': '3 xeques ✅',
  explosao: 'rei explodiu 💥',
};

const CENTRO = ['d4', 'e4', 'd5', 'e5'];
const COLS = 'abcdefgh';

export const ehVariante = (tipo) => !!tipo && tipo !== 'normal' && !!VARIANTES[tipo];

// Posição inicial do Xadrez 960 (sorteada)
export function fen960(aleatorio = Math.random) {
  const fila = Array(8).fill(null);
  const livre = () => fila.map((p, i) => (p ? -1 : i)).filter((i) => i >= 0);
  const sortear = (lista) => lista[Math.floor(aleatorio() * lista.length)];
  fila[sortear([0, 2, 4, 6])] = 'b'; // bispo de casa escura
  fila[sortear([1, 3, 5, 7])] = 'b'; // bispo de casa clara
  fila[sortear(livre())] = 'q';
  fila[sortear(livre())] = 'n';
  fila[sortear(livre())] = 'n';
  const resto = livre(); // sobram 3 casas: torre, rei, torre (o rei fica entre as torres)
  fila[resto[0]] = 'r';
  fila[resto[1]] = 'k';
  fila[resto[2]] = 'r';
  const pretas = fila.join('');
  return `${pretas}/pppppppp/8/8/8/8/PPPPPPPP/${pretas.toUpperCase()} w - - 0 1`;
}

export function fenInicialDa(tipo) {
  return tipo === '960' ? fen960() : 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
}

function vizinhas(casa) {
  const c = COLS.indexOf(casa[0]);
  const r = Number(casa[1]);
  const lista = [];
  for (let dc = -1; dc <= 1; dc++) {
    for (let dr = -1; dr <= 1; dr++) {
      if (!dc && !dr) continue;
      const nc = c + dc;
      const nr = r + dr;
      if (nc >= 0 && nc < 8 && nr >= 1 && nr <= 8) lista.push(COLS[nc] + nr);
    }
  }
  return lista;
}

function casaDoRei(chess, cor) {
  for (const linha of chess.board()) for (const p of linha) if (p && p.type === 'k' && p.color === cor) return p.square;
  return null;
}

// Lances que valem na variante (para a peça de uma casa, ou todos)
export function lancesLegais(chess, tipo, casa) {
  const lista = casa ? chess.moves({ square: casa, verbose: true }) : chess.moves({ verbose: true });
  if (tipo !== 'atomico') return lista;
  const meuRei = casaDoRei(chess, chess.turn());
  return lista.filter((m) => {
    if (!m.captured) return true;
    if (m.piece === 'k') return false; // o rei não captura (explodiria junto)
    return !vizinhas(m.to).includes(meuRei); // não pode explodir o próprio rei
  });
}

// Joga um lance com as regras da variante. estado = { xeques: { w, b } } (é atualizado aqui).
// Devolve { lance, fim } — fim = { vencedor, motivo } se a variante terminou a partida — ou null se o lance não vale.
export function aplicarLance(chess, mov, tipo, estado = {}) {
  const cor = chess.turn();
  if (tipo === 'atomico') {
    // Lance escrito em notação (ex.: "Nxe5") ou como { from, to }
    const limpo = (s) => String(s).replace(/[+#!?]/g, '');
    const ok = typeof mov === 'string'
      ? lancesLegais(chess, tipo).some((m) => limpo(m.san) === limpo(mov) || m.lan === mov)
      : lancesLegais(chess, tipo, mov.from).some((m) => m.to === mov.to);
    if (!ok) return null;
  }
  let lance;
  try { lance = chess.move(mov); } catch { return null; }
  if (!lance) return null;
  let fim = null;

  if (tipo === 'atomico' && lance.captured) {
    // 💥 Explosão: some a peça que capturou e todas as vizinhas (menos peões)
    chess.remove(lance.to);
    for (const v of vizinhas(lance.to)) {
      const p = chess.get(v);
      if (p && p.type !== 'p') chess.remove(v);
    }
    const outra = cor === 'w' ? 'b' : 'w';
    if (!casaDoRei(chess, outra)) fim = { vencedor: cor, motivo: 'explosao' };
  }
  if (!fim && tipo === 'reimorro') {
    const rei = casaDoRei(chess, cor);
    if (rei && CENTRO.includes(rei)) fim = { vencedor: cor, motivo: 'rei-centro' };
  }
  if (tipo === '3xeques') {
    estado.xeques = estado.xeques || { w: 0, b: 0 };
    if (chess.inCheck()) estado.xeques[cor]++;
    if (!fim && estado.xeques[cor] >= 3) fim = { vencedor: cor, motivo: 'tres-xeques' };
  }
  return { lance, fim };
}

// Remonta a partida a partir da lista de lances (SAN) — usado no online e no replay
export function reconstruir(Chess, tipo, fenInicial, historico = []) {
  const chess = fenInicial ? new Chess(fenInicial) : new Chess();
  const estado = { xeques: { w: 0, b: 0 } };
  let fim = null;
  for (const san of historico) {
    const r = aplicarLance(chess, san, tipo, estado);
    if (!r) break;
    if (r.fim) fim = r.fim;
  }
  return { chess, estado, fim };
}

// Se existe um lance que ganha na hora pela regra da variante, devolve ele (para o bot não perder a chance)
export function lanceQueGanha(Chess, chess, tipo) {
  if (!ehVariante(tipo) || tipo === '960') return null;
  for (const m of lancesLegais(chess, tipo)) {
    const copia = new Chess(chess.fen());
    const estado = { xeques: { w: 2, b: 2 } }; // no 3 Xeques, só interessa se ESTE xeque é o 3º (conferido fora)
    const r = aplicarLance(copia, { from: m.from, to: m.to, promotion: m.promotion }, tipo, estado);
    if (r?.fim && tipo !== '3xeques') return m;
    if (tipo === '3xeques' && copia.inCheck()) return m; // candidato a xeque (quem chama decide se é o 3º)
  }
  return null;
}
