/*
 * Show da Revisão — jogo de perguntas e respostas para estudar.
 * Copyright (c) 2026 Victor Gabriel Schneider
 * Licenciado sob a Licença MIT. Veja o arquivo LICENSE na raiz do projeto.
 */

/* ===========================================================
   Show da Revisão — relatório de estudo
   Uma única fonte de dados alimenta as duas saídas: o painel na
   tela e o arquivo Markdown.
   =========================================================== */

'use strict';

/* ---------- relatório em Markdown ---------- */

function textoResultado() {
  const r = jogo.resultado || {};
  return `${r.titulo || 'Partida encerrada'} — ${formatarPremio(r.valor || 0)}`;
}

/* Reúne tudo que o relatório precisa. O Markdown e a tela saem daqui, então
   as duas versões nunca divergem. */
function dadosDoRelatorio() {
  const agora = new Date();
  const total = jogo.historico.length;
  const acertos = jogo.historico.filter((h) => h.acertou).length;
  const tempos = jogo.historico.map((h) => h.segundos || 0);

  const porTema = new Map();
  jogo.historico.forEach((h) => {
    const k = h.pergunta.tema;
    if (!porTema.has(k)) porTema.set(k, { certos: 0, total: 0 });
    const r = porTema.get(k);
    r.total += 1;
    if (h.acertou) r.certos += 1;
  });

  /* No revezamento cada pessoa responde só uma parte das perguntas, então
     somar tudo junto não diz nada sobre ninguém. Aqui o histórico é separado
     por jogador, e o relatório mostra um bloco para cada. */
  const porJogador = (jogo.modo === 'revezamento' && jogo.jogadores)
    ? jogo.jogadores.map((j) => {
        const dele = jogo.historico.filter((h) => h.jogador === j.apelido);
        const certos = dele.filter((h) => h.acertou).length;
        const temas = new Map();
        dele.forEach((h) => {
          const k = h.pergunta.tema;
          if (!temas.has(k)) temas.set(k, { certos: 0, total: 0 });
          const r = temas.get(k);
          r.total += 1;
          if (h.acertou) r.certos += 1;
        });
        return {
          apelido: j.apelido,
          premio: j.premio,
          total: dele.length,
          acertos: certos,
          percentual: dele.length ? Math.round((certos / dele.length) * 100) : 0,
          tempo: dele.reduce((s, h) => s + (h.segundos || 0), 0),
          temas: [...temas.entries()]
            .map(([tema, r]) => ({ tema, ...r, pct: Math.round((r.certos / r.total) * 100) }))
            .sort((a, b) => a.pct - b.pct),
          errados: dele.filter((h) => !h.acertou),
          certos: dele.filter((h) => h.acertou)
        };
      }).sort((a, b) => b.premio - a.premio)
    : null;

  return {
    revezamento: Boolean(porJogador),
    jogadores: porJogador,
    data: agora.toLocaleDateString('pt-BR'),
    hora: agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    total,
    acertos,
    percentual: total ? Math.round((acertos / total) * 100) : 0,
    resultado: textoResultado(),
    tempoTotal: jogo.tempoTotal,
    tempoMedio: total ? jogo.tempoTotal / total : 0,
    maisLenta: total ? jogo.historico[tempos.indexOf(Math.max(...tempos))] : null,
    limite: tempoPorPergunta === Infinity ? 'ilimitado' : tempoPorPergunta + 's',
    temas: [...porTema.entries()]
      .map(([tema, r]) => ({ tema, ...r, pct: Math.round((r.certos / r.total) * 100) }))
      .sort((a, b) => a.pct - b.pct),
    errados: jogo.historico.filter((h) => !h.acertou),
    certos: jogo.historico.filter((h) => h.acertou)
  };
}

function gerarRelatorio() {
  const d = dadosDoRelatorio();
  const l = [];

  l.push(`# Relatório de estudo — ${pack.titulo}`);
  l.push('');
  if (pack.materia) l.push(`**Assunto:** ${pack.materia}  `);
  l.push(`**Data:** ${d.data} às ${d.hora}  `);
  l.push(`**Perguntas respondidas:** ${d.total}  `);
  l.push(`**Acertos:** ${d.acertos} de ${d.total} (${d.percentual}%)  `);
  l.push(`**Resultado:** ${d.resultado}  `);
  l.push(`**Tempo total:** ${formatarDuracao(d.tempoTotal)}  `);
  if (d.total) {
    l.push(`**Tempo médio por pergunta:** ${formatarDuracao(d.tempoMedio)}  `);
    l.push(`**Pergunta mais demorada:** nº ${d.maisLenta.posicao} (${formatarDuracao(d.maisLenta.segundos || 0)})  `);
  }
  l.push(`**Limite por pergunta:** ${d.limite}`);
  l.push('');

  if (d.revezamento) {
    l.push('## Placar');
    l.push('');
    l.push('| # | Jogador | Prêmio | Acertos | Aproveitamento |');
    l.push('| --- | --- | --- | --- | --- |');
    d.jogadores.forEach((j, i) => l.push(
      `| ${i + 1}º | ${j.apelido} | ${formatarPremio(j.premio)} | ${j.acertos}/${j.total} | ${j.percentual}% |`));
    l.push('');
  }

  if (d.temas.length) {
    l.push(d.revezamento ? '## Desempenho por tema (todos juntos)' : '## Desempenho por tema');
    l.push('');
    l.push('| Tema | Acertos | Aproveitamento |');
    l.push('| --- | --- | --- |');
    d.temas.forEach((r) => l.push(`| ${r.tema} | ${r.certos}/${r.total} | ${r.pct}% |`));
    l.push('');
  }

  const bloco = (h) => {
    const b = [];
    b.push(`### Pergunta ${h.posicao} — ${h.pergunta.enunciado}`);
    b.push('');
    b.push(`- **Tema:** ${h.pergunta.tema} · **Dificuldade:** ${NOMES_DIFICULDADE[h.pergunta.dificuldade - 1]} · **Tempo gasto:** ${formatarDuracao(h.segundos || 0)}`);
    if (h.jogador) b.push(`- **Respondida por:** ${h.jogador}`);
    if (h.acertou) {
      b.push(`- **Sua resposta:** ${h.respostaDada} ✅`);
    } else {
      b.push(`- **Sua resposta:** ${h.respostaDada} ❌`);
      b.push(`- **Resposta correta:** ${h.respostaCerta}`);
    }
    if (h.pergunta.justificativa) { b.push(''); b.push(`**Por quê:** ${h.pergunta.justificativa}`); }
    if (h.pergunta.fonte) { b.push(''); b.push(`*Fonte: ${h.pergunta.fonte}*`); }
    b.push('');
    return b.join('\n');
  };

  if (d.revezamento) {
    d.jogadores.forEach((j) => {
      l.push(`## ${j.apelido} — ${j.acertos} de ${j.total} (${j.percentual}%)`);
      l.push('');
      l.push(`Prêmio: ${formatarPremio(j.premio)} · Tempo: ${formatarDuracao(j.tempo)}`);
      l.push('');
      if (j.errados.length) {
        l.push(`### Para revisar (${j.errados.length})`);
        l.push('');
        l.push(j.errados.map(bloco).join('\n'));
      } else {
        l.push('Nenhum erro.');
        l.push('');
      }
      if (j.certos.length) {
        l.push(`### Acertos (${j.certos.length})`);
        l.push('');
        l.push(j.certos.map(bloco).join('\n'));
      }
    });
  } else {
    l.push(`## Para revisar (${d.errados.length})`);
    l.push('');
    l.push(d.errados.length ? d.errados.map(bloco).join('\n') : 'Nenhum erro nesta partida.\n');

    l.push(`## Acertos (${d.certos.length})`);
    l.push('');
    l.push(d.certos.length ? d.certos.map(bloco).join('\n') : 'Nenhum acerto nesta partida.\n');
  }

  l.push('---');
  l.push('');
  l.push('*Gerado pelo Show da Revisão.*');
  return l.join('\n');
}

/* ---------- relatório na tela ---------- */

function blocoHtml(h) {
  const marca = h.acertou
    ? '<span class="marca-certo">acertou</span>'
    : '<span class="marca-errado">errou</span>';
  return `
    <article class="rel-item ${h.acertou ? 'certo' : 'errado'}">
      <h4>Pergunta ${h.posicao} ${marca}</h4>
      <div class="rel-enunciado">${renderizar(h.pergunta.enunciado)}</div>
      <p class="rel-meta">${escaparHtml(h.pergunta.tema)} · ${escaparHtml(NOMES_DIFICULDADE[h.pergunta.dificuldade - 1])} · ${escaparHtml(formatarDuracao(h.segundos || 0))}${
        h.jogador ? ' · ' + escaparHtml(h.jogador) : ''}</p>
      <p class="rel-resposta ${h.acertou ? 'ok' : 'nok'}">Sua resposta: ${escaparHtml(h.respostaDada)}</p>
      ${h.acertou ? '' : `<p class="rel-resposta ok">Correta: ${escaparHtml(h.respostaCerta)}</p>`}
      ${h.pergunta.justificativa ? `<div class="rel-porque">${renderizar(h.pergunta.justificativa)}</div>` : ''}
      ${h.pergunta.fonte ? `<p class="rel-fonte">Fonte: ${escaparHtml(h.pergunta.fonte)}</p>` : ''}
    </article>`;
}

function montarRelatorioNaTela() {
  const d = dadosDoRelatorio();
  const corpo = $('#relatorio-corpo');

  const linhasTema = d.temas.map((r) => `
    <tr>
      <td>${escaparHtml(r.tema)}</td>
      <td class="num">${r.certos}/${r.total}</td>
      <td class="num">${r.pct}%</td>
    </tr>`).join('');

  corpo.innerHTML = `
    <p class="rel-resumo">
      <strong>${escaparHtml(pack.titulo)}</strong> · ${escaparHtml(d.data)} às ${escaparHtml(d.hora)}
    </p>

    <dl class="rel-numeros">
      <div><dt>${d.revezamento ? 'Acertos (todos)' : 'Acertos'}</dt><dd>${d.acertos} de ${d.total} (${d.percentual}%)</dd></div>
      <div><dt>Resultado</dt><dd>${escaparHtml(d.resultado)}</dd></div>
      <div><dt>Tempo total</dt><dd>${escaparHtml(formatarDuracao(d.tempoTotal))}</dd></div>
      <div><dt>Média por pergunta</dt><dd>${escaparHtml(formatarDuracao(d.tempoMedio))}</dd></div>
      ${d.maisLenta ? `<div><dt>Mais demorada</dt><dd>nº ${d.maisLenta.posicao} (${escaparHtml(formatarDuracao(d.maisLenta.segundos || 0))})</dd></div>` : ''}
      <div><dt>Limite por pergunta</dt><dd>${escaparHtml(d.limite)}</dd></div>
    </dl>

    ${d.revezamento ? `
      <h3>Placar</h3>
      <table class="rel-tabela">
        <thead><tr><th>#</th><th>Jogador</th><th class="num">Prêmio</th><th class="num">Acertos</th></tr></thead>
        <tbody>${d.jogadores.map((j, i) => `
          <tr><td>${i + 1}º</td><td>${escaparHtml(j.apelido)}</td>
              <td class="num">${escaparHtml(formatarPremio(j.premio))}</td>
              <td class="num">${j.acertos}/${j.total}</td></tr>`).join('')}
        </tbody>
      </table>` : ''}

    ${d.temas.length ? `
      <h3>${d.revezamento ? 'Desempenho por tema (todos juntos)' : 'Desempenho por tema'}</h3>
      <table class="rel-tabela">
        <thead><tr><th>Tema</th><th class="num">Acertos</th><th class="num">%</th></tr></thead>
        <tbody>${linhasTema}</tbody>
      </table>` : ''}

    ${d.revezamento
      ? d.jogadores.map((j) => `
          <h3>${escaparHtml(j.apelido)} — ${j.acertos} de ${j.total} (${j.percentual}%)</h3>
          <p class="rel-meta">Prêmio ${escaparHtml(formatarPremio(j.premio))} · ${escaparHtml(formatarDuracao(j.tempo))}</p>
          ${j.errados.length
            ? j.errados.map(blocoHtml).join('')
            : '<p class="vazio">Nenhum erro.</p>'}
          ${j.certos.map(blocoHtml).join('')}`).join('')
      : `
        <h3>Para revisar (${d.errados.length})</h3>
        ${d.errados.length ? d.errados.map(blocoHtml).join('') : '<p class="vazio">Nenhum erro nesta partida.</p>'}

        <h3>Acertos (${d.certos.length})</h3>
        ${d.certos.length ? d.certos.map(blocoHtml).join('') : '<p class="vazio">Nenhum acerto nesta partida.</p>'}`}`;
}

function abrirRelatorio() {
  if (!jogo || !jogo.historico.length) {
    window.alert('Não há partida para relatar ainda.');
    return;
  }
  montarRelatorioNaTela();
  $('#relatorio').hidden = false;
  $('#relatorio-corpo').scrollTop = 0;
  $('#btn-fechar-relatorio').focus();
}

function fecharRelatorio() {
  $('#relatorio').hidden = true;
}

function baixarRelatorio() {
  if (!jogo || !jogo.historico.length) {
    window.alert('Não há partida para relatar ainda.');
    return;
  }
  const texto = gerarRelatorio();
  const agora = new Date();
  const carimbo = [
    agora.getFullYear(),
    String(agora.getMonth() + 1).padStart(2, '0'),
    String(agora.getDate()).padStart(2, '0')
  ].join('-') + '-' + String(agora.getHours()).padStart(2, '0') + String(agora.getMinutes()).padStart(2, '0');

  const apelido = pack.titulo.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'quiz';

  const nomeArquivo = `relatorio-${apelido}-${carimbo}.md`;

  /* No aplicativo Android não há pasta de downloads do navegador: a casca
     nativa grava o arquivo em Downloads através desta ponte. */
  if (window.Android && typeof window.Android.salvarRelatorio === 'function') {
    window.Android.salvarRelatorio(nomeArquivo, texto);
    return;
  }

  const blob = new Blob([texto], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeArquivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
