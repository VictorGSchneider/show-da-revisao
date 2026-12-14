/*
 * Show da Revisão — jogo de perguntas e respostas para estudar.
 * Copyright (c) 2026 Victor Gabriel Schneider
 * Licenciado sob a Licença MIT. Veja o arquivo LICENSE na raiz do projeto.
 */

/* ===========================================================
   Show da Revisão — testes
   Rodam no navegador, sobre o jogo de verdade: abra
   testes/index.html com o servidor do jogar.sh.
   Sem dependências e sem ferramenta de build.
   =========================================================== */

'use strict';

const Testes = (() => {
  const resultados = [];
  let grupoAtual = '';

  const espera = (ms) => new Promise((r) => setTimeout(r, ms));

  function grupo(nome) { grupoAtual = nome; }

  function checar(condicao, descricao) {
    resultados.push({ grupo: grupoAtual, ok: Boolean(condicao), descricao });
  }

  function igual(obtido, esperado, descricao) {
    const ok = JSON.stringify(obtido) === JSON.stringify(esperado);
    resultados.push({
      grupo: grupoAtual,
      ok,
      descricao: ok ? descricao : `${descricao} — esperado ${JSON.stringify(esperado)}, veio ${JSON.stringify(obtido)}`
    });
  }

  /* Leva a partida até o fim respondendo conforme o gabarito.
     `acertar` recebe o número da pergunta e diz se deve acertar. */
  async function jogarPartida(acertar = () => true) {
    let n = 0;
    while (document.querySelector('#tela-jogo').classList.contains('ativa') && n < 200) {
      const p = jogo.perguntas[jogo.indice];
      const pos = acertar(n)
        ? jogo.ordemAtual.indexOf(p.correta)
        : jogo.ordemAtual.findIndex((o) => o !== p.correta);
      jogo.liberadoEm = 0;
      document.querySelector(`.alternativa[data-posicao="${pos}"]`).click();
      await espera(25);
      const btn = document.querySelector('#btn-continuar');
      if (!btn) break;
      btn.click();
      await espera(25);
      n++;
    }
    return n;
  }

  function limpar() {
    try { localStorage.clear(); } catch (_) { /* ignora */ }
    Dados.carregar();
    descartarPartida();
    participantes = [];
    modoJogo = 'solo';
    document.querySelectorAll('.chuva').forEach((c) => c.remove());
  }

  async function abrirPack() {
    document.querySelector('.card-pack').click();
    await espera(500);
  }

  function relatar() {
    const falhas = resultados.filter((r) => !r.ok);
    const linhas = [];
    let ultimo = null;
    resultados.forEach((r) => {
      if (r.grupo !== ultimo) { linhas.push(''); linhas.push('## ' + r.grupo); ultimo = r.grupo; }
      linhas.push(`${r.ok ? 'OK  ' : 'FALHA'} ${r.descricao}`);
    });
    linhas.push('');
    linhas.push(`${resultados.length - falhas.length} de ${resultados.length} passaram.`);
    return { texto: linhas.join('\n').trim(), falhas: falhas.length, total: resultados.length };
  }

  /* ---------- registro e execução das suítes ---------- */

  const suites = [];

  /* Cada arquivo em casos/ chama isto uma vez. */
  function suite(nome, fn) { suites.push({ nome, fn }); }

  async function rodarTudo(aoProgredir) {
    for (const s of suites) {
      grupo(s.nome);
      if (aoProgredir) aoProgredir(s.nome);
      try {
        limpar();
        await s.fn();
      } catch (erro) {
        resultados.push({
          grupo: s.nome,
          ok: false,
          descricao: `exceção: ${erro.message} @ ${(erro.stack || '').split('\n')[1] || '?'}`
        });
      }
    }
    limpar();
    return relatar();
  }

  return {
    espera, grupo, checar, igual, jogarPartida, limpar, abrirPack,
    relatar, resultados, suite, rodarTudo,
    quantasSuites: () => suites.length
  };
})();
