// Masmorra da Trairagem — todas as cartas do jogo.
// Efeitos: ['lvl',n] ['die'] ['slot',s] ['best'] ['hand',n] ['items',n] ['class'] ['race']
//          ['deb',{k:'combat'|'flee',b}] ['giveBest'] ['giveNext']

const defs = [];
const add = (d, q = 1) => { d.q = q; defs.push(d); };

// ---------- MONSTROS (Masmorra) ----------
const M = (id, n, e, lv, tr, bad, x, o = {}) =>
  add({ id: 'm_' + id, t: 'monster', d: 'door', n, e, lv, tr, up: lv >= 14 ? 2 : 1, bad, x, ...o });

M('caramelo', 'Vira-Lata Caramelo Desconfiado', '🐕', 1, 1, [['hand', 1]], 'Leva seu lanche e ainda abana o rabo.');
M('pombo', 'Pombo Sem Dedo', '🐦', 1, 1, [['slot', 'head']], 'Bombardeio aéreo de precisão.');
M('slime', 'Slime de Gelatina de Uva', '🍇', 1, 1, [['slot', 'feet']], 'Gruda no pé e não solta nunca mais.');
M('meia', 'Meia Sem Par', '🧦', 1, 1, [['hand', 1]], 'Some pra sempre e leva uma carta junto.');
M('lagartixa', 'Lagartixa de Parede', '🦎', 1, 1, [], 'Ela solta o rabo e você solta um grito. Fora o susto, nada acontece.');
M('capivara', 'Capivara Zen', '🦫', 2, 1, [], 'Ela só te olha com decepção. Nada acontece, mas dói.');
M('formiga', 'Formigas no Açucareiro', '🐜', 2, 1, [['hand', 1]], 'São 40 mil. Você é um só.');
M('gato', 'Gato que Derruba Copos', '🐈', 2, 1, [['items', 1]], 'Empurra seu item da mesa olhando nos seus olhos.');
M('mosquito', 'Mosquito das 3 da Manhã', '🦟', 2, 1, [['lvl', 1]], 'Zzzzzz bem no ouvido.');
M('samambaia', 'Samambaia Carnívora', '🪴', 2, 1, [['slot', 'hand']], 'Morde a mão de quem rega.');
M('goblinpix', 'Goblin do Pix Errado', '👺', 3, 1, [['hand', 2]], 'Recebeu por engano. Não devolve.');
M('estagzumbi', 'Estagiário Zumbi', '🧟', 3, 1, [['lvl', 1]], 'Trabalha de graça há 300 anos.', { und: 1, vs: { key: 'estagiario', b: 3, why: 'reconhece um colega' } });
M('papagaio', 'Papagaio Fofoqueiro', '🦜', 3, 1, [['lvl', 1]], 'Conta seus podres pra taverna inteira.');
M('urubu', 'Urubu de Praia', '🦅', 3, 1, [['hand', 1]], 'De olho no seu pastel.');
M('pinguim', 'Pinguim de Geladeira Possuído', '🐧', 3, 1, [['hand', 1]], 'Gira a cabeça 360 graus quando ninguém olha.', { und: 1 });
M('sapo', 'Sapo Coach de Brejo', '🐸', 3, 1, [['lvl', 1]], 'Te convence a "pular fora da zona de conforto".');
M('barata', 'Barata Voadora', '🪳', 4, 2, [['lvl', 1]], 'Ela voa NA SUA DIREÇÃO.', { fleeMod: -1 });
M('esqfit', 'Esqueleto Fitness', '💀', 4, 2, [['slot', 'body']], 'Zero por cento de gordura corporal.', { und: 1, vs: { key: 'marombeiro', b: 2, why: 'inveja do shape' } });
M('cupim', 'Cupim de Armadura', '🐛', 4, 2, [['slot', 'body']], 'Come até cota de malha.');
M('guardaroupa', 'Guarda-Roupa que Não Fecha', '🚪', 4, 2, [['slot', 'body']], 'Tem uma avalanche de roupa esperando você abrir.');
M('cobertor', 'Fantasma do Cobertor Curto', '👻', 4, 2, [['slot', 'feet']], 'Ou cobre a cabeça, ou cobre o pé.', { und: 1 });
M('galo', 'Galo que Canta às 4h', '🐓', 4, 2, [['lvl', 1]], 'Não tem botão de soneca.');
M('saci', 'Saci de Patinete Elétrico', '🛴', 5, 2, [['slot', 'feet']], 'Estaciona no meio da calçada.', { fleeMod: -1 });
M('vampiro', 'Vampiro de Energia do Escritório', '🧛', 5, 2, [['lvl', 1]], '"Tem um minutinho?"', { und: 1, vs: { key: 'estagiario', b: 3, why: 'presa fácil' } });
M('lobisomem', 'Lobisomem Vegano', '🐺', 5, 2, [['hand', 2]], 'Não te morde. Te dá um sermão de 40 minutos.');
M('carrinho', 'Carrinho de Mão Possuído', '🛒', 5, 2, [['slot', 'hand']], 'A rodinha da frente tem vontade própria.', { und: 1 });
M('cacto', 'Cacto Abraçador', '🌵', 5, 2, [['slot', 'body']], 'Só quer carinho.');
M('polvo', 'Polvo Garçom Atrapalhado', '🐙', 5, 2, [['items', 1]], 'Oito braços, nenhum pedido certo.');
M('tartaruga', 'Tartaruga Atrasada', '🐢', 5, 2, [['lvl', 1]], 'Chegou agora pra batalha de ontem.', { fleeMod: 2 });
M('tele', 'Telemarketing Infernal', '☎️', 6, 2, [['lvl', 1], ['hand', 1]], 'Você desliga. Ele liga de novo.', { fleeMod: -2 });
M('tiopave', 'Tio do Pavê', '🍮', 6, 2, [['lvl', 2]], 'Faz a mesma piada desde 1987.', { vs: { key: 'bardo', b: 2, why: 'duelo de piada ruim' } });
M('mumia', 'Múmia do RH', '📋', 6, 2, [['class']], '"Seu cargo foi descontinuado."', { und: 1 });
M('abelha', 'Abelha Rainha do Drama', '🐝', 6, 2, [['lvl', 1]], 'Faz um escândalo e ainda sai como vítima.');
M('ventilador', 'Ventilador de Teto Assassino', '🌀', 6, 2, [['slot', 'head']], 'Balança mais que gira.');
M('fiscal', 'Fiscal de Regras da Mesa', '🤓', 7, 2, [['best']], '"Na verdade, isso não está no manual."');
M('reuniao', 'Reunião que Podia Ser E-mail', '📅', 7, 2, [['hand', 3]], 'Duas horas. Nenhuma decisão.');
M('aranha', 'Aranha do Banheiro', '🕷️', 7, 2, [['lvl', 1]], 'Você foge MUITO rápido.', { fleeMod: 1 });
M('gps', 'GPS Mal-Assombrado', '🧭', 7, 2, [['lvl', 1]], '"Recalculando rota… para dentro do monstro."', { und: 1, fleeMod: -1 });
M('vizinho', 'Vizinho da Furadeira', '🔩', 7, 2, [['hand', 2]], 'Domingo, 7h da manhã. Todo domingo.');
M('cupido', 'Cupido Míope', '💘', 7, 2, [['race']], 'Você se apaixona por outra espécie e muda de vida.');
M('mula', 'Mula Sem Cabeça e Sem Noção', '🔥', 8, 2, [['slot', 'head'], ['lvl', 1]], 'Dá palpite em tudo mesmo assim.', { und: 1 });
M('boleto', 'Boleto Vencido', '🧾', 8, 3, [['best']], 'Agora com juros e multa.');
M('familia', 'Grupo da Família', '📱', 8, 2, [['hand', 99]], '47 mensagens de bom dia com glitter.');
M('impressora', 'Impressora Sem Tinta', '🖨️', 8, 3, [['items', 2]], 'Engole tudo e pisca uma luz laranja.');
M('golem', 'Golem de Marmita', '🍱', 8, 3, [['slot', 'hand'], ['slot', 'feet']], 'Requentado três vezes. Indestrutível.');
M('chupacabra', 'Chupa-Cabra Sommelier', '🐐', 9, 3, [['lvl', 2]], '"Notas de capim com final amadeirado."');
M('motoboy', 'Motoboy do Apocalipse', '🏍️', 9, 3, [['slot', 'feet'], ['lvl', 1]], 'Ninguém foge de quem corta pelo corredor.', { fleeMod: -2 });
M('obra', 'Gêmeos da Obra Eterna', '🔨', 9, 3, [['hand', 2], ['lvl', 1]], '"Semana que vem a gente termina."');
M('dj', 'DJ de Festa Infantil', '🎧', 9, 3, [['lvl', 1], ['slot', 'head']], 'Toca a mesma música 19 vezes.');
M('coach', 'Coach Quântico', '🧘', 10, 3, [['class'], ['race']], 'Você se reinventou. Parabéns?');
M('gerente', 'Gerente do Banco Goblin', '🏦', 10, 3, [['items', 2]], 'Tarifa de manutenção de aventureiro.');
M('bruxa', 'Bruxa do Grupo de Vendas', '🧙', 10, 3, [['best']], '"Chama no privado."');
M('troll', 'Troll de Comentários', '🧌', 10, 3, [['lvl', 2]], 'Nunca leu a matéria, mas tem opinião.', { vs: { key: 'bardo', b: 3, why: 'odeia artista' } });
M('sindico', 'Síndico Morto-Vivo', '🧟‍♂️', 11, 3, [['lvl', 2]], 'Multa por barulho depois das 22h. Mesmo morto.', { und: 1 });
M('ex', 'Fantasma do Ex', '🫥', 11, 3, [['lvl', 2]], '"Oi, sumido."', { und: 1 });
M('kraken', "Kraken da Caixa d'Água", '🦑', 12, 3, [['slot', 'body'], ['slot', 'feet']], 'Por isso a água estava com gosto estranho.');
M('curupira', 'Curupira Entregador', '👣', 12, 3, [['lvl', 2]], 'Os pés ao contrário confundem qualquer fuga.', { fleeMod: -1 });
M('minotauro', 'Minotauro do Estacionamento', '🐂', 12, 3, [['items', 2]], 'Você nunca mais acha onde parou.');
M('dragao', 'Dragão de Home Office', '🐉', 13, 4, [['hand', 99]], 'Câmera desligada, fogo ligado.');
M('hidra', 'Hidra de Abas Abertas', '🐍', 13, 4, [['lvl', 2], ['hand', 2]], 'Fecha uma, abrem duas.');
M('senha', 'Senha Expirada', '🔐', 14, 4, [['best'], ['lvl', 1]], 'Mínimo 8 caracteres, um símbolo e o sangue de um unicórnio.');
M('fila', 'Fila do Cartório', '🏛️', 14, 4, [['lvl', 2]], 'Não anda. E você também não.', { fleeMod: -2 });
M('boi', 'Boi da Cara Preta', '🐃', 15, 4, [['lvl', 2]], 'Só pega quem tem medo de careta.', { chill: 3 });
M('leao', 'Leão do Imposto', '🦁', 16, 4, [['items', 3]], 'Declare tudo. TUDO.');
M('update', 'Atualização Obrigatória', '⏳', 16, 4, [['lvl', 3]], 'Não desligue o aventureiro. 3% concluído.');
M('lich', 'Lich do Condomínio', '☠️', 18, 5, [['die']], 'Preside a assembleia há quatro séculos.', { und: 1 });
M('segunda', 'Segunda-Feira', '😩', 20, 5, [['die']], 'O monstro final. Volta toda semana.', { chill: 4 });

// ---------- PRAGAS ----------
const P = (id, n, e, fx, x, q = 1) => add({ id: 'p_' + id, t: 'praga', d: 'door', n, e, fx, x }, q);
P('pombo', 'Praga do Pombo', '🐦', [['slot', 'head']], 'Mira perfeita.');
P('bloco', 'Pisou no Bloquinho de Montar', '🧱', [['slot', 'feet']], 'Descalço. De madrugada.');
P('encolheu', 'Roupa Encolheu na Lavagem', '👕', [['slot', 'body']], 'Agora serve num gnomo.');
P('mindinho', 'Dedo Mindinho na Quina', '🦶', [['lvl', 1]], 'A dor mais antiga do mundo.');
P('zica', 'Zica Suprema', '🌀', [['lvl', 2]], 'Passou embaixo de uma escada segurando um gato preto.');
P('golpe', 'Caiu no Golpe', '🎣', [['best']], '"Parabéns, você foi sorteado!"');
P('crise', 'Crise de Identidade', '🎭', [['class']], 'Quem sou eu? O que eu faço aqui?');
P('certidao', 'Certidão Extraviada', '📜', [['race']], 'Sem documento, você não é ninguém.');
P('mauolhado', 'Mau-Olhado da Vizinha', '🧿', [['deb', { k: 'combat', b: -5 }]], 'Ela viu você chegando com sacola.');
P('unha', 'Unha Encravada', '😖', [['deb', { k: 'flee', b: -2 }]], 'Correr virou um conceito abstrato.');
P('preguica', 'Praga da Preguiça', '🦥', [['hand', 2]], 'Dá trabalho até segurar carta.');
P('bateria', 'Bateria em 1%', '🔋', [['items', 1]], 'E o carregador ficou em casa.');
P('generosidade', 'Surto de Generosidade', '🎁', [['giveBest']], 'Deu a louca e você saiu distribuindo.');
P('cotovelo', 'Dor de Cotovelo', '💢', [['slot', 'hand']], 'Não segura nem a inveja.');
P('segundavia', 'Taxa de Segunda Via', '🧾', [['lvl', 1]], 'Autenticada em três vias.');
P('olhogordo', 'Olho Gordo', '👁️', [['giveNext']], 'Gostaram tanto do seu item que ele mudou de dono.');
P('soluco', 'Soluço Eterno', '🫢', [['deb', { k: 'combat', b: -3 }]], 'Hic. Já tentou tomar água de cabeça pra baixo?');
P('espirro', 'Espirro na Hora Errada', '🤧', [['hand', 1]], 'Voou carta pra todo lado.');
P('caimbra', 'Cãibra na Panturrilha', '🦵', [['deb', { k: 'flee', b: -3 }]], 'Bem na hora de correr.');
P('amnesia', 'Amnésia de Senha', '🤯', [['hand', 3]], 'Era o nome do cachorro ou a data do casamento?');
P('chiclete', 'Chiclete no Cabelo', '🍬', [['slot', 'head']], 'Só cortando.');
P('sexta13', 'Sexta-Feira 13 Fora de Época', '🐈‍⬛', [['lvl', 1], ['hand', 1]], 'Caiu numa terça. Vale igual.');
P('bolso', 'Bolso Furado', '🕳️', [['items', 2]], 'Foi caindo coisa pelo caminho.');
P('detector', 'Detector de Metais', '🚨', [['slot', 'acc']], '"Favor retirar todos os acessórios."');
P('ressaca', 'Ressaca Moral', '🥴', [['deb', { k: 'combat', b: -4 }]], 'Você lembrou do que falou ontem.');
P('espelho', 'Espelho Quebrado', '🪞', [['lvl', 1], ['items', 1]], 'Sete anos de azar em versão compacta.');

// ---------- CLASSES e RAÇAS ----------
const K = (t, key, n, e, x, hint) => add({ id: (t === 'class' ? 'c_' : 'r_') + key, t, d: 'door', key, n, e, x, hint }, 3);
K('class', 'marombeiro', 'Marombeiro', '🏋️', 'Vence empates em combate. Pode usar vários itens Grandes.', 'Hoje é dia de perna. E de monstro.');
K('class', 'feiticeiro', 'Feiticeiro de Aplicativo', '📲', 'Uma vez por combate, descarte 1 carta da mão para dar +3 a qualquer lado.', 'Magia por assinatura mensal.');
K('class', 'trambiqueiro', 'Trambiqueiro', '🃏', 'Quando outro jogador vence um combate sem você, role o dado: com 5 ou 6 você rouba 1 tesouro dele.', 'Confia.');
K('class', 'benzedeira', 'Benzedeira', '🌿', '+3 contra Assombrações. Ao sofrer uma Praga, role o dado: com 4 ou mais ela não pega.', 'Arruda atrás da orelha resolve.');
K('class', 'bardo', 'Bardo de Churrasco', '🪕', '+2 no combate quando há ajudante (se for você ou seu parceiro). Ao ajudar, ganha 1 tesouro extra.', 'Ninguém pediu, mas ele trouxe o violão.');
K('class', 'estagiario', 'Estagiário', '🗂️', 'Ao perder nível, role o dado: com 3 ou mais você não perde. Mão de até 7 cartas.', 'Já está acostumado a sofrer.');
K('race', 'anao', 'Anão de Jardim', '🍄', 'Mão de até 6 cartas. Pode usar vários itens Grandes.', 'Parado no gramado desde 1994.');
K('race', 'elfo', 'Elfo Hipster', '🧝', '+1 para fugir. Ganha 1 tesouro extra de cada monstro nível 10+.', 'Já matava dragão antes de virar modinha.');
K('race', 'orc', 'Orc Fofo', '🧸', '+2 em combate quando luta sem ajudante. Monstros de nível 4 ou menos dão 1 tesouro extra.', 'Abraça forte. Forte demais.');
K('race', 'capivarino', 'Capivarino', '🦫', 'Monstros de nível 5 ou menos nunca te pegam na fuga. Sobe 1 nível quando ajuda a vencer um combate.', 'De boa com todo mundo.');
K('race', 'goblin', 'Goblin MEI', '💼', 'No Brechó, seus itens valem 50% a mais.', 'Emite nota. Às vezes.');
K('race', 'fada', 'Fada Aposentada', '🧚', 'Quando outro jogador te roga uma Praga, role o dado: com 5 ou 6 ela volta pra ele.', 'Trabalhou 600 anos com dente de leite.');

// ---------- MODIFICADORES DE MONSTRO ----------
const X = (id, n, e, b, tr, x) => add({ id: 'x_' + id, t: 'mod', d: 'door', n, e, b, tr, x });
X('bombado', 'Bombado', '💪', 5, 1, 'Toma whey no café, almoço e janta.');
X('ancestral', 'Ancestral', '🗿', 10, 2, 'Já estava aqui antes da masmorra.');
X('transito', 'Raivoso de Trânsito', '🚗', 5, 1, 'Buzina até pra semáforo verde.');
X('radioativo', 'Gigante Radioativo', '☢️', 10, 2, 'Brilha no escuro e ocupa três vagas.');
X('jejum', 'Em Jejum Intermitente', '🍽️', 5, 1, 'Está há 16 horas sem comer. Sai da frente.');
X('turbinado', 'Turbinado', '🏎️', 5, 1, 'Rebaixado, com som e neon.');
X('gourmet', 'Gourmet', '🧑‍🍳', 3, 1, 'Igual ao comum, mas custa o triplo.');
X('terno', 'De Terno e Gravata', '🎩', 3, 1, 'Agora ele tem advogado.');
X('bebe', 'Bebê', '🍼', -5, -1, 'Que fofinho. Ainda morde.');
X('ressaca', 'De Ressaca', '🥴', -5, -1, 'Fala baixo, por favor.');
X('sono', 'Sonolento', '😴', -5, -1, 'Só mais cinco minutinhos.');
X('promo', 'Em Promoção', '🏷️', -3, 1, 'Leve o monstro e ganhe um tesouro.');

// ---------- ESPECIAIS DA MASMORRA ----------
const S = (id, d, n, e, x, q, t) => add({ id: 's_' + id, t: t || id, d, n, e, x }, q);
S('primo', 'door', 'Chama o Primo!', '👋', 'Durante qualquer combate: junte com um monstro da sua mão para ele entrar na briga.', 3);
S('ilusao', 'door', 'Ilusão de Ótica', '🫣', 'No seu combate: troque o primeiro monstro por um da sua mão.', 2);
S('giratoria', 'door', 'Porta Giratória', '♻️', 'Em qualquer combate: a briga acaba na hora. Ninguém ganha nada, ninguém apanha.', 2);
S('jeitinho', 'door', 'Jeitinho', '🤫', 'Equipe um item da sua mão ignorando espaço e restrições.', 2);
S('faztudo', 'door', 'Faz-Tudo', '🧰', 'Você pode ter duas classes ao mesmo tempo.', 2);
S('mestico', 'door', 'Mestiço', '🧬', 'Você pode ter duas raças ao mesmo tempo.', 2);
S('despertador', 'door', 'Despertador Adiantado', '⏰', 'No fim do seu turno: jogue para abrir outra porta, como se o turno começasse de novo.', 2);
S('mapa', 'door', 'Mapa do Atalho', '🗺️', 'No seu turno, fora de combate: compre 2 cartas da Masmorra.', 2);

// ---------- ITENS (Butim) ----------
const I = (id, n, e, slot, b, gold, x, o = {}) => add({ id: 'i_' + id, t: 'item', d: 'loot', n, e, slot, b, gold, x, ...o });
// cabeça
I('panela', 'Capacete de Panela', '🍲', 'head', 1, 200, 'Ainda tem arroz grudado.');
I('balde', 'Balde na Cabeça', '🪣', 'head', 1, 100, 'Visão zero, estilo dez.');
I('jornal', 'Chapéu de Jornal', '📰', 'head', 1, 100, 'Protege do sol e das notícias.');
I('touca', 'Touca de Banho Tática', '🚿', 'head', 1, 200, 'Camuflagem perfeita no chuveiro.');
I('bone', 'Boné de Aba Reta da Sabedoria', '🧢', 'head', 2, 400, 'Com o selo holográfico, claro.');
I('peruca', 'Peruca do Poder', '💇', 'head', 2, 400, 'Ninguém desconfia de nada.');
I('tiara', 'Tiara de Unicórnio', '🦄', 'head', 2, 500, 'Brilha e espeta.');
I('melancia', 'Capacete de Melancia', '🍉', 'head', 2, 300, 'Refrescante e com sementes.');
I('viseira', 'Viseira de Praia Vidente', '🏖️', 'head', 2, 400, 'Prevê a chegada do vendedor de milho.');
I('coroa', 'Coroa de Rei do Camarote', '👑', 'head', 3, 700, 'Vem com pulseirinha de área VIP.');
I('motoboy', 'Capacete de Motoboy Imortal', '🪖', 'head', 3, 600, 'Já viu coisas que você não acreditaria.');
I('bruxo', 'Chapéu de Bruxo de Festa Junina', '👒', 'head', 3, 600, 'Meio mago, meio caipira.', { only: 'feiticeiro' });
// corpo
I('papelao', 'Armadura de Papelão', '📦', 'body', 1, 200, 'Este lado para cima.');
I('bolha', 'Colete de Plástico Bolha', '🫧', 'body', 1, 300, 'Os monstros param pra estourar.');
I('capachuva', 'Capa de Chuva Transparente', '🌧️', 'body', 1, 200, 'Comprada na saída do show por um preço absurdo.');
I('rebaixado', 'Camisa do Time Rebaixado', '👕', 'body', 2, 400, 'Ninguém quer encostar.');
I('lacres', 'Cota de Malha de Lacres', '🥫', 'body', 2, 500, 'Dez anos juntando lacre de latinha.');
I('avental', 'Avental "Beije o Cozinheiro"', '🥘', 'body', 2, 400, 'Os monstros ficam constrangidos.');
I('jaqueta', 'Jaqueta de Couro Sintético', '🧥', 'body', 2, 500, 'Descasca, mas impõe respeito.');
I('abada', 'Abadá Encantado', '🎽', 'body', 3, 600, 'Dá acesso ao bloco e +3 de axé.');
I('roupao', 'Roupão do Arquimago', '🥋', 'body', 3, 600, 'Roubado de um hotel três estrelas.', { only: 'feiticeiro' });
I('tampinhas', 'Armadura de Tampinhas', '🛡️', 'body', 3, 700, 'Faz barulho de chocalho quando corre.');
I('refletivo', 'Colete Refletivo do Destino', '🦺', 'body', 3, 600, 'Com ele você entra em qualquer lugar.');
I('pijama', 'Pijama de Dragão', '🐲', 'body', 4, 900, 'Com capuz e rabinho.');
// pés
I('meiachinelo', 'Meia com Chinelo', '🧦', 'feet', 1, 200, 'Conforto acima da dignidade.');
I('galocha', 'Galocha Furada', '☔', 'feet', 1, 100, 'A água entra e não sai.');
I('pantufa', 'Pantufa de Bichinho', '🐰', 'feet', 1, 200, 'Os olhinhos te seguem.');
I('mola', 'Tênis de Mola', '👟', 'feet', 1, 300, 'Boing.', { flee: 1 });
I('furadinha', 'Sandália de Borracha Furadinha', '🥿', 'feet', 2, 400, 'Invisibilidade social garantida.');
I('parcelas', 'Botas de Sete Parcelas', '🥾', 'feet', 2, 500, 'Sem juros no cartão.');
I('patins', 'Patins da Vergonha', '🛼', 'feet', 2, 400, 'Você não sabe frear.', { flee: 1 });
I('pedepato', 'Pé de Pato', '🦆', 'feet', 2, 300, 'Ótimo na água. Aqui, nem tanto.');
I('salto', 'Salto Agulha Perfurante', '👠', 'feet', 3, 600, 'Dói em quem usa e em quem apanha.');
I('chuteira', 'Chuteira de Travas Mágicas', '⚽', 'feet', 3, 600, 'Canelada com +3.');
// uma mão
I('guardachuva', 'Guarda-Chuva Quebrado', '☂️', 'hand', 1, 100, 'Virou do avesso na primeira ventania.', { hands: 1 });
I('pet', 'Garrafa PET de Dois Litros', '🧴', 'hand', 1, 100, 'Vazia. O som do golpe é ótimo.', { hands: 1 });
I('regua', 'Régua de 30 cm', '📏', 'hand', 1, 200, 'A arma clássica da quinta série.', { hands: 1 });
I('controle', 'Controle Remoto Sem Pilha', '📺', 'hand', 1, 100, 'Bate na mão que funciona.', { hands: 1 });
I('espetinho', 'Espada de Espetinho', '🍢', 'hand', 2, 400, 'Com farofa é +2.', { hands: 1 });
I('frigideira', 'Frigideira Antiaderente', '🍳', 'hand', 2, 400, 'Nada gruda. Nem monstro.', { hands: 1 });
I('estilingue', 'Estilingue Tunado', '🪃', 'hand', 2, 300, 'Com mira a laser de chaveiro.', { hands: 1 });
I('lixeira', 'Escudo Tampa de Lixeira', '🗑️', 'hand', 2, 400, 'O cheiro também defende.', { hands: 1 });
I('matamosca', 'Mata-Mosca do Julgamento', '🪰', 'hand', 2, 300, 'Nunca errou. Nunca acertou de primeira.', { hands: 1 });
I('abacaxi', 'Abacaxi (Segure pela Coroa)', '🍍', 'hand', 2, 300, 'Maça de guerra tropical.', { hands: 1 });
I('baguete', 'Baguete de Anteontem', '🥖', 'hand', 2, 300, 'Dura como aço.', { hands: 1 });
I('sombrinha', 'Sombrinha de Frevo', '⛱️', 'hand', 2, 400, 'Ataca e sai dançando.', { hands: 1, flee: 1 });
I('selfie', 'Cajado de Selfie', '🤳', 'hand', 2, 400, 'Feiticeiros ganham +2 extra.', { hands: 1, bi: { key: 'feiticeiro', b: 2 } });
I('chinelo', 'Chinelo Voador', '🩴', 'hand', 3, 600, 'Faz curva no ar. Nunca erra.', { hands: 1 });
I('colher', 'Colher de Pau da Vovó', '🥄', 'hand', 3, 600, 'Benzedeiras ganham +2 extra.', { hands: 1, bi: { key: 'benzedeira', b: 2 } });
I('peixeira', 'Peixeira Ancestral', '🔪', 'hand', 3, 700, 'Corta até conversa fiada.', { hands: 1 });
I('raquete', 'Raquete Elétrica', '🏸', 'hand', 3, 600, 'O estalo é a melhor parte.', { hands: 1 });
I('desentupidor', 'Desentupidor Lendário', '🪠', 'hand', 3, 600, 'Já enfrentou coisas piores que monstros.', { hands: 1 });
// duas mãos
I('rodo', 'Rodo Sagrado', '🧹', 'hand', 4, 800, 'Puxa a água e a alma.', { hands: 2 });
I('vassoura', 'Vassoura de Bruxa Usada', '🪄', 'hand', 3, 600, 'Único dono. Voa meio torta.', { hands: 2 });
I('violao', 'Violão Desafinado', '🎸', 'hand', 4, 700, 'Toca três acordes e todo mundo foge.', { hands: 2, only: 'bardo' });
I('marreta', 'Marreta de Feira', '🔨', 'hand', 5, 900, 'Bate forte e ganha o urso de pelúcia.', { hands: 2, big: 1, only: 'marombeiro' });
I('motosserra', 'Motosserra de Brinquedo', '🪚', 'hand', 4, 800, 'O barulho é de verdade.', { hands: 2 });
I('escada', 'Escada de Alumínio', '🪜', 'hand', 4, 700, 'Passe por baixo por sua conta e risco.', { hands: 2, big: 1 });
I('prancha', 'Prancha de Surfe', '🏄', 'hand', 3, 600, 'Surfa até em tapete.', { hands: 2, big: 1, flee: 1 });
I('remo', 'Remo de Caiaque', '🛶', 'hand', 3, 500, 'O caiaque ficou pra trás.', { hands: 2 });
I('varal', 'Corda de Varal Laçadora', '🪢', 'hand', 3, 500, 'Vem com três pregadores.', { hands: 2 });
// acessórios
I('pochete', 'Pochete do Aventureiro', '👝', 'acc', 1, 300, 'Cabe tudo. Menos a vergonha.');
I('oculos', 'Óculos Escuros à Noite', '🕶️', 'acc', 1, 200, 'Você não enxerga nada, mas tá bonito.');
I('toalha', 'Capa de Toalha de Banho', '🦸', 'acc', 1, 200, 'Presa com pregador de roupa.');
I('bigode', 'Bigode Postiço', '🥸', 'acc', 1, 200, 'Agora ninguém te reconhece.');
I('relogio', 'Relógio Parado', '⌚', 'acc', 1, 200, 'Certo duas vezes por dia.');
I('chaveiro', 'Chaveiro de 47 Chaves', '🔑', 'acc', 1, 300, 'Você só sabe de onde são três.');
I('carteirinha', 'Carteirinha de Estudante Vencida', '🎓', 'acc', 1, 200, 'Meia-entrada na masmorra.');
I('cordao', 'Cordão de Ouro Falso', '📿', 'acc', 2, 400, 'Deixa o pescoço verde.');
I('henna', 'Tatuagem de Henna Rúnica', '✍️', 'acc', 2, 400, 'Sai em duas semanas. O poder também.');
I('fone', 'Fone com Cancelamento de Monstro', '🎧', 'acc', 2, 500, 'Você nem ouve os rugidos.');
I('alho', 'Perfume de Alho', '🧄', 'acc', 2, 400, '+2 extra contra Assombrações.', { undB: 2 });
I('guardacostas', 'Guarda-Costas Imaginário', '🫥', 'acc', 2, 400, 'Os monstros não sabem que ele não existe.');
I('estagiario', 'Estagiário Não Remunerado', '🧑‍💼', 'acc', 2, 500, 'Luta pela experiência.');
I('cracha', 'Crachá de Autoridade', '🪪', 'acc', 3, 700, 'Ninguém questiona. Estagiários não podem usar.', { not: 'estagiario' });
I('capanga', 'Capanga Terceirizado', '🕴️', 'acc', 3, 800, 'Bate ponto às 18h em ponto.');
// acessórios grandes
I('carrinho', 'Carrinho de Supermercado Blindado', '🛒', 'acc', 4, 900, 'A rodinha ainda puxa pra esquerda.', { big: 1 });
I('isopor', 'Isopor Lendário', '🧊', 'acc', 3, 700, 'Gelo eterno e um refri sem rótulo.', { big: 1 });
I('cavalo', 'Cavalo de Pau', '🐴', 'acc', 2, 500, 'Upa, upa.', { big: 1, flee: 1 });
I('sofa', 'Sofá de Guerra', '🛋️', 'acc', 5, 1000, 'Ninguém sabe como você carrega isso.', { big: 1 });
I('churrasqueira', 'Churrasqueira Portátil', '♨️', 'acc', 3, 700, 'Monstro mal passado ou ao ponto?', { big: 1 });
I('ergometrica', 'Bicicleta Ergométrica', '🚲', 'acc', 3, 600, 'Você pedala muito e não sai do lugar.', { big: 1, flee: -1 });
I('boia', 'Boia de Unicórnio', '🛟', 'acc', 2, 500, 'Majestosa.', { big: 1, flee: 1 });
I('colchao', 'Colchão Inflável', '🛏️', 'acc', 4, 800, 'Murcha no meio da noite. E da batalha.', { big: 1 });

// ---------- USO ÚNICO ----------
const O = (id, n, e, b, x, q = 1) => add({ id: 'o_' + id, t: 'shot', d: 'loot', n, e, b, gold: b * 100, x }, q);
O('cafe', 'Café Triplo', '☕', 3, 'Você enxerga os sons.', 2);
O('energetico', 'Energético de Procedência Duvidosa', '🥤', 2, 'O rótulo está em um idioma que não existe.', 2);
O('coxinha', 'Coxinha Explosiva', '🍗', 3, 'Recheio de catupiry a 400 graus.', 2);
O('pastel', 'Pastel de Vento', '🥟', 2, 'O vazio consome o alvo.', 2);
O('marmita', 'Marmita Requentada', '🍱', 2, 'Quarta viagem ao micro-ondas.', 2);
O('ovo', 'Ovo Podre de Estimação', '🥚', 2, 'Guardado para uma ocasião especial.', 2);
O('detox', 'Suco Detox de Pântano', '🧃', 2, 'Verde por fora, arrependimento por dentro.', 2);
O('pedra', 'Travesseiro de Pedra', '🪨', 2, 'Guerra de travesseiro nível difícil.', 2);
O('sorvete', 'Sorvete de Milho Verde', '🍦', 2, 'Polêmico. Eficaz.', 2);
O('balao', 'Balão de Água', '🎈', 2, 'Clássico do recreio.', 2);
O('pipoca', 'Pipoca Queimada', '🍿', 2, 'O cheiro derruba qualquer um.', 2);
O('spray', 'Spray de Água de Torneira Benta', '💦', 3, 'Benzida por telefone.', 2);
O('buzina', 'Buzina de Estádio', '📯', 3, 'Direto no ouvido.', 2);
O('banana', 'Banana Estrategicamente Posicionada', '🍌', 3, 'A casca faz o resto.', 2);
O('boldo', 'Chá de Boldo Concentrado', '🍵', 3, 'Amargo como a derrota.', 2);
O('pimenta', 'Pimenta do Capeta', '🌶️', 4, 'O rótulo tem uma caveira e um pedido de desculpas.');
O('som', 'Caixa de Som no Talo', '🔊', 4, 'Só toca o grave.');
O('bombachoc', 'Bomba de Chocolate Literal', '💣', 4, 'A confeitaria entendeu errado.');
O('vuvuzela', 'Vuvuzela Amaldiçoada', '🎺', 4, 'Um som que nenhuma criatura merece.');
O('glitter', 'Granada de Glitter', '✨', 5, 'Vai achar glitter no corpo por seis meses.');
O('brigadeiro', 'Brigadeiro Radioativo', '🍫', 5, 'De colher. Brilha no escuro.');
O('foguete', 'Foguete de São João', '🚀', 5, 'Solte e corra.');

// ---------- SUBA DE NÍVEL ----------
const L = (id, n, e, x) => add({ id: 'l_' + id, t: 'levelup', d: 'loot', n, e, x });
L('curso', 'Curso Online de Herói', '🎓', 'Com certificado em PDF.');
L('puxasaco', 'Puxou o Saco do Mestre', '🙇', '"Que masmorra linda, hein?"');
L('bermuda', 'Achou Dinheiro no Bolso da Bermuda', '🩳', 'A melhor sensação do mundo.');
L('facil', 'Zerou a Vida no Modo Fácil', '🎮', 'Ninguém precisa saber.');
L('acai', 'Tomou um Açaí Completo', '🍨', 'Com tudo que tinha direito.');
L('viralizou', 'Viralizou na Taverna', '📣', 'Quinze minutos de fama.');
L('suborno', 'Subornou o Narrador', '🤝', 'Um cafezinho resolve.');
L('dormiu', 'Dormiu Oito Horas Seguidas', '🛌', 'Evento lendário.');
L('parimpar', 'Ganhou no Par ou Ímpar', '✌️', 'Melhor de três. De cinco. De sete.');
L('controle', 'Achou o Controle no Sofá', '📡', 'Estava entre as almofadas o tempo todo.');
L('lencol', 'Dobrou o Lençol de Elástico', '🧺', 'Conhecimento proibido.');
L('tutorial', 'Passou de Fase Sem Ler o Tutorial', '⏭️', 'Apertou todos os botões até dar certo.');

// ---------- ESPECIAIS DO BUTIM ----------
S('francesa', 'loot', 'Sair à Francesa', '🚶', 'No seu combate: todo mundo do seu lado foge sem rolar dado.', 2);
S('sal', 'loot', 'Banho de Sal Grosso', '🧂', 'Cancela uma Praga que te atingir. Ou jogue para limpar seus azares pendentes.', 3);
S('maoboba', 'loot', 'Mão Boba', '🫳', 'Roube um item equipado de outro jogador (fora de combate).', 2);
S('amigo', 'loot', 'Amigo Secreto Forçado', '🎁', 'Troque de mão com outro jogador.', 1);
S('dado', 'loot', 'Dado Viciado', '🎲', 'No seu combate: +2 em todos os dados de fuga do seu lado.', 2);
S('vale', 'loot', 'Vale-Butim', '🎟️', 'No seu turno, fora de combate: compre 2 cartas do Butim.', 2);
S('ima', 'loot', 'Ímã de Geladeira', '🧲', 'Pegue a carta do topo do descarte do Butim.', 2);
S('amarelo', 'loot', 'Cartão Amarelo', '🟨', 'Em qualquer combate: o ajudante é expulso da briga.', 2);

// ---------- montagem ----------
export const CARDS = {};
export const DECK = { door: [], loot: [] };
for (const d of defs) {
  CARDS[d.id] = d;
  for (let i = 1; i <= d.q; i++) DECK[d.d].push(i === 1 ? d.id : d.id + '~' + i);
}
export const UNIQUE = defs.length;
export const C = cid => CARDS[String(cid).split('~')[0]];

export const TYPE = {
  monster: 'Monstro', praga: 'Praga', class: 'Classe', race: 'Raça', mod: 'Modificador',
  item: 'Item', shot: 'Uso único', levelup: 'Suba de nível',
};
export const SLOT = { head: 'Cabeça', body: 'Corpo', feet: 'Pés', hand: 'Mão', acc: 'Acessório' };
const SLOT_LOSS = { head: 'o item da cabeça', body: 'a armadura', feet: 'o calçado', hand: 'o que estiver nas mãos', acc: 'todos os acessórios' };
const sgn = n => (n > 0 ? '+' + n : '' + n);

export function effText(fx) {
  if (!fx || !fx.length) return 'nada acontece';
  return fx.map(([k, n]) => {
    switch (k) {
      case 'lvl': return `perde ${n} ${n > 1 ? 'níveis' : 'nível'}`;
      case 'die': return 'MORRE';
      case 'slot': return 'perde ' + SLOT_LOSS[n];
      case 'best': return 'perde o melhor item';
      case 'hand': return n >= 99 ? 'descarta a mão toda' : `descarta ${n} ${n > 1 ? 'cartas' : 'carta'} da mão`;
      case 'items': return `perde ${n} ${n > 1 ? 'itens aleatórios' : 'item aleatório'}`;
      case 'class': return 'perde a classe';
      case 'race': return 'perde a raça';
      case 'deb': return n.k === 'flee' ? `${sgn(n.b)} para fugir no próximo combate` : `${sgn(n.b)} no próximo combate`;
      case 'giveBest': return 'dá o melhor item ao jogador de menor nível';
      case 'giveNext': return 'entrega um item aleatório ao próximo jogador';
    }
    return '';
  }).join(' e ');
}

// Texto de regra pronto para mostrar na carta.
export function ruleText(d) {
  switch (d.t) {
    case 'monster': {
      const ex = [];
      if (d.und) ex.push('Assombração.');
      if (d.vs) ex.push(`${sgn(d.vs.b)} contra ${CARDS['c_' + d.vs.key].n} (${d.vs.why}).`);
      if (d.fleeMod) ex.push(`${sgn(d.fleeMod)} para fugir dele.`);
      if (d.chill) ex.push(`Não persegue quem é nível ${d.chill} ou menos.`);
      ex.push(`Vexame: ${effText(d.bad)}.`);
      return ex.join(' ');
    }
    case 'praga': return `Quem for atingido ${effText(d.fx)}.`;
    case 'mod': return `${sgn(d.b)} no monstro.${d.tr ? ` ${sgn(d.tr)} tesouro${Math.abs(d.tr) > 1 ? 's' : ''}.` : ''}`;
    case 'item': {
      const ex = [];
      if (d.only) ex.push(`Só para ${CARDS['c_' + d.only].n}.`);
      if (d.flee) ex.push(`${sgn(d.flee)} para fugir.`);
      return ex.join(' ');
    }
    case 'shot': return `Jogue em qualquer combate: ${sgn(d.b)} para os heróis ou para um monstro.`;
    case 'levelup': return 'Suba 1 nível. Não vale para o nível 10.';
    case 'class': case 'race': return d.x;
    default: return d.x;
  }
}
export const flavor = d => (d.t === 'class' || d.t === 'race') ? d.hint : (['monster', 'praga', 'mod', 'item', 'shot', 'levelup'].includes(d.t) ? d.x : '');
