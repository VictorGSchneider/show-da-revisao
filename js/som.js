/*
 * Show da Revisão — jogo de perguntas e respostas para estudar.
 * Copyright (c) 2026 Victor Gabriel Schneider
 * Licenciado sob a Licença MIT. Veja o arquivo LICENSE na raiz do projeto.
 */

/* ===========================================================
   Show da Revisão — sons
   Tudo é sintetizado com a Web Audio API: nenhum arquivo de
   áudio, nada para baixar, e o APK continua pequeno.
   =========================================================== */

'use strict';

const Som = (() => {
  let contexto = null;
  let ligado = true;
  let volume = 0.5;

  /* O navegador só permite áudio depois de um gesto do usuário, então o
     contexto nasce no primeiro toque e é reaproveitado depois. */
  function garantirContexto() {
    if (!ligado) return null;
    if (!contexto) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      try { contexto = new Ctx(); } catch (_) { return null; }
    }
    if (contexto.state === 'suspended') contexto.resume().catch(() => {});
    return contexto;
  }

  /* Uma nota simples, com envelope para não estalar. */
  function nota(freq, inicio, duracao, tipo = 'sine', ganho = 1) {
    const ctx = garantirContexto();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    const t = ctx.currentTime + inicio;
    const pico = Math.max(0.0001, volume * ganho * 0.3);

    osc.type = tipo;
    osc.frequency.setValueAtTime(freq, t);

    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(pico, t + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duracao);

    osc.connect(env);
    env.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duracao + 0.02);
  }

  /* Ruído curto, para o erro soar "sujo" em vez de musical. */
  function ruido(inicio, duracao, ganho = 1) {
    const ctx = garantirContexto();
    if (!ctx) return;

    const amostras = Math.floor(ctx.sampleRate * duracao);
    const buffer = ctx.createBuffer(1, amostras, ctx.sampleRate);
    const dados = buffer.getChannelData(0);
    for (let i = 0; i < amostras; i++) {
      dados[i] = (Math.random() * 2 - 1) * (1 - i / amostras);
    }

    const fonte = ctx.createBufferSource();
    const env = ctx.createGain();
    const filtro = ctx.createBiquadFilter();
    const t = ctx.currentTime + inicio;

    filtro.type = 'lowpass';
    filtro.frequency.setValueAtTime(900, t);
    env.gain.setValueAtTime(volume * ganho * 0.22, t);

    fonte.buffer = buffer;
    fonte.connect(filtro);
    filtro.connect(env);
    env.connect(ctx.destination);
    fonte.start(t);
  }

  const vozes = {
    clique()  { nota(620, 0, 0.05, 'triangle', 0.5); },

    acerto()  {                       /* arpejo subindo */
      nota(523.25, 0,    0.14, 'triangle');
      nota(659.25, 0.09, 0.14, 'triangle');
      nota(783.99, 0.18, 0.30, 'triangle');
    },

    erro()    {                       /* duas notas descendo + ruído */
      ruido(0, 0.22, 0.9);
      nota(196, 0.02, 0.22, 'sawtooth', 0.6);
      nota(146.83, 0.16, 0.34, 'sawtooth', 0.6);
    },

    tique()   { nota(1100, 0, 0.04, 'square', 0.35); },

    tempoEsgotado() {
      nota(330, 0,    0.2, 'sawtooth', 0.7);
      nota(220, 0.18, 0.5, 'sawtooth', 0.7);
    },

    vitoria() {                       /* fanfarra */
      const notas = [523.25, 659.25, 783.99, 1046.5];
      notas.forEach((f, i) => nota(f, i * 0.11, 0.3, 'triangle'));
      nota(1046.5, 0.46, 0.7, 'triangle', 1.2);
      nota(1318.5, 0.46, 0.7, 'triangle', 0.8);
    },

    derrota() {
      nota(392, 0,    0.25, 'sine', 0.8);
      nota(311, 0.22, 0.25, 'sine', 0.8);
      nota(261, 0.44, 0.6,  'sine', 0.8);
    },

    ajuda()   { nota(880, 0, 0.08, 'sine', 0.6); nota(1174, 0.07, 0.14, 'sine', 0.6); },

    trocaVez() { nota(440, 0, 0.1, 'triangle', 0.6); nota(587, 0.09, 0.18, 'triangle', 0.6); }
  };

  return {
    tocar(nome) {
      if (!ligado) return;
      const voz = vozes[nome];
      if (voz) { try { voz(); } catch (_) { /* som nunca derruba o jogo */ } }
    },
    definirLigado(v) { ligado = Boolean(v); },
    definirVolume(v) { volume = Math.min(1, Math.max(0, Number(v) || 0)); },
    estaLigado() { return ligado; },
    pegarVolume() { return volume; },
    /* Chamado no primeiro toque da tela, para destravar o áudio. */
    destravar() { garantirContexto(); }
  };
})();
