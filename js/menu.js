/*
 * Show da Revisão — jogo de perguntas e respostas para estudar.
 * Copyright (c) 2026 Victor Gabriel Schneider
 * Licenciado sob a Licença MIT. Veja o arquivo LICENSE na raiz do projeto.
 */

/* ===========================================================
   Show da Revisão — menu, perfis e ajustes
   Jogadores do aparelho, modos de jogo, seletores da partida,
   progresso salvo e o painel de ajustes.
   =========================================================== */

'use strict';

/* ---------- perfis ---------- */

function perfilAtual() { return Dados.atual(); }

function nomeDoPerfil(id) {
  const p = Dados.porId(id);
  return p ? p.apelido : 'Jogador';
}

function montarListaPerfis() {
  const caixa = $('#lista-perfis');
  const perfis = Dados.todos();
  const atual = perfilAtual();
  caixa.innerHTML = '';

  perfis.forEach((p) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip-perfil' + (atual && p.id === atual.id ? ' escolhido' : '');
    b.textContent = p.apelido;
    b.addEventListener('click', () => {
      Som.tocar('clique');
      Dados.selecionar(p.id);
      atualizarMenu();
    });
    caixa.appendChild(b);
  });

  const mais = document.createElement('button');
  mais.type = 'button';
  mais.className = 'chip-perfil chip-novo';
  mais.textContent = perfis.length ? '+ Novo' : '+ Criar jogador';
  mais.addEventListener('click', () => {
    $('#form-perfil').hidden = false;
    $('#campo-apelido').focus();
  });
  caixa.appendChild(mais);
}

function montarResumoPerfil() {
  const p = perfilAtual();
  const alvo = $('#resumo-perfil');
  if (!p) {
    alvo.textContent = 'Crie um jogador para guardar seu histórico — ou jogue assim mesmo.';
    return;
  }
  const e = p.estatisticas;
  if (!e.partidas) {
    alvo.textContent = `${p.apelido}: nenhuma partida ainda.`;
    return;
  }
  const partes = [
    `${e.partidas} partida${e.partidas > 1 ? 's' : ''}`,
    `${Dados.aproveitamento(p)}% de acerto`,
    `melhor prêmio ${formatarPremio(e.melhorPremio)}`
  ];
  if (p.erradas.length) partes.push(`${p.erradas.length} para revisar`);
  alvo.textContent = `${p.apelido}: ${partes.join(' · ')}`;
}

/* ---------- modo de jogo ---------- */

function montarSeletorModo() {
  const caixa = $('#seletor-modo');
  caixa.innerHTML = '';
  MODOS.forEach((m) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = m.rotulo;
    b.dataset.modo = m.id;
    b.addEventListener('click', () => {
      Som.tocar('clique');
      modoJogo = m.id;
      atualizarMenu();
    });
    caixa.appendChild(b);
  });
  marcarModo();
}

function marcarModo() {
  document.querySelectorAll('#seletor-modo button').forEach((b) => {
    const escolhido = b.dataset.modo === modoJogo;
    b.classList.toggle('escolhido', escolhido);
    b.setAttribute('aria-pressed', String(escolhido));
    if (b.dataset.modo === 'revezamento') b.disabled = Dados.todos().length < 2;
    if (b.dataset.modo === 'erros') {
      const p = perfilAtual();
      b.disabled = !p || p.erradas.length < 1;
    }
  });
  if (document.querySelector(`#seletor-modo button[data-modo="${modoJogo}"]`)?.disabled) {
    modoJogo = 'solo';
    document.querySelectorAll('#seletor-modo button').forEach((b) =>
      b.classList.toggle('escolhido', b.dataset.modo === 'solo'));
  }
  $('#escolha-revezamento').hidden = modoJogo !== 'revezamento';
  if (modoJogo === 'revezamento') montarEscolhaRevezamento();
}

function montarEscolhaRevezamento() {
  const caixa = $('#lista-revezamento');
  caixa.innerHTML = '';
  Dados.todos().forEach((p) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip-perfil' + (participantes.includes(p.id) ? ' escolhido' : '');
    b.textContent = p.apelido;
    b.addEventListener('click', () => {
      Som.tocar('clique');
      participantes = participantes.includes(p.id)
        ? participantes.filter((x) => x !== p.id)
        : [...participantes, p.id];
      montarEscolhaRevezamento();
    });
    caixa.appendChild(b);
  });
}

function atualizarMenu() {
  montarListaPerfis();
  montarResumoPerfil();
  marcarModo();
  mostrarRetomada();
}

/* ---------- placar do revezamento ---------- */

function montarPlacar() {
  const caixa = $('#placar');
  if (!jogo || jogo.modo !== 'revezamento') { caixa.hidden = true; return; }

  caixa.hidden = false;
  caixa.innerHTML = jogo.jogadores.map((j, i) => `
    <div class="placar-linha${i === jogo.vez ? ' vez' : ''}">
      <span class="placar-nome">${escaparHtml(j.apelido)}</span>
      <span class="placar-valor">${escaparHtml(formatarPremio(j.premio))}</span>
      <span class="placar-acertos">${j.acertos}/${j.respondidas}</span>
    </div>`).join('');
}

function jogadorDaVez() {
  return jogo && jogo.modo === 'revezamento' ? jogo.jogadores[jogo.vez] : null;
}

/* ---------- progresso salvo ---------- */

/* Só o necessário para retomar: índices e respostas, não os objetos. */
function estadoParaSalvar() {
  if (!jogo || jogo.encerrada || !pack) return null;
  return {
    pack: pack.origem || pack.titulo,
    tituloPack: pack.titulo,
    modo: jogo.modo,
    indice: jogo.indice,
    enunciados: jogo.perguntas.map((p) => p.enunciado),
    premios: jogo.premios,
    portos: jogo.portos,
    ajudas: jogo.ajudas,
    tempoTotal: jogo.tempoTotal,
    historico: jogo.historico.map((h) => ({
      enunciado: h.pergunta.enunciado,
      posicao: h.posicao,
      acertou: h.acertou,
      porTempo: Boolean(h.porTempo),
      respostaDada: h.respostaDada,
      respostaCerta: h.respostaCerta,
      segundos: h.segundos
    })),
    jogadores: jogo.jogadores || null,
    vez: jogo.vez || 0,
    quando: new Date().toISOString()
  };
}

function guardarProgresso() {
  const p = perfilAtual();
  if (!p || !Dados.pegarConfig().salvar) return;
  const estado = estadoParaSalvar();
  if (estado) Dados.salvarPartida(p.id, estado);
}

function restaurarPartidaSalva() {
  const p = perfilAtual();
  if (!p) return false;
  const estado = Dados.pegarPartidaSalva(p.id);
  if (!estado || !pack) return false;

  const porEnunciado = new Map(pack.perguntas.map((q) => [q.enunciado, q]));
  const perguntas = estado.enunciados.map((e) => porEnunciado.get(e)).filter(Boolean);
  if (perguntas.length !== estado.enunciados.length) return false;   // pack mudou

  pararRelogio();
  jogo = {
    perguntas,
    premios: estado.premios,
    portos: estado.portos,
    usadas: new Set(perguntas),
    indice: estado.indice,
    respondida: false,
    eliminadas: new Set(),
    ajudas: estado.ajudas,
    historico: estado.historico.map((h) => ({
      ...h,
      pergunta: porEnunciado.get(h.enunciado) || perguntas[0]
    })),
    ordemAtual: null,
    liberadoEm: 0,
    pausado: false,
    relogio: null,
    tempoTotal: estado.tempoTotal || 0,
    inicioPartida: Date.now(),
    modo: estado.modo || 'solo',
    jogadores: estado.jogadores,
    vez: estado.vez || 0
  };
  montarEscada();
  mostrarTela('#tela-jogo');
  mostrarPergunta();
  return true;
}

/* ---------- ajustes ---------- */

function abrirConfig() {
  const c = Dados.pegarConfig();
  $('#cfg-som').checked = c.som;
  $('#cfg-volume').value = Math.round(c.volume * 100);
  $('#cfg-salvar').checked = c.salvar;
  montarPerfisConfig();
  $('#config').hidden = false;
  $('#btn-fechar-config').focus();
}

function fecharConfig() { $('#config').hidden = true; }

function montarPerfisConfig() {
  const caixa = $('#cfg-perfis');
  const perfis = Dados.todos();
  if (!perfis.length) {
    caixa.innerHTML = '<p class="vazio">Nenhum jogador criado.</p>';
    return;
  }
  caixa.innerHTML = perfis.map((p) => `
    <div class="cfg-perfil" data-id="${escaparHtml(p.id)}">
      <span class="cfg-nome">${escaparHtml(p.apelido)}</span>
      <span class="cfg-stat">${p.estatisticas.partidas} partidas${
        Dados.aproveitamento(p) !== null ? ' · ' + Dados.aproveitamento(p) + '%' : ''}</span>
      <button type="button" class="botao-icone" data-acao="renomear">Renomear</button>
      <button type="button" class="botao-icone perigo" data-acao="remover">Remover</button>
    </div>`).join('');

  caixa.querySelectorAll('button').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.closest('.cfg-perfil').dataset.id;
      const p = Dados.porId(id);
      if (!p) return;
      if (b.dataset.acao === 'renomear') {
        const novo = window.prompt('Novo apelido:', p.apelido);
        if (novo && novo.trim()) { Dados.renomear(id, novo); montarPerfisConfig(); atualizarMenu(); }
      } else if (window.confirm(`Remover "${p.apelido}" e todo o histórico dessa pessoa?`)) {
        Dados.remover(id);
        participantes = participantes.filter((x) => x !== id);
        montarPerfisConfig();
        atualizarMenu();
      }
    });
  });
}

/* ---------- suspender e retomar a partida ---------- */

/* Sair para o menu guarda a partida em vez de descartá-la. */
function suspenderPartida() {
  if (!jogo) return;
  if (!jogo.respondida) pausar();
  else pararRelogio();
  guardarProgresso();
  mostrarTela('#tela-menu');
}

function partidaEmAndamento() {
  return Boolean(jogo && jogo.historico.length < jogo.perguntas.length && !jogo.encerrada);
}

function mostrarRetomada() {
  const caixa = $('#retomar-partida');
  if (!caixa) return;
  if (!pack || !partidaEmAndamento()) { caixa.hidden = true; return; }
  caixa.hidden = false;
  $('#retomada-detalhe').textContent =
    `${pack.titulo} — pergunta ${jogo.indice + 1} de ${jogo.perguntas.length}`;
}

/* Deixa a partida restaurada esperando no menu, com o aviso de retomada. */
function pausarPartidaRestaurada() {
  if (!jogo) return;
  if (!jogo.respondida) pausar();
  else pararRelogio();
  mostrarTela('#tela-menu');
}

function continuarPartidaSuspensa() {
  if (!partidaEmAndamento()) { descartarPartida(); return; }
  $('#retomar-partida').hidden = true;
  mostrarTela('#tela-jogo');
  /* Volta jogando: quem clicou em "Continuar" não quer ver outra tela de pausa. */
  if (!jogo.respondida) retomar();
}

/* Joga fora a partida guardada, sem começar outra. */
function descartarPartida() {
  pararRelogio();
  jogo = null;
  const caixa = $('#retomar-partida');
  if (caixa) caixa.hidden = true;
}

/* "Começar nova" precisa começar de fato, não só esquecer a anterior. */
function comecarNovaPartida() {
  descartarPartida();
  if (pack) iniciarPartida();
}

/* ---------- seletor de tamanho da partida ---------- */

function rotuloTamanho(n) {
  return n === Infinity ? 'Todas' : String(n);
}

function montarSeletorTamanho() {
  const caixa = $('#seletor-tamanho');
  caixa.innerHTML = '';
  TAMANHOS_OFERECIDOS.forEach((n) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = rotuloTamanho(n);
    b.dataset.tamanho = String(n);
    b.setAttribute('aria-pressed', String(n === perguntasPorPartida));
    b.addEventListener('click', () => escolherTamanho(n));
    caixa.appendChild(b);
  });
  marcarTamanhoEscolhido();
}

function escolherTamanho(n) {
  perguntasPorPartida = n;
  try { localStorage.setItem('quiz-tamanho', String(n)); } catch (_) { /* sem storage, tudo bem */ }
  marcarTamanhoEscolhido();
}

function marcarTamanhoEscolhido() {
  document.querySelectorAll('#seletor-tamanho button').forEach((b) => {
    const escolhido = Number(b.dataset.tamanho) === perguntasPorPartida;
    b.classList.toggle('escolhido', escolhido);
    b.setAttribute('aria-pressed', String(escolhido));
  });
  $('#aviso-tamanho').textContent = perguntasPorPartida === Infinity
    ? 'A partida usa todas as perguntas do assunto escolhido.'
    : '';
}

/* ---------- seletor de tempo por pergunta ---------- */

function rotuloTempo(s) {
  return s === Infinity ? 'Ilimitado' : `${s}s`;
}

function montarSeletorTempo() {
  const caixa = $('#seletor-tempo');
  caixa.innerHTML = '';
  TEMPOS_OFERECIDOS.forEach((s) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = rotuloTempo(s);
    b.dataset.tempo = String(s);
    b.addEventListener('click', () => escolherTempo(s));
    caixa.appendChild(b);
  });
  marcarTempoEscolhido();
}

function escolherTempo(s) {
  tempoPorPergunta = s;
  try { localStorage.setItem('quiz-tempo', String(s)); } catch (_) { /* sem storage, tudo bem */ }
  marcarTempoEscolhido();
}

function marcarTempoEscolhido() {
  document.querySelectorAll('#seletor-tempo button').forEach((b) => {
    const escolhido = Number(b.dataset.tempo) === tempoPorPergunta;
    b.classList.toggle('escolhido', escolhido);
    b.setAttribute('aria-pressed', String(escolhido));
  });
}

function recuperarTempo() {
  let salvo = null;
  try { salvo = localStorage.getItem('quiz-tempo'); } catch (_) { /* ignora */ }
  const s = salvo === 'Infinity' ? Infinity : Number(salvo);
  if (TEMPOS_OFERECIDOS.includes(s)) tempoPorPergunta = s;
}

function recuperarTamanho() {
  let salvo = null;
  try { salvo = localStorage.getItem('quiz-tamanho'); } catch (_) { /* ignora */ }
  const n = salvo === 'Infinity' ? Infinity : Number(salvo);
  if (TAMANHOS_OFERECIDOS.includes(n)) perguntasPorPartida = n;
}
