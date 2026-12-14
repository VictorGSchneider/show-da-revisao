/*
 * Show da Revisão — jogo de perguntas e respostas para estudar.
 * Copyright (c) 2026 Victor Gabriel Schneider
 * Licenciado sob a Licença MIT. Veja o arquivo LICENSE na raiz do projeto.
 */

/* Partida com várias pessoas no mesmo aparelho. */
'use strict';

Testes.suite('Revezamento', async () => {
  const { checar, igual, abrirPack, espera } = Testes;

  Dados.criar('Zeno');
  Dados.criar('Ana');
  participantes = Dados.todos().map((p) => p.id);
  modoJogo = 'revezamento';
  escolherTamanho(5);
  escolherTempo(Infinity);
  atualizarMenu();
  await abrirPack();

  igual(jogo.modo, 'revezamento', 'a partida entra no modo revezamento');
  igual(jogo.jogadores.length, 2, 'dois jogadores no placar');
  const visivel = (s) => getComputedStyle(document.querySelector(s)).display !== 'none';
  checar(visivel('#placar'), 'o placar aparece durante a partida');

  /* A vez alterna e ninguém é eliminado ao errar. */
  const vezes = [];
  for (let n = 0; n < 5; n++) {
    vezes.push(jogadorDaVez().apelido);
    const p = jogo.perguntas[jogo.indice];
    const pos = (n % 2 === 0)
      ? jogo.ordemAtual.indexOf(p.correta)
      : jogo.ordemAtual.findIndex((o) => o !== p.correta);
    jogo.liberadoEm = 0;
    document.querySelector(`.alternativa[data-posicao="${pos}"]`).click();
    await espera(40);
    document.querySelector('#btn-continuar').click();
    await espera(40);
  }
  igual(vezes, ['Zeno', 'Ana', 'Zeno', 'Ana', 'Zeno'], 'a vez alterna entre os jogadores');
  checar(document.querySelector('#tela-fim').classList.contains('ativa'),
    'a partida vai até o fim mesmo com erros: ninguém é eliminado');
  checar(/venceu|Empate/.test(document.querySelector('#fim-titulo').textContent),
    'o título anuncia o vencedor: ' + document.querySelector('#fim-titulo').textContent);
  checar(document.querySelector('#fim-placar').textContent.includes('Placar da partida'),
    'o placar final aparece');

  /* Cada um recebe suas próprias estatísticas. */
  const zeno = Dados.todos().find((p) => p.apelido === 'Zeno');
  const ana = Dados.todos().find((p) => p.apelido === 'Ana');
  igual(zeno.estatisticas.partidas, 1, 'Zeno recebeu a partida no histórico');
  igual(ana.estatisticas.partidas, 1, 'Ana recebeu a partida no histórico');
  igual(zeno.estatisticas.perguntas, 3, 'Zeno contabiliza só as perguntas dele');
  igual(ana.estatisticas.perguntas, 2, 'Ana contabiliza só as perguntas dela');
  igual(zeno.estatisticas.acertos, 3, 'os acertos do Zeno não contam para a Ana');
  igual(ana.estatisticas.acertos, 0, 'os erros da Ana não contam para o Zeno');

  /* O relatório precisa separar as pessoas. */
  const d = dadosDoRelatorio();
  checar(d.revezamento, 'o relatório sabe que foi revezamento');
  igual(d.jogadores.length, 2, 'o relatório traz um bloco por jogador');
  const bloco = (nome) => d.jogadores.find((j) => j.apelido === nome);
  igual(bloco('Zeno').total, 3, 'o bloco do Zeno tem as perguntas dele');
  igual(bloco('Ana').total, 2, 'o bloco da Ana tem as perguntas dela');
  igual(bloco('Ana').acertos, 0, 'os acertos não vazam entre jogadores');

  const md = gerarRelatorio();
  checar(md.includes('## Placar'), 'o Markdown traz o placar');
  checar(md.includes('## Zeno —') && md.includes('## Ana —'), 'o Markdown tem uma seção por jogador');
  checar(md.includes('**Respondida por:**'), 'cada pergunta diz quem respondeu');

  montarRelatorioNaTela();
  const texto = document.querySelector('#relatorio-corpo').textContent;
  checar(texto.includes('Placar'), 'o relatório na tela traz o placar');
  checar(texto.includes('Zeno —') && texto.includes('Ana —'), 'o relatório na tela separa por jogador');
});
