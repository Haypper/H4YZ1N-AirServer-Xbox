# H4YZ1N AirConnect — tela do iPhone no Edge do Xbox

Dois userscripts via PeerJS (grátis, sem chave):

- **Xbox (AirServer Screen)**: receptor em tela cheia no Edge do Xbox One S.
- **iPhone (AirConnect)**: painel no Safari que envia câmera, vídeo, foto ou tela.

## Limite honesto do iOS

O Safari do iPhone **não libera capturar a tela toda do iOS** numa página web
(`getDisplayMedia` não existe no Safari do iPhone). Por isso o AirConnect envia:

- 📷 Câmera (frontal/traseira, com áudio se liberado)
- 🎬 Vídeo da galeria (se o Safari suportar `captureStream`)
- 🖼️ Foto da galeria
- 🖥️ Tela, só onde o navegador permitir (PC/iPad em alguns casos)

Espelhar a tela inteira do iPhone de verdade só com AirPlay nativo da Apple,
que o Edge do Xbox não recebe.

## Xbox — injetar no Edge

Digita o `javascript:` na mão (o Edge apaga ao colar):

```js
javascript:(function(){fetch('https://raw.githubusercontent.com/Haypper/H4YZ1N-AirServer-Xbox/main/H4YZ1N-AirServer-Screen-Xbox.user.js').then(r=>r.text()).then(t=>{var s=document.createElement('script');s.textContent=t;document.documentElement.appendChild(s);});})();
```

Abre a tela preta esperando o iPhone, ID `h4yz1n-xbox-screen`.
Botões: Reconectar, Tela cheia, Fechar. Vale só pra página atual;
trocou de página, injeta de novo.

## iPhone — userscript no Safari

Instala no app Userscripts a partir do raw:

https://raw.githubusercontent.com/Haypper/H4YZ1N-AirServer-Xbox/main/H4YZ1N-AirConnect-iPhone.user.js

Abre qualquer página HTTPS no Safari, aparece o painel
📱 H4YZ1N AIRCONNECT → XBOX. Escolhe câmera/vídeo/foto e aparece no Xbox.
Desinstala versão antiga antes, senão duplica o painel.

## Ordem de uso

1. Xbox: injeta o loader, espera "online, esperando iPhone".
2. iPhone: abre o Safari, painel conecta sozinho.
3. Toca em Câmera/Vídeo/Foto. No Xbox toca em Tela cheia.
