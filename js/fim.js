/*
 * Show da Revisão — jogo de perguntas e respostas para estudar.
 * Copyright (c) 2026 Victor Gabriel Schneider
 * Licenciado sob a Licença MIT. Veja o arquivo LICENSE na raiz do projeto.
 */

/* ===========================================================
   Show da Revisão — fim da partida
   Cálculo do prêmio, placar do revezamento, ranking do aparelho
   e a revisão por tema e por erro.
   =========================================================== */

'use strict';

/* ---------- encerramento ---------- */

function premioAteUltimoPorto() {
  const portosPassados = jogo.portos.filter((p) => p < jogo.indice);
  if (!portosPassados.length) return 0;
  return jogo.premios[Math.max(...portosPassados)];
}

function encerrar(motivo) {
  let valor = 0;
  let titulo = '';
  let resumo = '';

  if (motivo === 'fimRevezamento') {
    const ordenados = jogo.jogadores.slice().sort((a, b) => b.premio - a.premio);
    const campeao = ordenados[0];
    const empate = ordenados.filter((j) => j.premio === campeao.premio);
    valor = campeao.premio;
    titulo = empate.length > 1 ? 'Empate!' : `${campeao.apelido} venceu`;
    resumo = empate.length > 1
      ? `${empate.map((j) => j.apelido).join(' e ')} terminaram com ${formatarPremio(campeao.premio)}.`
      : `${campeao.apelido} levou ${formatarPremio(campeao.premio)}.`;
  } else if (motivo === 'venceu') {
    valor = jogo.premios[jogo.premios.length - 1];
    titulo = 'Você chegou ao fim da escada';
    resumo = 'Acertou todas as perguntas da partida.';
  } else if (motivo === 'parou') {
    valor = jogo.indice > 0 ? jogo.premios[jogo.indice - 1] : 0;
    titulo = 'Você parou';
    resumo = `Parou na pergunta ${jogo.indice + 1} e levou o valor já conquistado.`;
  } else {
    valor = premioAteUltimoPorto();
    titulo = 'Fim de jogo';
    resumo = jogo.portos.length
      ? `Errou a pergunta ${jogo.indice + 1}. O valor cai para o último porto seguro.`
      : `Errou a pergunta ${jogo.indice + 1}.`;
  }

  pararRelogio();
  jogo.encerrada = true;
  jogo.resultado = { motivo, valor, titulo };
  $('#retomar-partida').hidden = true;

  Som.tocar(valor > 0 ? 'vitoria' : 'derrota');

  /* Guarda o resultado no perfil e limpa a partida interrompida. */
  const perfil = perfilAtual();
  if (perfil && Dados.pegarConfig().salvar) {
    if (jogo.modo === 'revezamento') {
      jogo.jogadores.forEach((j) => {
        const doJogador = jogo.historico.filter((h) => h.jogador === j.apelido);
        Dados.registrarPartida(j.id, doJogador, j.premio, pack.titulo);
      });
    } else {
      Dados.registrarPartida(perfil.id, jogo.historico, valor, pack.titulo);
    }
    Dados.limparPartidaSalva(perfil.id);
  }

  const acertos = jogo.historico.filter((h) => h.acertou).length;
  $('#fim-titulo').textContent = titulo;
  $('#fim-premio').textContent = formatarPremio(valor);
  $('#fim-premio').classList.toggle('vitoria', motivo === 'venceu');
  chovaDinheiro(valor, jogo.premios[jogo.premios.length - 1]);
  $('#fim-resumo').textContent = `${resumo} Acertos: ${acertos} de ${jogo.historico.length}.`;

  montarPlacarFinal();
  montarRevisaoTemas();
  montarRevisaoErros();
  mostrarTela('#tela-fim');
}

/* No revezamento, o pódio da partida. Fora dele, o ranking dos perfis. */
function montarPlacarFinal() {
  const caixa = $('#fim-placar');

  if (jogo.modo === 'revezamento') {
    const ordenados = jogo.jogadores.slice().sort((a, b) => b.premio - a.premio);
    caixa.innerHTML = `<h3>Placar da partida</h3><div class="lista-temas">` +
      ordenados.map((j, i) => `
        <div class="tema-linha placar-final">
          <span>${i + 1}º ${escaparHtml(j.apelido)}</span>
          <span class="tema-nota">${escaparHtml(formatarPremio(j.premio))}</span>
          <span class="tema-nota">${j.acertos}/${j.respondidas}</span>
        </div>`).join('') + '</div>';
    return;
  }

  const comPartidas = Dados.todos().filter((p) => p.estatisticas.partidas > 0);
  if (comPartidas.length < 2) { caixa.innerHTML = ''; return; }

  const ranking = comPartidas
    .sort((a, b) => b.estatisticas.melhorPremio - a.estatisticas.melhorPremio)
    .slice(0, 8);
  const eu = perfilAtual();

  caixa.innerHTML = `<h3>Ranking deste aparelho</h3><div class="lista-temas">` +
    ranking.map((p, i) => `
      <div class="tema-linha placar-final${eu && p.id === eu.id ? ' eu' : ''}">
        <span>${i + 1}º ${escaparHtml(p.apelido)}</span>
        <span class="tema-nota">${escaparHtml(formatarPremio(p.estatisticas.melhorPremio))}</span>
        <span class="tema-nota">${Dados.aproveitamento(p)}%</span>
      </div>`).join('') + '</div>';
}

function montarRevisaoTemas() {
  const caixa = $('#fim-temas');
  const porTema = new Map();
  jogo.historico.forEach((h) => {
    const t = h.pergunta.tema;
    if (!porTema.has(t)) porTema.set(t, { certos: 0, total: 0 });
    const r = porTema.get(t);
    r.total += 1;
    if (h.acertou) r.certos += 1;
  });

  if (!porTema.size) { caixa.innerHTML = ''; return; }

  const linhas = [...porTema.entries()]
    .sort((a, b) => (a[1].certos / a[1].total) - (b[1].certos / b[1].total))
    .map(([tema, r]) => {
      const pct = Math.round((r.certos / r.total) * 100);
      return `<div class="tema-linha">
        <span>${escaparHtml(tema)}</span>
        <span class="tema-barra"><i style="width:${pct}%"></i></span>
        <span class="tema-nota">${r.certos}/${r.total}</span>
      </div>`;
    }).join('');

  caixa.innerHTML = `<h3>Desempenho por tema</h3><div class="lista-temas">${linhas}</div>`;
}

function montarRevisaoErros() {
  const caixa = $('#fim-erros');
  const erros = jogo.historico.filter((h) => !h.acertou);

  if (!erros.length) {
    caixa.innerHTML = '<h3>Para revisar</h3><p class="vazio">Nenhum erro nesta partida.</p>';
    return;
  }

  const itens = erros.map((h) => `
    <div class="revisao-item">
      <p class="pergunta-revisao">${renderizar(h.pergunta.enunciado).replace(/^<p>|<\/p>$/g, '')}</p>
      <p class="sua-resposta">Você respondeu: ${escaparHtml(h.respostaDada)}</p>
      <p class="tempo-revisao">Pergunta ${h.posicao} · ${formatarDuracao(h.segundos || 0)}</p>
      <p class="resposta-certa">Correta: ${escaparHtml(h.respostaCerta)}</p>
      <div class="justificativa-revisao">${renderizar(h.pergunta.justificativa)}</div>
      ${h.pergunta.fonte ? `<p class="fonte-revisao">Fonte: ${escaparHtml(h.pergunta.fonte)}</p>` : ''}
    </div>`).join('');

  caixa.innerHTML = `<h3>Para revisar (${erros.length})</h3>${itens}`;
}
