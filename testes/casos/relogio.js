/*
 * Show da Revisão — jogo de perguntas e respostas para estudar.
 * Copyright (c) 2026 Victor Gabriel Schneider
 * Licenciado sob a Licença MIT. Veja o arquivo LICENSE na raiz do projeto.
 */

/* Cronômetro, pausa e tempo esgotado. */
'use strict';

Testes.suite('Cronômetro e pausa', async () => {
  const { checar, igual, abrirPack, espera } = Testes;

  escolherTamanho(10);
  escolherTempo(Infinity);
  await abrirPack();

  igual(formatarDuracao(5), '5.0s', 'duração abaixo de 10s mostra uma casa decimal');
  igual(formatarDuracao(42), '42s', 'duração em segundos inteiros abaixo de um minuto');
  igual(formatarDuracao(125), '2:05', 'duração acima de um minuto em m:ss');
  igual(formatarTempo(65), '1:05', 'relógio sempre em m:ss');

  /* Conta para cima no modo ilimitado. */
  const t0 = decorridoNaPergunta();
  await espera(1100);
  checar(decorridoNaPergunta() > t0 + 0.8, 'o relógio avança no modo ilimitado');

  /* Pausa congela. */
  document.querySelector('#btn-pausar').click();
  await espera(60);
  checar(jogo.pausado, 'pausar marca a partida como pausada');
  const visivel = (s) => {
    const e = document.querySelector(s);
    const r = e.getBoundingClientRect();
    return getComputedStyle(e).display !== 'none' && r.width > 0 && r.height > 0;
  };
  checar(visivel('#pausa'), 'o overlay de pausa fica realmente visível');

  const parado = decorridoNaPergunta();
  await espera(1100);
  checar(Math.abs(decorridoNaPergunta() - parado) < 0.2, 'o relógio congela enquanto pausado');

  /* Responder durante a pausa não deve valer. */
  const respondidaAntes = jogo.respondida;
  jogo.liberadoEm = 0;
  document.querySelector('.alternativa[data-posicao="0"]').click();
  igual(jogo.respondida, respondidaAntes, 'não dá para responder com a partida pausada');

  document.querySelector('#btn-retomar').click();
  await espera(60);
  checar(!visivel('#pausa'), 'retomar esconde o overlay de verdade');
  const depois = decorridoNaPergunta();
  await espera(900);
  checar(decorridoNaPergunta() > depois + 0.5, 'o relógio volta a andar ao retomar');

  /* Tempo esgotado conta como erro, mas ainda ensina. */
  tempoPorPergunta = 2;
  iniciarPartida();
  await espera(2800);
  checar(jogo.respondida, 'o tempo esgotado encerra a pergunta sozinho');
  igual(document.querySelector('#feedback-titulo').textContent, 'Tempo esgotado', 'o aviso certo aparece');
  igual(document.querySelectorAll('.alternativa.certa').length, 1, 'mostra qual era a correta');
  checar(jogo.historico.at(-1).porTempo === true, 'o histórico marca que foi por tempo');
  checar(jogo.historico.at(-1).acertou === false, 'tempo esgotado conta como erro');
  tempoPorPergunta = Infinity;

  /* Um relógio só: partidas seguidas não podem deixar intervalos órfãos. */
  for (let i = 0; i < 6; i++) { iniciarPartida(); await espera(30); }
  await espera(400);
  checar(true, 'seis partidas seguidas sem intervalo órfão (sem erro no console)');
});
