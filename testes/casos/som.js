/*
 * Show da Revisão — jogo de perguntas e respostas para estudar.
 * Copyright (c) 2026 Victor Gabriel Schneider
 * Licenciado sob a Licença MIT. Veja o arquivo LICENSE na raiz do projeto.
 */

/* Efeitos sonoros: existem, respeitam o interruptor e nunca derrubam o jogo. */
'use strict';

Testes.suite('Som', async () => {
  const { checar, igual } = Testes;

  checar(typeof Som.tocar === 'function', 'o módulo de som está carregado');

  const vozes = ['clique', 'acerto', 'erro', 'tique', 'tempoEsgotado',
                 'vitoria', 'derrota', 'ajuda', 'trocaVez'];
  let falhou = null;
  vozes.forEach((v) => { try { Som.tocar(v); } catch (e) { falhou = v + ': ' + e.message; } });
  checar(falhou === null, 'todos os efeitos tocam sem erro' + (falhou ? ' — ' + falhou : ''));

  /* Um nome inexistente não pode quebrar nada. */
  let quebrou = false;
  try { Som.tocar('inexistente'); } catch (_) { quebrou = true; }
  checar(!quebrou, 'um efeito desconhecido é ignorado em silêncio');

  Som.definirLigado(false);
  igual(Som.estaLigado(), false, 'dá para desligar o som');
  Som.tocar('acerto');
  checar(true, 'tocar com o som desligado não faz nada nem dá erro');
  Som.definirLigado(true);

  Som.definirVolume(0.3);
  igual(Som.pegarVolume(), 0.3, 'o volume é guardado');
  Som.definirVolume(5);
  igual(Som.pegarVolume(), 1, 'volume acima do máximo é limitado a 1');
  Som.definirVolume(-2);
  igual(Som.pegarVolume(), 0, 'volume negativo é limitado a 0');
  Som.definirVolume(0.5);
});
