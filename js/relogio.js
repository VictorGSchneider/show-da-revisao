/*
 * Show da Revisão — jogo de perguntas e respostas para estudar.
 * Copyright (c) 2026 Victor Gabriel Schneider
 * Licenciado sob a Licença MIT. Veja o arquivo LICENSE na raiz do projeto.
 */

/* ===========================================================
   Show da Revisão — cronômetro e pausa
   Conta para cima no modo ilimitado e regressivo quando há
   limite. A pausa congela o relógio e esconde a pergunta.
   =========================================================== */

'use strict';

/* ---------- cronômetro ---------- */

/* Duração de uma pergunta: "12s" abaixo de um minuto, "2:05" acima. */
function formatarDuracao(segundos) {
  const s = Math.max(0, segundos);
  if (s < 60) return `${s < 10 ? s.toFixed(1) : Math.round(s)}s`;
  return `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
}

function formatarTempo(segundos) {
  const s = Math.max(0, Math.round(segundos));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/* Tempo decorrido na pergunta atual, descontando o que ficou pausado. */
function decorridoNaPergunta() {
  const r = jogo.relogio;
  if (!r) return 0;
  const correndo = r.rodando ? (Date.now() - r.inicio) : 0;
  return (r.acumulado + correndo) / 1000;
}

function iniciarRelogio() {
  pararRelogio();
  jogo.relogio = { inicio: Date.now(), acumulado: 0, rodando: true };
  mostrarRelogio();
  idRelogio = setInterval(mostrarRelogio, 200);
}

function pararRelogio() {
  if (idRelogio !== null) { clearInterval(idRelogio); idRelogio = null; }
}

function pausarRelogio() {
  const r = jogo && jogo.relogio;
  if (!r || !r.rodando) return;
  r.acumulado += Date.now() - r.inicio;
  r.rodando = false;
  pararRelogio();
}

function retomarRelogio() {
  const r = jogo && jogo.relogio;
  if (!r || r.rodando) return;
  r.inicio = Date.now();
  r.rodando = true;
  pararRelogio();
  idRelogio = setInterval(mostrarRelogio, 200);
}

function mostrarRelogio() {
  if (!jogo || !jogo.relogio) { pararRelogio(); return; }
  const caixa = $('#cronometro');
  const decorrido = decorridoNaPergunta();

  if (tempoPorPergunta === Infinity) {
    caixa.textContent = formatarTempo(decorrido);
    caixa.classList.remove('urgente');
    return;
  }

  const restante = tempoPorPergunta - decorrido;
  caixa.textContent = formatarTempo(restante);
  caixa.classList.toggle('urgente', restante <= 5);

  /* Um tique por segundo na contagem final, sem repetir no mesmo segundo. */
  const seg = Math.ceil(restante);
  if (restante > 0 && seg <= 5 && seg !== jogo.ultimoTique) {
    jogo.ultimoTique = seg;
    Som.tocar('tique');
  }

  if (restante <= 0 && !jogo.respondida && !jogo.pausado) {
    esgotarTempo();
  }
}

/* Tempo esgotado conta como erro, mas ainda mostra a resposta e o porquê. */
function esgotarTempo() {
  pararRelogio();
  if (jogo.respondida) return;
  jogo.respondida = true;
  jogo.tempoTotal += decorridoNaPergunta();

  const p = jogo.perguntas[jogo.indice];
  const posicaoCerta = jogo.ordemAtual.indexOf(p.correta);

  document.querySelectorAll('.alternativa').forEach((b) => {
    b.disabled = true;
    if (Number(b.dataset.posicao) === posicaoCerta) b.classList.add('certa', 'realce');
  });

  jogo.historico.push({
    pergunta: p,
    posicao: jogo.indice + 1,
    acertou: false,
    porTempo: true,
    respostaDada: '(tempo esgotado)',
    respostaCerta: p.alternativas[p.correta],
    segundos: tempoPorPergunta
  });

  const fb = $('#feedback');
  fb.hidden = false;
  fb.className = 'feedback tempo';
  Som.tocar('tempoEsgotado');
  $('#feedback-titulo').textContent = 'Tempo esgotado';
  $('#feedback-texto').innerHTML =
    `<p>A resposta certa era: <strong>${escaparHtml(p.alternativas[p.correta])}</strong></p>` +
    (p.justificativa ? renderizar(p.justificativa) : '');
  $('#feedback-fonte').textContent = p.fonte ? `Fonte: ${p.fonte}` : '';
  $('#btn-continuar').textContent = 'Ver resultado';
  atualizarBotoesAjuda();
}

/* ---------- pausa ---------- */

function alternarPausa() {
  if (!jogo || jogo.respondida) return;
  jogo.pausado ? retomar() : pausar();
}

function pausar() {
  if (!jogo) return;
  jogo.pausado = true;
  pausarRelogio();
  $('#pausa').hidden = false;
  $('#btn-pausar').textContent = 'Retomar';
  $('#btn-retomar').focus();
}

function retomar() {
  /* Sem partida, o overlay não pode prender ninguém: fecha e volta ao menu. */
  $('#pausa').hidden = true;
  $('#btn-pausar').textContent = 'Pausar';
  if (!jogo) { mostrarTela('#tela-menu'); return; }
  jogo.pausado = false;
  retomarRelogio();
}
