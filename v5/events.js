// Masmorra da Trairagem — eventos: a cada duas rodadas a masmorra apronta uma.
// now: acontece na hora. Os outros valem até a rodada acabar.
export const EVENTS = {
  lua: { n: 'Lua Cheia', x: 'Todo monstro ganha +2 de força, mas entrega 1 tesouro a mais.', s: 'Monstros +2 e +1 tesouro', f: 'Eles acordam virados.' },
  liquida: { n: 'Liquidação no Brechó', x: 'Nesta rodada, 700 moedas já valem 1 nível.', s: '700 moedas = 1 nível', f: 'Tudo pela metade do dobro.' },
  sexta: { n: 'Sexta-Feira, 17h59', x: 'Os monstros estão com a cabeça no bar: +2 em todo dado de fuga.', s: '+2 para fugir', f: 'Ninguém vai correr atrás de ninguém.' },
  traira: { n: 'Dia Nacional da Trairagem', x: 'Toda carta de uso único vale +2 a mais.', s: 'Uso único +2', f: 'Feriado facultativo. Traição obrigatória.' },
  pagamento: { n: 'Caiu o Pagamento', x: 'Todo mundo compra 1 carta do Butim.', s: 'Todos ganharam 1 tesouro', f: 'Dura até amanhã de manhã.', now: 1 },
  vaquinha: { n: 'Vaquinha do Lanterna', x: 'Quem está em último lugar compra 2 cartas do Butim.', s: 'O último ganhou 2 tesouros', f: 'A solidariedade também é humilhante.', now: 1 },
  apagao: { n: 'Apagão na Masmorra', x: 'No escuro, cada um passa 1 carta aleatória para o próximo jogador.', s: 'Todos passaram 1 carta', f: 'Ninguém viu nada. Literalmente.', now: 1 },
  blitz: { n: 'Blitz da Prefeitura', x: 'Quem está em primeiro lugar perde 2 cartas da mão.', s: 'O líder perdeu 2 cartas', f: 'Alvará de herói vencido.', now: 1 },
};
