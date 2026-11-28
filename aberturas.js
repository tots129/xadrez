// Aberturas de xadrez: usadas para dar nome às aberturas nas estatísticas
// e no "Treino de aberturas". Cada linha é uma sequência de lances (notação SAN).
// "treino: true" = aparece no treino (linhas principais, boas para decorar).
export const ABERTURAS = [
  // 1.e4 e5
  { nome: 'Ruy López (Espanhola)', chave: 5, lances: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7', treino: true, desc: 'Uma das aberturas mais antigas e jogadas: o bispo pressiona o cavalo que defende o peão de e5.' },
  { nome: 'Italiana (Giuoco Piano)', chave: 6, lances: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4', treino: true, desc: 'O bispo mira a casa f7, o ponto fraco das pretas. Ótima para aprender.' },
  { nome: 'Dois Cavalos', chave: 6, lances: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5', treino: true, desc: 'As pretas contra-atacam o peão de e4; as brancas ameaçam f7 com o cavalo.' },
  { nome: 'Escocesa', chave: 5, lances: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6', treino: true, desc: 'As brancas abrem o centro logo cedo com d4.' },
  { nome: 'Petrov (Russa)', chave: 4, lances: 'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5', treino: true, desc: 'Em vez de defender o peão, as pretas atacam o de e4. Muito sólida.' },
  { nome: 'Philidor', chave: 4, lances: 'e4 e5 Nf3 d6 d4 Nf6 Nc3 Nbd7', treino: true, desc: 'As pretas defendem e5 com o peão d6: posição fechada e firme.' },
  { nome: 'Gambito do Rei', chave: 3, lances: 'e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5', treino: true, desc: 'As brancas entregam um peão para abrir a coluna f e atacar. Muito agressiva!' },
  { nome: 'Vienense', chave: 3, lances: 'e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4', treino: false },
  { nome: 'Abertura do Bispo', lances: 'e4 e5 Bc4 Nf6 d3', treino: false },
  { nome: 'Ataque com a Dama (Parham)', lances: 'e4 e5 Qh5', treino: false },
  { nome: 'Jogo Aberto', lances: 'e4 e5', treino: false },
  // 1.e4 outras
  { nome: 'Siciliana Najdorf', chave: 10, lances: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', treino: true, desc: 'A defesa preferida de muitos campeões mundiais. Rica e cheia de luta.' },
  { nome: 'Siciliana Dragão', chave: 10, lances: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6', treino: true, desc: 'O bispo em g7 parece a cauda de um dragão. Muito afiada.' },
  { nome: 'Siciliana', lances: 'e4 c5', treino: false },
  { nome: 'Francesa', chave: 2, lances: 'e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7', treino: true, desc: 'As pretas fazem uma "corrente" de peões e contra-atacam o centro depois.' },
  { nome: 'Francesa (Avanço)', chave: 5, lances: 'e4 e6 d4 d5 e5 c5 c3 Nc6', treino: false },
  { nome: 'Caro-Kann', chave: 2, lances: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6', treino: true, desc: 'Parecida com a Francesa, mas o bispo de casas brancas das pretas sai antes.' },
  { nome: 'Escandinava', chave: 2, lances: 'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6', treino: true, desc: 'As pretas atacam o peão de e4 já no primeiro lance.' },
  { nome: 'Pirc', chave: 2, lances: 'e4 d6 d4 Nf6 Nc3 g6', treino: false },
  { nome: 'Moderna', lances: 'e4 g6', treino: false },
  { nome: 'Alekhine', chave: 2, lances: 'e4 Nf6 e5 Nd5 d4 d6', treino: false },
  { nome: 'Peão do Rei', lances: 'e4', treino: false },
  // 1.d4
  { nome: 'Gambito da Dama Recusado', chave: 4, lances: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O', treino: true, desc: 'Clássica e sólida: as pretas não aceitam o peão oferecido.' },
  { nome: 'Gambito da Dama Aceito', chave: 4, lances: 'd4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5', treino: true, desc: 'As pretas pegam o peão, mas as brancas o recuperam com facilidade.' },
  { nome: 'Eslava', chave: 4, lances: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4', treino: true, desc: 'As pretas defendem d5 com o peão c6, mantendo o bispo livre.' },
  { nome: 'Gambito da Dama', lances: 'd4 d5 c4', treino: false },
  { nome: 'Sistema Londres', chave: 3, lances: 'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3', treino: true, desc: 'Um "sistema": as brancas montam sempre a mesma estrutura. Fácil de aprender.' },
  { nome: 'Sistema Londres', lances: 'd4 Nf6 Bf4', treino: false },
  { nome: 'Índia do Rei', chave: 4, lances: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O', treino: true, desc: 'As pretas deixam as brancas pegarem o centro para atacá-lo depois.' },
  { nome: 'Nimzo-Índia', chave: 6, lances: 'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O', treino: true, desc: 'O bispo das pretas prende o cavalo de c3. Muito respeitada.' },
  { nome: 'Índia da Dama', chave: 6, lances: 'd4 Nf6 c4 e6 Nf3 b6', treino: false },
  { nome: 'Grünfeld', chave: 6, lances: 'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7', treino: false },
  { nome: 'Holandesa', chave: 2, lances: 'd4 f5 g3 Nf6 Bg2 e6', treino: false },
  { nome: 'Defesa Índia', lances: 'd4 Nf6', treino: false },
  { nome: 'Peão da Dama', lances: 'd4 d5', treino: false },
  { nome: 'Peão da Dama', lances: 'd4', treino: false },
  // Outras
  { nome: 'Inglesa', chave: 1, lances: 'c4 e5 Nc3 Nf6 Nf3 Nc6 g3', treino: true, desc: 'Começa pelo flanco: uma Siciliana com as cores trocadas.' },
  { nome: 'Réti', chave: 3, lances: 'Nf3 d5 c4', treino: false },
  { nome: 'Abertura do Cavalo do Rei', lances: 'Nf3', treino: false },
  { nome: 'Bird', lances: 'f4', treino: false },
  { nome: 'Larsen', lances: 'b3', treino: false },
  { nome: 'Fianchetto do Rei', lances: 'g3', treino: false },
];

// Nome da abertura de uma partida. "chave" = quantos lances do começo bastam para reconhecer
// a abertura (sem chave: a linha inteira). Ganha a abertura reconhecida mais "funda".
const PREPARADAS = ABERTURAS.map((a) => ({ ...a, lista: a.lances.split(' '), precisa: a.chave || a.lances.split(' ').length }));
export function nomeDaAbertura(historico) {
  const h = Array.isArray(historico) ? historico : String(historico || '').split(' ').filter(Boolean);
  let melhor = null;
  for (const a of PREPARADAS) {
    if (h.length < a.precisa) continue;
    let ok = true;
    for (let i = 0; i < a.precisa; i++) if (a.lista[i] !== h[i]) { ok = false; break; }
    if (ok && (!melhor || a.precisa > melhor.precisa)) melhor = a;
  }
  return melhor ? melhor.nome : h.length ? 'Outra abertura' : null;
}
