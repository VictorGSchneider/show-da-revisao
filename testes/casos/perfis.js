/*
 * Show da Revisão — jogo de perguntas e respostas para estudar.
 * Copyright (c) 2026 Victor Gabriel Schneider
 * Licenciado sob a Licença MIT. Veja o arquivo LICENSE na raiz do projeto.
 */

/* Jogadores, estatísticas e o interruptor de salvar. */
'use strict';

Testes.suite('Perfis e progresso', async () => {
  const { checar, igual, abrirPack, espera } = Testes;

  igual(Dados.todos().length, 0, 'começa sem nenhum jogador');

  Dados.criar('Zeno');
  Dados.criar('Ana');
  atualizarMenu();
  igual(Dados.todos().length, 2, 'dois jogadores criados');
  igual(Dados.atual().apelido, 'Ana', 'o último criado vira o atual');

  const zeno = Dados.todos().find((p) => p.apelido === 'Zeno');
  Dados.selecionar(zeno.id);
  igual(Dados.atual().apelido, 'Zeno', 'dá para trocar de jogador');

  Dados.renomear(zeno.id, 'Zeno G.');
  igual(Dados.atual().apelido, 'Zeno G.', 'dá para renomear');
  Dados.renomear(zeno.id, 'Zeno');

  /* Uma partida precisa alimentar as estatísticas. */
  escolherTamanho(5);
  escolherTempo(Infinity);
  await abrirPack();
  await Testes.jogarPartida((n) => n !== 1);      // erra a segunda

  const z = Dados.porId(zeno.id);
  igual(z.estatisticas.partidas, 1, 'a partida entra nas estatísticas');
  checar(z.estatisticas.perguntas > 0, 'as perguntas respondidas são contadas');
  checar(z.erradas.length >= 1, `a pergunta errada vai para a lista de revisão (${z.erradas.length})`);
  checar(Object.keys(z.estatisticas.porTema).length > 0, 'o desempenho por tema é guardado');

  /* Sobrevive a uma recarga dos dados. */
  const antes = JSON.stringify(Dados.todos().map((p) => [p.apelido, p.estatisticas.partidas]));
  Dados.carregar();
  igual(JSON.stringify(Dados.todos().map((p) => [p.apelido, p.estatisticas.partidas])), antes,
    'os perfis sobrevivem a uma recarga');

  /* Partida interrompida. */
  iniciarPartida();
  await espera(80);
  const p0 = jogo.perguntas[0];
  jogo.liberadoEm = 0;
  document.querySelector(`.alternativa[data-posicao="${jogo.ordemAtual.indexOf(p0.correta)}"]`).click();
  await espera(40);
  document.querySelector('#btn-continuar').click();
  await espera(40);
  document.querySelector('#btn-sair').click();
  await espera(120);

  const salva = Dados.pegarPartidaSalva(Dados.atual().id);
  checar(salva && salva.indice === 1, 'sair pelo Menu guarda a partida onde parou');
  descartarPartida();
  checar(restaurarPartidaSalva(), 'a partida guardada é restaurada');
  igual(jogo.indice, 1, 'retoma na pergunta certa');
  igual(jogo.historico.length, 1, 'retoma com o histórico');

  /* Apagar só o histórico mantém a pessoa. */
  const id = Dados.atual().id;
  Dados.apagarEstatisticas(id);
  igual(Dados.porId(id).estatisticas.partidas, 0, 'apagar histórico zera as estatísticas');
  checar(Dados.porId(id) !== null, 'apagar histórico não remove o jogador');

  /* O interruptor de salvar. */
  Dados.definir('salvar', false);
  igual(Dados.todos().length, 0, 'desligar o salvamento apaga os jogadores');
  Dados.carregar();
  igual(Dados.todos().length, 0, 'e eles não voltam numa recarga');

  Dados.definir('salvar', true);
  Dados.criar('Novo');
  Dados.carregar();
  igual(Dados.todos().length, 1, 'religando o salvamento, os novos dados persistem');

  Dados.apagarTudo();
  igual(Dados.todos().length, 0, 'apagar tudo limpa os jogadores');
  checar(Dados.pegarConfig().salvar === true, 'apagar tudo preserva as preferências de som e salvamento');
});
