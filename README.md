# Masmorra da Trairagem

Jogo de cartas de humor para 2 a 6 amigos, cada um no seu celular. Sem cadastro: quem cria a sala manda o link ou o código.

- `index.html`, `style.css`, `ui.js`: interface
- `cards.js`: as 251 cartas; `art.json`: uma ilustração vetorial por carta
- `engine.js`: regras e bots; `events.js`: eventos das rodadas
- `gfx.js`: personagens, porta, baú, cenário e ícones; `sfx.js`: sons sintetizados
- `net.js`, `platform.js`, `mqttdb.js`: salas online. O estado da sala trafega por um broker MQTT público e gratuito (HiveMQ; reserva: EMQX), sem garantia de disponibilidade. Não envie nada sensível: quem souber o código da sala consegue ler as mensagens.
- `mqtt.min.js`: biblioteca MQTT.js (licença MIT, ver `mqtt.LICENSE.md`)

Este ramo (`masmorra-site`) é independente do restante do repositório.

Os arquivos do jogo ficam numa pasta por versão (`v5/`, por exemplo), e o `index.html` aponta para a atual. Assim o cache do serviço que abre o site nunca mistura arquivos de versões diferentes.
