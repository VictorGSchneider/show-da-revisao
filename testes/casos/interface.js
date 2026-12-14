/*
 * Show da Revisão — jogo de perguntas e respostas para estudar.
 * Copyright (c) 2026 Victor Gabriel Schneider
 * Licenciado sob a Licença MIT. Veja o arquivo LICENSE na raiz do projeto.
 */

/* Telas, painéis e os botões que já quebraram antes. */
'use strict';

Testes.suite('Interface', async () => {
  const { checar, igual, abrirPack, espera } = Testes;

  /* Visibilidade real, não o atributo: `hidden` já foi vencido por
     `display: flex` das classes e os painéis ficaram presos na tela. */
  const visivel = (sel) => {
    const e = document.querySelector(sel);
    if (!e) return false;
    const r = e.getBoundingClientRect();
    return getComputedStyle(e).display !== 'none' && r.width > 0 && r.height > 0;
  };
  const tela = () => [...document.querySelectorAll('.tela')]
    .find((t) => t.classList.contains('ativa')).id;

  checar(!visivel('#retomar-partida'), 'sem partida, o aviso de retomada não aparece');
  checar(!visivel('#config'), 'o painel de ajustes começa fechado');
  checar(!visivel('#relatorio'), 'o painel de relatório começa fechado');

  /* Ajustes abrem e fecham. */
  abrirConfig();
  await espera(80);
  checar(visivel('#config'), 'os ajustes abrem');
  fecharConfig();
  await espera(60);
  checar(!visivel('#config'), 'os ajustes fecham');

  /* Suspender, continuar e começar nova. */
  Dados.criar('Zeno');
  escolherTamanho(10);
  escolherTempo(Infinity);
  await abrirPack();

  const p0 = jogo.perguntas[0];
  jogo.liberadoEm = 0;
  document.querySelector(`.alternativa[data-posicao="${jogo.ordemAtual.indexOf(p0.correta)}"]`).click();
  await espera(40);
  document.querySelector('#btn-continuar').click();
  await espera(40);

  document.querySelector('#btn-sair').click();
  await espera(150);
  igual(tela(), 'tela-menu', 'o botão Menu leva ao menu');
  checar(visivel('#retomar-partida'), 'o aviso de partida em andamento aparece');
  checar(document.querySelector('#retomada-detalhe').textContent.includes('pergunta 2'),
    'o aviso diz em que pergunta parou');

  document.querySelector('#btn-continuar-partida').click();
  await espera(200);
  igual(tela(), 'tela-jogo', 'Continuar partida volta para o jogo');
  checar(!visivel('#pausa'), 'Continuar não deixa a pessoa presa na tela de pausa');
  igual(jogo.historico.length, 1, 'o progresso é preservado ao continuar');

  document.querySelector('#btn-sair').click();
  await espera(120);
  document.querySelector('#btn-descartar-partida').click();
  await espera(200);
  igual(tela(), 'tela-jogo', 'Começar nova inicia uma partida de verdade');
  igual(jogo.indice, 0, 'a partida nova começa do zero');
  igual(jogo.historico.length, 0, 'a partida nova não herda o histórico');

  /* Abrir um assunto com partida interrompida leva ao aviso do menu,
     sem caixa de diálogo do navegador. */
  document.querySelector('#btn-sair').click();
  await espera(120);
  descartarPartida();
  await abrirPack();
  igual(tela(), 'tela-menu', 'assunto com partida interrompida volta ao menu, sem diálogo');
  checar(visivel('#retomar-partida'), 'o aviso de retomada é quem oferece continuar');
  document.querySelector('#btn-descartar-partida').click();
  await espera(200);

  /* Atalhos de teclado. */
  const disparar = (key) => document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  jogo.liberadoEm = 0;
  disparar('1');
  await espera(60);
  checar(jogo.respondida, 'as teclas 1-4 respondem');
  disparar('Enter');
  await espera(60);
  checar(jogo.indice === 1 || tela() === 'tela-fim', 'Enter avança depois de responder');

  /* Partida nova, para o Esc ser testado sempre no mesmo estado. */
  descartarPartida();
  escolherTamanho(10);
  await abrirPack();
  igual(tela(), 'tela-jogo', 'partida em andamento para testar o Esc');

  disparar('Escape');
  await espera(80);
  checar(jogo.pausado === true, 'Esc pausa a partida');
  checar(visivel('#pausa'), 'Esc mostra o overlay de pausa');

  disparar('Escape');
  await espera(80);
  checar(jogo.pausado === false, 'Esc de novo retoma a partida');
  checar(!visivel('#pausa'), 'o overlay some ao retomar pelo teclado');
});
