/*
 * Show da Revisão — jogo de perguntas e respostas para estudar.
 * Copyright (c) 2026 Victor Gabriel Schneider
 * Licenciado sob a Licença MIT. Veja o arquivo LICENSE na raiz do projeto.
 */

/* ===========================================================
   Show da Revisão — a partida
   Sorteio das perguntas, escada de prêmios, exibição, correção
   das respostas e as ajudas.
   =========================================================== */

'use strict';

/* ---------- montagem da partida ---------- */

/* Escolhe `n` valores da escada do pack, sempre incluindo o primeiro
   e o ultimo, para partidas com menos perguntas que a escada. */
function montarPremios(escadaCompleta, n) {
  if (n === 1) return [escadaCompleta[escadaCompleta.length - 1]];
  if (n === escadaCompleta.length) return escadaCompleta.slice();

  /* Partida menor que a escada: amostra os degraus, mantendo o primeiro e o último. */
  if (n < escadaCompleta.length) {
    const passo = (escadaCompleta.length - 1) / (n - 1);
    return Array.from({ length: n }, (_, i) => escadaCompleta[Math.round(i * passo)]);
  }

  /* Partida maior: gera degraus entre o menor e o maior prêmio, em progressão
     geométrica arredondada, garantindo que a escada seja sempre crescente. */
  const primeiro = escadaCompleta[0];
  const ultimo = escadaCompleta[escadaCompleta.length - 1];
  const razao = Math.pow(ultimo / primeiro, 1 / (n - 1));
  const valores = [];
  for (let i = 0; i < n; i++) {
    if (i === n - 1) { valores.push(ultimo); break; }
    let v = arredondarBonito(primeiro * Math.pow(razao, i));
    if (i > 0 && v <= valores[i - 1]) v = valores[i - 1] + degrauMinimo(valores[i - 1]);
    valores.push(v);
  }
  return valores;
}

/* Arredonda para dois algarismos significativos: 1234 -> 1200. */
function arredondarBonito(valor) {
  const escala = Math.pow(10, Math.max(0, Math.floor(Math.log10(valor)) - 1));
  return Math.max(1, Math.round(valor / escala)) * escala;
}

function degrauMinimo(valor) {
  return Math.pow(10, Math.max(0, Math.floor(Math.log10(valor)) - 1));
}

function faixaDoDegrau(indice, total) {
  const porFaixa = total / FAIXAS_DIFICULDADE;
  return Math.min(FAIXAS_DIFICULDADE, Math.floor(indice / porFaixa) + 1);
}

/* Sorteia uma pergunta ainda nao usada, preferindo a faixa pedida e
   recorrendo as faixas vizinhas quando o pack nao tem o suficiente. */
function sortearPergunta(faixaAlvo, usadas) {
  const disponiveis = pack.perguntas.filter((p) => !usadas.has(p));
  if (!disponiveis.length) return null;
  let melhor = [];
  let menorDistancia = Infinity;
  for (const p of disponiveis) {
    const d = Math.abs(p.dificuldade - faixaAlvo);
    if (d < menorDistancia) { menorDistancia = d; melhor = [p]; }
    else if (d === menorDistancia) melhor.push(p);
  }
  return melhor[Math.floor(Math.random() * melhor.length)];
}

function iniciarPartida() {
  pararRelogio();

  /* No modo "Meus erros" o sorteio sai só das perguntas que a pessoa errou. */
  const universo = (modoJogo === 'erros') ? perguntasErradas() : pack.perguntas;
  if (!universo.length) {
    window.alert('Não há perguntas para este modo.');
    modoJogo = 'solo';
    return;
  }
  const universoAntigo = pack.perguntas;
  pack.perguntas = universo;

  const total = Math.min(perguntasPorPartida, universo.length);
  if (perguntasPorPartida !== Infinity && pack.perguntas.length < perguntasPorPartida) {
    $('#aviso-tamanho').textContent =
      `"${pack.titulo}" tem só ${pack.perguntas.length} perguntas: a partida usou todas.`;
  }
  const premios = montarPremios(pack.premios, total);

  const usadas = new Set();
  const perguntas = [];
  for (let i = 0; i < total; i++) {
    const p = sortearPergunta(faixaDoDegrau(i, total), usadas);
    if (!p) break;
    usadas.add(p);
    perguntas.push(p);
  }

  /* Escolhidas as perguntas, ordena por dificuldade para que a partida suba
     sempre. Sem isso, quando uma faixa acaba o sorteio puxa perguntas fáceis
     das faixas vizinhas e elas caem no fim da escada, onde deveriam estar as
     mais difíceis. O desempate é aleatório, então a ordem varia entre partidas. */
  perguntas.sort((a, b) => a.dificuldade - b.dificuldade || Math.random() - 0.5);

  /* Portos seguros a um terço e a dois terços da escada; em partidas curtas,
     um só, no meio. Partidas de 3 ou menos não têm porto. */
  const portos = [];
  if (total >= 6) {
    portos.push(Math.floor(total / 3) - 1, Math.floor((2 * total) / 3) - 1);
  } else if (total >= 4) {
    portos.push(Math.floor(total / 2) - 1);
  }

  pack.perguntas = universoAntigo;

  jogo = {
    perguntas,
    premios,
    portos: portos.filter((p) => p >= 0 && p < total - 1),
    usadas,
    indice: 0,
    respondida: false,
    eliminadas: new Set(),
    ajudas: { cartas: true, plateia: true, pular: true },
    historico: [],
    ordemAtual: null,
    liberadoEm: 0,
    pausado: false,
    relogio: null,
    tempoTotal: 0,
    inicioPartida: Date.now(),
    ultimoTique: null,
    modo: modoJogo === 'revezamento' ? 'revezamento' : 'solo',
    jogadores: montarJogadores(),
    vez: 0
  };

  montarEscada();
  mostrarTela('#tela-jogo');
  mostrarPergunta();
}

/* As perguntas do pack que constam na lista de erros do perfil. */
function perguntasErradas() {
  const p = perfilAtual();
  if (!p || !p.erradas.length) return [];
  const alvo = new Set(p.erradas.map((x) => x.enunciado));
  return pack.perguntas.filter((q) => alvo.has(q.enunciado));
}

function montarJogadores() {
  if (modoJogo !== 'revezamento') return null;
  return participantes.map((id) => ({
    id,
    apelido: nomeDoPerfil(id),
    premio: 0,
    acertos: 0,
    respondidas: 0
  }));
}

/* ---------- escada ---------- */

function montarEscada() {
  const ol = $('#escada');
  ol.innerHTML = '';
  jogo.premios.forEach((valor, i) => {
    const li = document.createElement('li');
    li.dataset.indice = String(i);
    li.style.setProperty('--cor-degrau', corDoDegrau(i, jogo.premios.length));
    if (jogo.portos.includes(i)) li.classList.add('porto');
    li.innerHTML =
      `<span class="degrau">${i + 1}</span>` +
      `<span class="valor-longo">${escaparHtml(formatarPremio(valor))}</span>` +
      `<span class="valor-curto">${escaparHtml(formatarPremioCurto(valor))}</span>`;
    ol.appendChild(li);
  });
}

function atualizarEscada() {
  let atual = null;
  document.querySelectorAll('#escada li').forEach((li) => {
    const i = Number(li.dataset.indice);
    const eAtual = i === jogo.indice;
    li.classList.toggle('atual', eAtual);
    li.classList.toggle('conquistado', i < jogo.indice);
    if (eAtual) atual = li;
  });

  /* Em escadas longas (partidas com muitas perguntas), mantém o degrau atual
     à vista em vez de deixá-lo sair da área rolável. */
  if (!atual) return;
  const painel = document.querySelector('.painel-escada');
  if (painel.scrollHeight <= painel.clientHeight) return;
  const alvo = atual.offsetTop - (painel.clientHeight / 2) + (atual.offsetHeight / 2);
  painel.scrollTo({
    top: Math.max(0, alvo),
    behavior: semMovimento() ? 'auto' : 'smooth'
  });
}

/* ---------- exibicao da pergunta ---------- */

function mostrarPergunta() {
  const p = jogo.perguntas[jogo.indice];
  jogo.respondida = false;
  jogo.eliminadas = new Set();
  /* Evita que o clique que trocou de tela conte como resposta. */
  jogo.liberadoEm = Date.now() + 300;

  jogo.ultimoTique = null;
  const daVez = jogadorDaVez();
  $('#contador').textContent = daVez
    ? `Pergunta ${jogo.indice + 1} de ${jogo.perguntas.length} · vez de ${daVez.apelido}`
    : `Pergunta ${jogo.indice + 1} de ${jogo.perguntas.length}`;
  $('#selo-tema').textContent = p.tema;
  $('#selo-dificuldade').textContent = NOMES_DIFICULDADE[p.dificuldade - 1];
  $('#enunciado').innerHTML = renderizar(p.enunciado);

  /* Embaralha as alternativas mantendo o rastro da correta. */
  const ordem = embaralhar(p.alternativas.map((_, i) => i));
  jogo.ordemAtual = ordem;

  const caixa = $('#alternativas');
  caixa.innerHTML = '';
  ordem.forEach((indiceOriginal, posicao) => {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'alternativa';
    botao.dataset.posicao = String(posicao);
    botao.innerHTML =
      `<span class="letra">${NUMEROS[posicao]}</span>` +
      `<span class="corpo">${renderizar(p.alternativas[indiceOriginal]).replace(/^<p>|<\/p>$/g, '')}</span>`;
    botao.addEventListener('click', () => responder(posicao));
    caixa.appendChild(botao);
  });

  $('#feedback').hidden = true;
  $('#plateia').hidden = true;
  $('#plateia').innerHTML = '';
  $('#barra-ajudas').hidden = false;
  atualizarBotoesAjuda();
  atualizarEscada();
  atualizarFaixaValores();

  $('#pausa').hidden = true;
  jogo.pausado = false;
  $('#btn-pausar').textContent = 'Pausar';
  montarPlacar();
  iniciarRelogio();
}

/* Faixa inferior do cenário: o que se perde ao errar, o que se leva ao parar
   e o que se ganha ao acertar esta pergunta. */
function atualizarFaixaValores() {
  const aoErrar = premioAteUltimoPorto();
  const aoParar = jogo.indice > 0 ? jogo.premios[jogo.indice - 1] : 0;
  const aoAcertar = jogo.premios[jogo.indice];

  $('#valor-errar').textContent = aoErrar > 0 ? formatarPremio(aoErrar) : 'Perde tudo';
  $('#valor-parar').textContent = aoParar > 0 ? formatarPremio(aoParar) : 'Nada ainda';
  $('#valor-acertar').textContent = formatarPremio(aoAcertar);
}

function atualizarBotoesAjuda() {
  document.querySelectorAll('.ajuda[data-ajuda]').forEach((b) => {
    b.disabled = jogo.respondida || !jogo.ajudas[b.dataset.ajuda];
  });
  $('#btn-parar').disabled = jogo.respondida || jogo.indice === 0;
}

/* ---------- responder ---------- */

function responder(posicao) {
  if (jogo.respondida || jogo.pausado) return;
  if (Date.now() < jogo.liberadoEm) return;
  jogo.respondida = true;
  pararRelogio();
  const segundos = decorridoNaPergunta();
  jogo.tempoTotal += segundos;

  const p = jogo.perguntas[jogo.indice];
  const indiceEscolhido = jogo.ordemAtual[posicao];
  const acertou = indiceEscolhido === p.correta;
  const posicaoCerta = jogo.ordemAtual.indexOf(p.correta);

  document.querySelectorAll('.alternativa').forEach((b) => {
    b.disabled = true;
    const pos = Number(b.dataset.posicao);
    if (pos === posicaoCerta) {
      b.classList.add('certa');
      /* Acertou: a propria escolha pulsa. Errou: a correta se acende depois. */
      b.classList.add(acertou ? 'animada' : 'realce');
    } else if (pos === posicao) {
      b.classList.add('errada', 'animada');
    }
  });

  if (acertou) acenderDegrau(jogo.indice);
  Som.tocar(acertou ? 'acerto' : 'erro');

  const daVez = jogadorDaVez();
  if (daVez) {
    daVez.respondidas += 1;
    if (acertou) { daVez.acertos += 1; daVez.premio += jogo.premios[jogo.indice]; }
    montarPlacar();
  }

  jogo.historico.push({
    pergunta: p,
    posicao: jogo.indice + 1,
    jogador: daVez ? daVez.apelido : null,
    acertou,
    porTempo: false,
    respostaDada: p.alternativas[indiceEscolhido],
    respostaCerta: p.alternativas[p.correta],
    segundos
  });

  const fb = $('#feedback');
  fb.hidden = false;
  fb.className = `feedback ${acertou ? 'acerto' : 'erro'}`;
  $('#feedback-titulo').textContent = acertou
    ? `Certo — vale ${formatarPremio(jogo.premios[jogo.indice])}`
    : 'Errou';
  $('#feedback-texto').innerHTML = p.justificativa
    ? renderizar(p.justificativa)
    : `<p>Resposta correta: <strong>${escaparHtml(p.alternativas[p.correta])}</strong></p>`;
  const partes = [];
  if (p.fonte) partes.push(`Fonte: ${p.fonte}`);
  partes.push(`Respondida em ${formatarDuracao(segundos)}`);
  $('#feedback-fonte').textContent = partes.join(' · ');
  $('#btn-continuar').textContent = acertou
    ? (jogo.indice + 1 >= jogo.perguntas.length ? 'Ver resultado' : 'Próxima pergunta')
    : 'Ver resultado';

  atualizarBotoesAjuda();
  $('#btn-continuar').focus();
}

function continuar() {
  const ultima = jogo.historico[jogo.historico.length - 1];

  /* No revezamento ninguém é eliminado: erra, não pontua e passa a vez.
     Assim a partida vai até o fim e todos jogam o mesmo número de perguntas. */
  if (jogo.modo === 'revezamento') {
    jogo.indice += 1;
    if (jogo.indice >= jogo.perguntas.length) return encerrar('fimRevezamento');
    jogo.vez = (jogo.vez + 1) % jogo.jogadores.length;
    Som.tocar('trocaVez');
    guardarProgresso();
    return mostrarPergunta();
  }

  if (!ultima.acertou) return encerrar('erro');
  jogo.indice += 1;
  if (jogo.indice >= jogo.perguntas.length) return encerrar('venceu');
  guardarProgresso();
  mostrarPergunta();
}

/* ---------- ajudas ---------- */

function usarCartas() {
  const p = jogo.perguntas[jogo.indice];
  const posicaoCerta = jogo.ordemAtual.indexOf(p.correta);
  const erradas = embaralhar(
    jogo.ordemAtual.map((_, pos) => pos).filter((pos) => pos !== posicaoCerta)
  );
  const quantas = Math.min(2, Math.max(0, erradas.length - 1));
  erradas.slice(0, quantas).forEach((pos) => {
    jogo.eliminadas.add(pos);
    const b = document.querySelector(`.alternativa[data-posicao="${pos}"]`);
    b.classList.add('eliminada');
    b.disabled = true;
  });
}

function usarPlateia() {
  const p = jogo.perguntas[jogo.indice];
  const posicaoCerta = jogo.ordemAtual.indexOf(p.correta);
  const vivas = jogo.ordemAtual
    .map((_, pos) => pos)
    .filter((pos) => !jogo.eliminadas.has(pos));

  /* A plateia erra mais nas perguntas dificeis. */
  const base = 0.86 - 0.11 * (p.dificuldade - 1);
  const confianca = Math.min(0.92, Math.max(0.30, base + (Math.random() - 0.5) * 0.12));

  const pesos = {};
  let restante = 100;
  if (vivas.includes(posicaoCerta)) {
    pesos[posicaoCerta] = Math.round(confianca * 100);
    restante -= pesos[posicaoCerta];
  }
  const outras = vivas.filter((pos) => pos !== posicaoCerta || !(pos in pesos));
  const sobras = outras.filter((pos) => !(pos in pesos));
  sobras.forEach((pos, i) => {
    if (i === sobras.length - 1) pesos[pos] = Math.max(0, restante);
    else {
      const fatia = Math.round(Math.random() * restante * 0.7);
      pesos[pos] = fatia;
      restante -= fatia;
    }
  });

  document.querySelectorAll('.alternativa').forEach((b) => {
    const pos = Number(b.dataset.posicao);
    if (!(pos in pesos)) return;
    const corpo = b.querySelector('.corpo');
    const barra = document.createElement('i');
    barra.className = 'barra-plateia';
    barra.style.width = `${pesos[pos]}%`;
    const rotulo = document.createElement('span');
    rotulo.className = 'plateia-rotulo';
    rotulo.textContent = `${pesos[pos]}% da plateia`;
    corpo.appendChild(barra);
    corpo.appendChild(rotulo);
  });
}

function usarPular() {
  const atual = jogo.perguntas[jogo.indice];
  const faixa = faixaDoDegrau(jogo.indice, jogo.perguntas.length);
  const nova = sortearPergunta(faixa, jogo.usadas);
  if (!nova) {
    window.alert('Não há outra pergunta disponível neste nível: este pack ficou sem reservas.');
    return false;
  }
  jogo.usadas.add(nova);
  jogo.usadas.delete(atual);
  jogo.perguntas[jogo.indice] = nova;
  mostrarPergunta();
  return true;
}

function usarAjuda(nome) {
  if (jogo.respondida || jogo.pausado || !jogo.ajudas[nome]) return;
  let consumiu = true;
  if (nome === 'cartas') usarCartas();
  else if (nome === 'plateia') usarPlateia();
  else if (nome === 'pular') consumiu = usarPular();
  if (consumiu) {
    Som.tocar('ajuda');
    jogo.ajudas[nome] = false;
    atualizarBotoesAjuda();
  }
}
