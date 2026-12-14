/*
 * Show da Revisão — jogo de perguntas e respostas para estudar.
 * Copyright (c) 2026 Victor Gabriel Schneider
 * Licenciado sob a Licença MIT. Veja o arquivo LICENSE na raiz do projeto.
 */

/* ===========================================================
   Show da Revisão — efeitos visuais
   Animações de degrau e a chuva de cédulas do fim da partida.
   Tudo respeita quem prefere menos movimento.
   =========================================================== */

'use strict';

function semMovimento() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* Acende por um instante o degrau recem-conquistado na escada. */
function acenderDegrau(indice) {
  const li = document.querySelector(`#escada li[data-indice="${indice}"]`);
  if (!li) return;
  li.classList.remove('flash');
  void li.offsetWidth;           /* reinicia a animacao */
  li.classList.add('flash');
  setTimeout(() => li.classList.remove('flash'), 1000);
}

/* Cédulas do real, com a cor de cada uma. */
const CEDULAS = [
  { valor: 2,   cor: '#2f6fb5', cor2: '#1d4d85' },
  { valor: 5,   cor: '#9a6fbe', cor2: '#6d4a8c' },
  { valor: 10,  cor: '#cf5630', cor2: '#9b3a1c' },
  { valor: 20,  cor: '#e3b43c', cor2: '#b08618' },
  { valor: 50,  cor: '#a87a48', cor2: '#7a5530' },
  { valor: 100, cor: '#3f87ad', cor2: '#2a6280' },
  { valor: 200, cor: '#9ba6ad', cor2: '#6e787e' }
];

/* Quanto maior o prêmio, mais notas caem e mais altas são as cédulas. */
function cedulasDoPremio(valor, maximo) {
  if (valor >= maximo * 0.5) return CEDULAS.filter((c) => c.valor >= 50);
  if (valor >= maximo * 0.2) return CEDULAS.filter((c) => c.valor >= 20 && c.valor <= 100);
  if (valor >= maximo * 0.05) return CEDULAS.filter((c) => c.valor >= 10 && c.valor <= 50);
  return CEDULAS.filter((c) => c.valor <= 10);
}

/* Chuva de dinheiro no fim da partida. A quantidade acompanha o prêmio:
   nada quando não se ganha nada, e uma tempestade no prêmio máximo.
   A raiz quadrada evita que todo prêmio pequeno pareça igual. */
function chovaDinheiro(valor, maximo) {
  if (semMovimento() || valor <= 0) return;

  const fracao = Math.min(1, Math.sqrt(valor / Math.max(1, maximo)));
  const quantas = Math.round(14 + 126 * fracao);
  const tipos = cedulasDoPremio(valor, maximo);

  const caixa = document.createElement('div');
  caixa.className = 'chuva';
  caixa.setAttribute('aria-hidden', 'true');

  for (let i = 0; i < quantas; i++) {
    const tipo = tipos[Math.floor(Math.random() * tipos.length)];

    const nota = document.createElement('div');
    nota.className = 'nota';
    nota.style.left = `${Math.random() * 100}%`;
    nota.style.animationDuration = `${2.8 + Math.random() * 2.6}s`;
    nota.style.animationDelay = `${Math.random() * 1.6}s`;

    /* A parte de dentro gira e balança; a de fora só cai. */
    const papel = document.createElement('i');
    papel.style.setProperty('--cor', tipo.cor);
    papel.style.setProperty('--cor2', tipo.cor2);
    papel.style.animationDuration = `${1.1 + Math.random() * 1.4}s`;
    papel.style.animationDelay = `${Math.random() * -2}s`;
    papel.textContent = `R$ ${tipo.valor}`;

    nota.appendChild(papel);
    caixa.appendChild(nota);
  }

  document.body.appendChild(caixa);
  setTimeout(() => caixa.remove(), 8000);
}
