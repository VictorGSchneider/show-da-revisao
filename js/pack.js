/*
 * Show da Revisão — jogo de perguntas e respostas para estudar.
 * Copyright (c) 2026 Victor Gabriel Schneider
 * Licenciado sob a Licença MIT. Veja o arquivo LICENSE na raiz do projeto.
 */

/* ===========================================================
   Show da Revisão — packs de perguntas
   Validação do formato, carregamento pelo índice ou por arquivo
   escolhido pela pessoa, e aplicação do tema do pack.
   =========================================================== */

'use strict';

/* ---------- validacao e normalizacao do pack ---------- */

function validarPack(bruto, origem) {
  if (typeof bruto !== 'object' || bruto === null) {
    throw new Error('O arquivo não contém um objeto JSON.');
  }
  if (!Array.isArray(bruto.perguntas) || bruto.perguntas.length === 0) {
    throw new Error('O pack precisa de uma lista "perguntas" com pelo menos uma pergunta.');
  }

  const perguntas = bruto.perguntas.map((p, i) => {
    const onde = `pergunta ${i + 1}`;
    if (typeof p.enunciado !== 'string' || !p.enunciado.trim()) {
      throw new Error(`${onde}: falta "enunciado".`);
    }
    if (!Array.isArray(p.alternativas) || p.alternativas.length < 2) {
      throw new Error(`${onde}: "alternativas" precisa ter 2 ou mais itens.`);
    }
    if (!Number.isInteger(p.correta) || p.correta < 0 || p.correta >= p.alternativas.length) {
      throw new Error(`${onde}: "correta" deve ser o índice (a partir de 0) de uma das alternativas.`);
    }
    let dif = Number(p.dificuldade);
    if (!Number.isFinite(dif)) dif = 3;
    dif = Math.min(FAIXAS_DIFICULDADE, Math.max(1, Math.round(dif)));
    return {
      enunciado: p.enunciado,
      alternativas: p.alternativas.map(String),
      correta: p.correta,
      dificuldade: dif,
      tema: (p.tema || 'Geral').toString(),
      justificativa: p.justificativa || '',
      fonte: p.fonte || ''
    };
  });

  let premios = Array.isArray(bruto.premios) && bruto.premios.length
    ? bruto.premios.map(Number).filter(Number.isFinite)
    : PREMIOS_PADRAO.slice();
  if (!premios.length) premios = PREMIOS_PADRAO.slice();

  return {
    titulo: bruto.titulo || 'Quiz',
    materia: bruto.materia || '',
    descricao: bruto.descricao || '',
    moeda: bruto.moeda === undefined ? 'R$' : String(bruto.moeda),
    cores: bruto.cores || {},
    premios,
    perguntas,
    origem: origem || ''
  };
}

function aplicarCores(cores) {
  const raiz = document.documentElement;
  if (cores.destaque) raiz.style.setProperty('--ouro', cores.destaque);
  else raiz.style.removeProperty('--ouro');
  if (cores.destaque2) raiz.style.setProperty('--realce', cores.destaque2);
  else raiz.style.removeProperty('--realce');
}

/* ---------- carregamento dos packs ---------- */

async function carregarIndice() {
  const caixa = $('#lista-packs');
  try {
    const resposta = await fetch('packs/index.json', { cache: 'no-store' });
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    const indice = await resposta.json();
    const lista = Array.isArray(indice) ? indice : indice.packs;
    if (!Array.isArray(lista) || !lista.length) throw new Error('index.json vazio');
    renderizarCards(lista);
  } catch (erro) {
    const viaArquivo = window.location.protocol === 'file:';
    caixa.innerHTML = `<div class="card-pack erro">
      <h2>Não consegui listar os packs</h2>
      <p>${escaparHtml(
        viaArquivo
          ? 'A página foi aberta direto do disco (file://), e o navegador bloqueia a leitura de arquivos locais. Rode ./jogar.sh e abra pelo endereço http://localhost:8000.'
          : 'Erro ao ler packs/index.json: ' + erro.message
      )}</p>
      <div class="card-meta"><span>use o botão abaixo para carregar um pack do disco</span></div>
    </div>`;
  }
}

function renderizarCards(lista) {
  const caixa = $('#lista-packs');
  caixa.innerHTML = '';
  lista
    .filter((item) => item && item.arquivo && !/^_/.test(item.arquivo))
    .forEach((item) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'card-pack';
      card.innerHTML =
        `<h2>${escaparHtml(item.titulo || item.arquivo)}</h2>` +
        `<p>${escaparHtml(item.descricao || '')}</p>` +
        `<div class="card-meta">${(item.etiquetas || []).map((e) => `<span>${escaparHtml(e)}</span>`).join('')}</div>`;
      card.addEventListener('click', () => abrirPackPorUrl(`packs/${item.arquivo}`));
      caixa.appendChild(card);
    });
}

async function abrirPackPorUrl(url) {
  try {
    const resposta = await fetch(url, { cache: 'no-store' });
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    aplicarPack(validarPack(await resposta.json(), url));
  } catch (erro) {
    window.alert(`Não consegui abrir ${url}:\n\n${erro.message}`);
  }
}

function aplicarPack(novo) {
  descartarPartida();
  pack = novo;
  aplicarCores(pack.cores);
  document.title = `${pack.titulo} — Show da Revisão`;

  if (modoJogo === 'revezamento' && participantes.length < 2) {
    window.alert('Escolha pelo menos dois jogadores para o revezamento.');
    mostrarTela('#tela-menu');
    return;
  }

  /* Partida interrompida deste perfil e deste pack: em vez de uma caixa de
     diálogo do navegador, reaproveita o aviso do menu, que já tem os botões
     "Continuar partida" e "Começar nova". Mesma decisão, sem diálogo nativo. */
  const p = perfilAtual();
  const salva = p ? Dados.pegarPartidaSalva(p.id) : null;
  if (salva && salva.tituloPack === pack.titulo && restaurarPartidaSalva()) {
    pausarPartidaRestaurada();
    return;
  }

  iniciarPartida();
}

function carregarDoArquivo(arquivo) {
  const leitor = new FileReader();
  leitor.onload = () => {
    try {
      aplicarPack(validarPack(JSON.parse(leitor.result), arquivo.name));
    } catch (erro) {
      window.alert(`Pack inválido (${arquivo.name}):\n\n${erro.message}`);
    }
  };
  leitor.onerror = () => window.alert('Não consegui ler o arquivo.');
  leitor.readAsText(arquivo, 'utf-8');
}
