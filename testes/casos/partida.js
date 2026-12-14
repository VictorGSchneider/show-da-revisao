/*
 * Show da Revisão — jogo de perguntas e respostas para estudar.
 * Copyright (c) 2026 Victor Gabriel Schneider
 * Licenciado sob a Licença MIT. Veja o arquivo LICENSE na raiz do projeto.
 */

/* Sorteio, escada de prêmios, exibição e ajudas. */
'use strict';

Testes.suite('Partida', async () => {
  const { checar, igual, abrirPack, espera } = Testes;

  escolherTempo(Infinity);
  escolherTamanho(15);
  await abrirPack();

  checar(document.querySelector('#tela-jogo').classList.contains('ativa'), 'clicar no assunto inicia a partida');
  igual(jogo.perguntas.length, 15, 'a partida tem o tamanho escolhido');
  igual(document.querySelectorAll('.alternativa').length, 4, 'quatro alternativas na tela');
  igual(document.querySelectorAll('#escada li').length, 15, 'a escada tem um degrau por pergunta');

  const difs = jogo.perguntas.map((p) => p.dificuldade);
  checar(difs.every((d, i) => i === 0 || d >= difs[i - 1]), 'a dificuldade nunca cai ao longo da partida');
  checar(new Set(jogo.perguntas).size === jogo.perguntas.length, 'nenhuma pergunta se repete');
  igual(jogo.portos, [4, 9], 'portos seguros nas perguntas 5 e 10');

  const pr = jogo.premios;
  checar(pr.every((v, i) => i === 0 || v > pr[i - 1]), 'a escada é sempre crescente');
  igual(pr[pr.length - 1], 1000000, 'o último degrau é o prêmio máximo');

  /* Tamanhos diferentes, inclusive acima da escada canônica. */
  for (const n of [5, 10, 20, 25]) {
    escolherTamanho(n);
    iniciarPartida();
    await espera(60);
    igual(jogo.perguntas.length, n, `tamanho ${n}: a partida tem ${n} perguntas`);
    const p = jogo.premios;
    checar(p.every((v, i) => i === 0 || v > p[i - 1]) && p[p.length - 1] === 1000000,
      `tamanho ${n}: escada crescente até o prêmio máximo`);
  }

  escolherTamanho(Infinity);
  iniciarPartida();
  await espera(120);
  checar(jogo.perguntas.length === pack.perguntas.length,
    `"Todas" usa o pack inteiro (${jogo.perguntas.length})`);

  /* Embaralhamento: a mesma pergunta não cai sempre na mesma posição. */
  escolherTamanho(5);
  iniciarPartida();
  await espera(60);
  const alvo = jogo.perguntas[0];
  const posicoes = new Set();
  for (let i = 0; i < 12; i++) {
    jogo.perguntas[jogo.indice] = alvo;
    mostrarPergunta();
    await espera(15);
    posicoes.add(jogo.ordemAtual.indexOf(alvo.correta));
  }
  checar(posicoes.size > 1, `as alternativas embaralham (a correta caiu em ${posicoes.size} posições)`);

  /* Ajudas. */
  iniciarPartida();
  await espera(60);
  document.querySelector('.ajuda[data-ajuda="cartas"]').click();
  await espera(30);
  igual(document.querySelectorAll('.alternativa.eliminada').length, 2, '50:50 elimina duas alternativas');
  igual(document.querySelectorAll('.alternativa.eliminada.certa').length, 0, '50:50 nunca elimina a correta');

  document.querySelector('.ajuda[data-ajuda="plateia"]').click();
  await espera(30);
  checar(document.querySelectorAll('.plateia-rotulo').length > 0, 'a plateia mostra percentuais');

  const antes = jogo.perguntas[jogo.indice].enunciado;
  document.querySelector('.ajuda[data-ajuda="pular"]').click();
  await espera(30);
  checar(jogo.perguntas[jogo.indice].enunciado !== antes, 'pular troca a pergunta');
  checar([...document.querySelectorAll('.ajuda[data-ajuda]')].every((b) => b.disabled),
    'cada ajuda só pode ser usada uma vez');

  /* Porto seguro: com 15 perguntas, errar a 7ª deve garantir o porto da 5ª. */
  escolherTamanho(15);
  iniciarPartida();
  await espera(60);
  await Testes.jogarPartida((n) => n < 6);     // acerta 6, erra a 7ª
  checar(document.querySelector('#tela-fim').classList.contains('ativa'), 'errar encerra a partida no modo sozinho');
  checar(document.querySelector('#fim-premio').textContent.includes('10.000'),
    'errar depois do primeiro porto garante R$ 10.000: ' + document.querySelector('#fim-premio').textContent);
});
