/*
 * Show da Revisão — jogo de perguntas e respostas para estudar.
 * Copyright (c) 2026 Victor Gabriel Schneider
 * Licenciado sob a Licença MIT. Veja o arquivo LICENSE na raiz do projeto.
 */

/* ===========================================================
   Show da Revisão — perfis e armazenamento
   Tudo vive no localStorage do aparelho. Nada sai daqui.
   O jogador pode desligar o salvamento e apagar tudo nas
   configurações; com o salvamento desligado, o jogo volta a
   esquecer tudo ao fechar.
   =========================================================== */

'use strict';

const Dados = (() => {
  const CHAVE_CONFIG = 'showdarevisao.config';
  const CHAVE_PERFIS = 'showdarevisao.perfis';
  const MAX_ERRADAS = 300;

  const CONFIG_PADRAO = {
    som: true,
    volume: 0.5,
    salvar: true,
    perfilAtual: null
  };

  let config = { ...CONFIG_PADRAO };
  let perfis = [];

  /* ---------- acesso bruto ao armazenamento ---------- */

  function ler(chave, alternativa) {
    try {
      const bruto = localStorage.getItem(chave);
      return bruto ? JSON.parse(bruto) : alternativa;
    } catch (_) {
      return alternativa;
    }
  }

  function gravar(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); return true; }
    catch (_) { return false; }
  }

  function apagarChave(chave) {
    try { localStorage.removeItem(chave); } catch (_) { /* ignora */ }
  }

  /* A configuração é sempre gravada: é ela que guarda o próprio
     interruptor de salvar. Os perfis é que dependem dele. */
  function gravarConfig() { gravar(CHAVE_CONFIG, config); }

  function gravarPerfis() {
    if (!config.salvar) return;
    gravar(CHAVE_PERFIS, perfis);
  }

  /* ---------- perfis ---------- */

  function novoPerfil(apelido) {
    return {
      id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      apelido: String(apelido).trim().slice(0, 24) || 'Jogador',
      criadoEm: new Date().toISOString(),
      estatisticas: {
        partidas: 0,
        perguntas: 0,
        acertos: 0,
        tempoTotal: 0,
        melhorPremio: 0,
        porTema: {}          /* tema -> { certos, total } */
      },
      erradas: [],           /* { enunciado, tema, pack, quando } */
      partidaSalva: null
    };
  }

  function normalizarPerfil(p) {
    const base = novoPerfil(p && p.apelido);
    if (!p || typeof p !== 'object') return base;
    return {
      ...base,
      ...p,
      estatisticas: { ...base.estatisticas, ...(p.estatisticas || {}) },
      erradas: Array.isArray(p.erradas) ? p.erradas : [],
      partidaSalva: p.partidaSalva || null
    };
  }

  /* ---------- carga inicial ---------- */

  function carregar() {
    config = { ...CONFIG_PADRAO, ...ler(CHAVE_CONFIG, {}) };

    if (config.salvar) {
      const lidos = ler(CHAVE_PERFIS, []);
      perfis = Array.isArray(lidos) ? lidos.map(normalizarPerfil) : [];
    } else {
      perfis = [];
      config.perfilAtual = null;
    }

    if (config.perfilAtual && !perfis.some((p) => p.id === config.perfilAtual)) {
      config.perfilAtual = perfis.length ? perfis[0].id : null;
    }
  }

  /* ---------- consultas ---------- */

  function todos() { return perfis.slice(); }

  function atual() {
    return perfis.find((p) => p.id === config.perfilAtual) || null;
  }

  function porId(id) { return perfis.find((p) => p.id === id) || null; }

  /* ---------- alterações ---------- */

  function criar(apelido) {
    const p = novoPerfil(apelido);
    perfis.push(p);
    config.perfilAtual = p.id;
    gravarPerfis(); gravarConfig();
    return p;
  }

  function selecionar(id) {
    if (!porId(id)) return false;
    config.perfilAtual = id;
    gravarConfig();
    return true;
  }

  function renomear(id, apelido) {
    const p = porId(id);
    if (!p) return false;
    p.apelido = String(apelido).trim().slice(0, 24) || p.apelido;
    gravarPerfis();
    return true;
  }

  function remover(id) {
    perfis = perfis.filter((p) => p.id !== id);
    if (config.perfilAtual === id) config.perfilAtual = perfis.length ? perfis[0].id : null;
    gravarPerfis(); gravarConfig();
  }

  /* ---------- estatísticas ---------- */

  /* Recebe o histórico da partida e o prêmio final. */
  function registrarPartida(id, historico, premio, tituloPack) {
    const p = porId(id);
    if (!p || !historico.length) return;

    const e = p.estatisticas;
    e.partidas += 1;
    e.perguntas += historico.length;
    e.acertos += historico.filter((h) => h.acertou).length;
    e.tempoTotal += historico.reduce((s, h) => s + (h.segundos || 0), 0);
    e.melhorPremio = Math.max(e.melhorPremio || 0, premio || 0);

    historico.forEach((h) => {
      const t = h.pergunta.tema || 'Geral';
      if (!e.porTema[t]) e.porTema[t] = { certos: 0, total: 0 };
      e.porTema[t].total += 1;
      if (h.acertou) e.porTema[t].certos += 1;
    });

    /* Guarda as erradas para o modo de revisão, sem repetir enunciado. */
    const jaTem = new Set(p.erradas.map((x) => x.enunciado));
    historico.filter((h) => !h.acertou).forEach((h) => {
      if (jaTem.has(h.pergunta.enunciado)) return;
      jaTem.add(h.pergunta.enunciado);
      p.erradas.push({
        enunciado: h.pergunta.enunciado,
        tema: h.pergunta.tema,
        pack: tituloPack || '',
        quando: new Date().toISOString()
      });
    });
    if (p.erradas.length > MAX_ERRADAS) p.erradas = p.erradas.slice(-MAX_ERRADAS);

    /* Acertar de novo tira a pergunta da lista de revisão. */
    const acertadas = new Set(historico.filter((h) => h.acertou).map((h) => h.pergunta.enunciado));
    if (acertadas.size) p.erradas = p.erradas.filter((x) => !acertadas.has(x.enunciado));

    gravarPerfis();
  }

  function aproveitamento(p) {
    const e = p && p.estatisticas;
    if (!e || !e.perguntas) return null;
    return Math.round((e.acertos / e.perguntas) * 100);
  }

  /* ---------- partida interrompida ---------- */

  function salvarPartida(id, estado) {
    const p = porId(id);
    if (!p || !config.salvar) return;
    p.partidaSalva = estado;
    gravarPerfis();
  }

  function pegarPartidaSalva(id) {
    const p = porId(id);
    return p ? p.partidaSalva : null;
  }

  function limparPartidaSalva(id) {
    const p = porId(id);
    if (!p) return;
    p.partidaSalva = null;
    gravarPerfis();
  }

  /* ---------- configuração ---------- */

  function pegarConfig() { return { ...config }; }

  function definir(chave, valor) {
    config[chave] = valor;
    gravarConfig();

    /* Desligar o salvamento apaga o que já estava guardado: é o que a
       pessoa espera de um interruptor assim. Limpa também a memória, senão
       os dados sobreviveriam até a próxima recarga da página. */
    if (chave === 'salvar' && !valor) {
      apagarChave(CHAVE_PERFIS);
      perfis = [];
      config.perfilAtual = null;
      gravarConfig();
    } else if (chave === 'salvar' && valor) {
      gravarPerfis();
    }
  }

  function apagarTudo() {
    perfis = [];
    config = { ...CONFIG_PADRAO, som: config.som, volume: config.volume, salvar: config.salvar };
    apagarChave(CHAVE_PERFIS);
    gravarConfig();
  }

  function apagarEstatisticas(id) {
    const p = porId(id);
    if (!p) return;
    p.estatisticas = novoPerfil(p.apelido).estatisticas;
    p.erradas = [];
    p.partidaSalva = null;
    gravarPerfis();
  }

  return {
    carregar, todos, atual, porId, criar, selecionar, renomear, remover,
    registrarPartida, aproveitamento,
    salvarPartida, pegarPartidaSalva, limparPartidaSalva,
    pegarConfig, definir, apagarTudo, apagarEstatisticas
  };
})();
