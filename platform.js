// Plataforma: site aberto. Salas num broker MQTT público; ninguém precisa de conta.
import { openBroker } from './mqttdb.js';

// O primeiro é o padrão; o segundo é reserva (salas criadas nele ganham um "2" no fim do código).
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
// Só para testes locais: ?broker=ws://localhost:PORTA troca o servidor (aceita apenas localhost).
const dev = new URLSearchParams(location.search).get('broker');
if (dev && /^ws:\/\/(localhost|127\.0\.0\.1):\d+(\/|$)/.test(dev)) BROKERS[0] = dev;
const conns = {};
let last = null;
const conn = i => conns[i] || (conns[i] = openBroker(window.mqtt, BROKERS[i]).then(db => (last = db), e => { delete conns[i]; throw e; }));

export const platform = {
  ready: true, online: true, pid: null,
  hintOn: 'Crie uma sala e mande o link ou o código para os amigos. Ninguém precisa de conta.',
  hintOff: 'Multiplayer indisponível agora. O treino contra bots funciona.',
  lobbyHint: 'Mande o link ou o código. Quem recebe só precisa abrir no navegador do celular.',
  denied: 'Não deu para criar a sala agora. Confira a internet e tente de novo.',
  noPlay: 'Não consegui te colocar na sala. Confira a internet e entre de novo com o código.',
  connFail: 'Não consegui conectar ao servidor das salas. Confira a internet e tente de novo.',
  async init() {},
  async net(code) {
    if (code) return { db: await conn(code.length === 5 && code.endsWith('2') ? 1 : 0), room: null };
    try { return { db: await conn(0), room: null }; }
    catch (e) { const db = await conn(1); return { db: Object.assign(Object.create(db), { suffix: '2' }), room: null }; }
  },
  link: code => location.origin + location.pathname + '#sala-' + code,
  down: () => !!last && last.down(),
};
