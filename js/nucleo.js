/*
 * Show da Revisão — jogo de perguntas e respostas para estudar.
 * Copyright (c) 2026 Victor Gabriel Schneider
 * Licenciado sob a Licença MIT. Veja o arquivo LICENSE na raiz do projeto.
 */

/* ===========================================================
   Show da Revisão — núcleo
   Constantes do formato de jogo, estado compartilhado e as
   utilidades usadas por todos os outros arquivos. Carrega primeiro.
   =========================================================== */

'use strict';

const VERSAO = '2026-12-14.16';

/* ---------- configuracao do formato de jogo ---------- */

/* Infinity = "Todas": usa todas as perguntas do pack. */
const TAMANHOS_OFERECIDOS = [5, 10, 15, 20, 25, Infinity];
const TAMANHO_PADRAO = 15;
const FAIXAS_DIFICULDADE = 5;

/* Infinity = "Ilimitado": o relógio conta para cima, sem limite. */
const TEMPOS_OFERECIDOS = [Infinity, 15, 30, 60, 90];
const TEMPO_PADRAO = Infinity;

/* Escolhas do jogador, feitas no menu e guardadas entre sessões. */
let perguntasPorPartida = TAMANHO_PADRAO;
let tempoPorPergunta = TEMPO_PADRAO;

/* Escada canonica (15 degraus). Packs podem trazer a sua em `premios`. */
const PREMIOS_PADRAO = [
  1000, 2000, 3000, 5000, 10000,
  20000, 30000, 50000, 75000, 100000,
  200000, 300000, 500000, 750000, 1000000
];

const NOMES_DIFICULDADE = ['Muito fácil', 'Fácil', 'Média', 'Difícil', 'Muito difícil'];
const NUMEROS = ['1', '2', '3', '4', '5', '6'];

/* Cores da escada do tabuleiro, do degrau mais baixo ao mais alto:
   azul-marinho -> verde -> azul -> ciano -> amarelo -> laranja -> vermelho. */
const CORES_ESCADA = [
  '#16306e', '#185a63', '#137a54', '#1b9b4b', '#37bd52',
  '#1a5fc0', '#2179d8', '#2b97e6', '#34b6e9', '#46d2cf',
  '#9ed63f', '#ecd033', '#f3a52a', '#ea6a1e', '#d9241c'
];

/* Distribui a paleta ao longo da escada, qualquer que seja o seu tamanho. */
function corDoDegrau(indice, total) {
  if (total <= 1) return CORES_ESCADA[CORES_ESCADA.length - 1];
  const passo = (CORES_ESCADA.length - 1) / (total - 1);
  return CORES_ESCADA[Math.round(indice * passo)];
}

/* ---------- estado ---------- */

let pack = null;      // pack carregado e normalizado
let jogo = null;      // partida em andamento

/* Fica fora de `jogo` de propósito: ao trocar de partida é preciso poder
   desligar o intervalo da anterior, cujo objeto já foi substituído. */
let idRelogio = null;

/* 'solo' = uma pessoa; 'revezamento' = várias no mesmo aparelho, alternando. */
const MODOS = [
  { id: 'solo', rotulo: 'Sozinho' },
  { id: 'revezamento', rotulo: 'Revezamento' },
  { id: 'erros', rotulo: 'Meus erros' }
];
let modoJogo = 'solo';
let participantes = [];     // ids de perfis no revezamento

/* ---------- utilidades ---------- */

const $ = (sel) => document.querySelector(sel);

function embaralhar(lista) {
  const a = lista.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function escaparHtml(texto) {
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/* Renderizador minimo: ```bloco```, `codigo`, **negrito**, *italico*.
   Escapa o HTML antes, entao o conteudo do pack nunca injeta marcacao. */
function renderizar(texto) {
  if (texto === undefined || texto === null) return '';
  let s = escaparHtml(texto);
  s = s.replace(/```[a-z]*\n([\s\S]*?)```/g, (_, codigo) => `<pre><code>${codigo.replace(/\n$/, '')}</code></pre>`);
  s = s.replace(/`([^`\n]+)`/g, '<code>$1</code>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  s = s.replace(/\n{2,}/g, '</p><p>');
  return `<p>${s}</p>`;
}

/* Rótulo curto para a escada estreita do celular: 1 MIL, 500 MIL, 1 MI. */
function formatarPremioCurto(valor) {
  if (valor >= 1000000) {
    const mi = valor / 1000000;
    return `${Number.isInteger(mi) ? mi : mi.toFixed(1).replace('.', ',')} MI`;
  }
  if (valor >= 1000) {
    const mil = valor / 1000;
    return `${Number.isInteger(mil) ? mil : mil.toFixed(1).replace('.', ',')} MIL`;
  }
  return String(valor);
}

function formatarPremio(valor) {
  const moeda = (pack && pack.moeda) || 'R$';
  const numero = valor.toLocaleString('pt-BR');
  return moeda === '' ? numero : `${moeda} ${numero}`;
}

function mostrarTela(id) {
  document.querySelectorAll('.tela').forEach((t) => t.classList.remove('ativa'));
  $(id).classList.add('ativa');
  document.body.dataset.tela = id.replace('#', '');
  /* O convite para retomar só existe se houver mesmo uma partida guardada. */
  if (id === '#tela-menu') mostrarRetomada();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
