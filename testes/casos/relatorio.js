/*
 * Show da Revisão — jogo de perguntas e respostas para estudar.
 * Copyright (c) 2026 Victor Gabriel Schneider
 * Licenciado sob a Licença MIT. Veja o arquivo LICENSE na raiz do projeto.
 */

/* Relatório de estudo: dados, tela e Markdown. */
'use strict';

Testes.suite('Relatório', async () => {
  const { checar, igual, abrirPack, espera } = Testes;

  Dados.criar('Zeno');
  escolherTamanho(5);
  escolherTempo(Infinity);
  await abrirPack();
  await Testes.jogarPartida((n) => n % 2 === 0);     // alterna acerto e erro

  const d = dadosDoRelatorio();
  checar(!d.revezamento, 'partida sozinho não é marcada como revezamento');
  igual(d.total, jogo.historico.length, 'o total bate com o histórico');
  igual(d.acertos + d.errados.length, d.total, 'acertos e erros somam o total');
  checar(d.temas.length > 0, 'o desempenho por tema é calculado');
  checar(d.maisLenta !== null, 'identifica a pergunta mais demorada');

  const md = gerarRelatorio();
  checar(md.startsWith('# Relatório de estudo'), 'o Markdown começa com o título');
  checar(md.includes('**Tempo total:**'), 'traz o tempo total');
  checar(md.includes('**Tempo médio por pergunta:**'), 'traz o tempo médio');
  checar(md.includes('**Pergunta mais demorada:**'), 'traz a pergunta mais demorada');
  checar(md.includes('**Tempo gasto:**'), 'traz o tempo de cada pergunta');
  checar(md.includes('## Desempenho por tema'), 'traz a tabela por tema');
  checar(md.includes('## Para revisar'), 'traz a seção de revisão');
  checar(/### Pergunta \d+ —/.test(md), 'as perguntas são numeradas pela posição na partida');
  checar(!md.includes('### 1. ') || !md.includes('### 1. '), 'não há numeração reiniciando entre seções');

  /* Painel na tela. */
  abrirRelatorio();
  await espera(120);
  const painel = document.querySelector('#relatorio');
  checar(getComputedStyle(painel).display !== 'none', 'o painel do relatório abre');
  const corpo = document.querySelector('#relatorio-corpo').textContent;
  checar(corpo.includes('Desempenho por tema'), 'o painel traz o desempenho por tema');
  checar(corpo.includes('Tempo total'), 'o painel traz o tempo total');
  fecharRelatorio();
  checar(getComputedStyle(painel).display === 'none', 'o painel fecha de verdade');

  /* O conteúdo do pack não pode injetar marcação na página. */
  const perigoso = validarPack({
    titulo: 'X',
    perguntas: [{
      enunciado: '<img src=x onerror=alert(1)>',
      alternativas: ['<b>a</b>', 'b'], correta: 0,
      justificativa: '<script>alert(2)<\/script>'
    }]
  }, 't');
  const html = renderizar(perigoso.perguntas[0].enunciado);
  checar(!html.includes('<img'), 'o HTML do pack é escapado, não interpretado');
  checar(html.includes('&lt;img'), 'a marcação aparece como texto');
});
