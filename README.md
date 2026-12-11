# H4YZ1N AirServer Xbox — controle do Edge do Xbox pelo iPhone 14

Controla o Edge do Xbox One S pelo Safari do iPhone 14, tipo AirServer. Sem GitHub, só local.

## Como funciona

- **Xbox (receptor):** `H4YZ1N-AirServer-Xbox.user.js` — fica online com o ID `h4yz1n-xbox-ones` e espera comandos.
- **iPhone (controle):** `H4YZ1N-AirServer-iPhone.user.js` — painel no Safari com botões que mandam comandos pro Xbox.
- Ligação via PeerJS (servidor público gratuito, sem chave, sem conta). Os dois precisam de internet. Não usa xCloud e não usa Device Portal.

## Instalar no Xbox One S (Edge)

1. No Edge do Xbox, instala o Tampermonkey.
2. Abre o arquivo `H4YZ1N-AirServer-Xbox.user.js` e instala o userscript.
3. Abre qualquer página no Edge. No canto superior esquerdo aparece `📡 H4YZ1N AIRSERVER XBOX — online • ID: h4yz1n-xbox-ones`.

## Instalar no iPhone 14 (Safari)

1. No Safari, instala o app Userscripts (ou Tampermonkey).
2. Instala o arquivo `H4YZ1N-AirServer-iPhone.user.js`.
3. Abre qualquer página no Safari. No canto inferior direito aparece o painel `📱 CONTROLE DO XBOX`.

## Loader injetável pro Xbox (URL do GitHub)

Cola na barra de endereço do Edge do Xbox (precisa digitar `javascript:` na mão, o Edge apaga ao colar):

```js
javascript:(function(){localStorage.setItem('h4yz1n_airserver_on',Date.now());if(location.hash.indexOf('h4yz1n-airserver-on')===-1)location.hash='h4yz1n-airserver-on';fetch('https://raw.githubusercontent.com/Haypper/H4YZ1N-AirServer-Xbox/main/H4YZ1N-AirServer-Xbox.user.js').then(r=>r.text()).then(t=>{var s=document.createElement('script');s.textContent=t;document.documentElement.appendChild(s);});})();
```

> Pra ficar aberto em TODAS as páginas, instala o userscript uma vez no Tampermonkey do Edge do Xbox. Aí o loader só ativa, e o script roda sozinho em cada página nova. Quando fechar o navegador por mais de 2 minutos, ele desliga sozinho até tu executar o loader outra vez. Sem Tampermonkey, o loader só vale pra página atual — é trava de segurança do navegador, nenhum javascript: sobrevive à troca de página sozinho.

Repo: https://github.com/Haypper/H4YZ1N-AirServer-Xbox

## Loader antigo, sem GitHub

Se não quiser usar o GitHub, o loader direto com PeerJS embutido era:

```js
javascript:(function(){var s=document.createElement('script');s.src='https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';s.onload=function(){var p=new Peer('h4yz1n-xbox-ones');p.on('open',function(){alert('AirServer Xbox online: h4yz1n-xbox-ones')});p.on('connection',function(c){c.on('data',function(m){if(m.type==='navigate')location.href=m.url;if(m.type==='reload')location.reload();if(m.type==='back')history.back();if(m.type==='forward')history.forward();if(m.type==='scroll')window.scrollBy(0,m.dy||300);if(m.type==='scrollTop')window.scrollTo(0,0);if(m.type==='click'&&m.selector){var t=document.querySelector(m.selector);if(t)t.click()}})});};document.head.appendChild(s);})();
```

## O que o iPhone controla no Xbox

- Abrir URL no Edge do Xbox
- Recarregar, Voltar, Avançar
- Rolar pra cima / pra baixo, ir pro topo
- Clicar num elemento pelo seletor (ex: `button`)

## Limites honestos

- Não liga o Xbox desligado, não controla jogo rodando, não mexe no sistema do Xbox — só controla a página aberta no Edge.
- O ID `h4yz1n-xbox-ones` é fixo e público no PeerJS: qualquer pessoa que saiba o ID pode mandar comandos. Não usa em rede pública.
- Se o Xbox ou o iPhone perder a internet, a conexão cai. Toca em "Conectar de novo" no iPhone.
