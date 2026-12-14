/*
 * Show da Revisão — jogo de perguntas e respostas para estudar.
 * Copyright (c) 2026 Victor Gabriel Schneider
 * Licenciado sob a Licença MIT. Veja o arquivo LICENSE na raiz do projeto.
 */

/* ===========================================================
   Show da Revisão — ligações e início
   Liga os controles da interface às funções dos outros arquivos
   e dá a partida. Carrega por último.
   =========================================================== */

'use strict';

/* ---------- ligacoes ---------- */

function ligarEventos() {
  $('#btn-continuar').addEventListener('click', continuar);

  document.querySelectorAll('.ajuda[data-ajuda]').forEach((b) => {
    b.addEventListener('click', () => usarAjuda(b.dataset.ajuda));
  });

  $('#btn-parar').addEventListener('click', () => {
    if (jogo.respondida) return;
    const valor = jogo.indice > 0 ? jogo.premios[jogo.indice - 1] : 0;
    if (window.confirm(`Parar agora e levar ${formatarPremio(valor)}?`)) encerrar('parou');
  });

  $('#btn-jogar-de-novo').addEventListener('click', iniciarPartida);
  $('#btn-relatorio').addEventListener('click', baixarRelatorio);
  $('#btn-ver-relatorio').addEventListener('click', abrirRelatorio);
  $('#btn-fechar-relatorio').addEventListener('click', fecharRelatorio);
  $('#btn-baixar-do-relatorio').addEventListener('click', baixarRelatorio);
  $('#relatorio').addEventListener('click', (ev) => {
    if (ev.target.id === 'relatorio') fecharRelatorio();   // tocar fora fecha
  });

  $('#btn-pausar').addEventListener('click', alternarPausa);
  $('#btn-retomar').addEventListener('click', retomar);

  $('#btn-sair').addEventListener('click', suspenderPartida);
  $('#btn-continuar-partida').addEventListener('click', continuarPartidaSuspensa);
  $('#btn-descartar-partida').addEventListener('click', comecarNovaPartida);

  /* --- perfis --- */
  $('#form-perfil').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const nome = $('#campo-apelido').value.trim();
    if (!nome) return;
    Dados.criar(nome);
    $('#campo-apelido').value = '';
    $('#form-perfil').hidden = true;
    Som.tocar('clique');
    atualizarMenu();
  });
  $('#btn-cancelar-perfil').addEventListener('click', () => {
    $('#campo-apelido').value = '';
    $('#form-perfil').hidden = true;
  });

  /* --- ajustes --- */
  $('#btn-config').addEventListener('click', abrirConfig);
  $('#btn-fechar-config').addEventListener('click', fecharConfig);
  $('#config').addEventListener('click', (ev) => {
    if (ev.target.id === 'config') fecharConfig();
  });

  $('#cfg-som').addEventListener('change', (ev) => {
    Dados.definir('som', ev.target.checked);
    Som.definirLigado(ev.target.checked);
    if (ev.target.checked) Som.tocar('clique');
  });

  $('#cfg-volume').addEventListener('input', (ev) => {
    const v = Number(ev.target.value) / 100;
    Dados.definir('volume', v);
    Som.definirVolume(v);
  });
  $('#cfg-volume').addEventListener('change', () => Som.tocar('acerto'));

  $('#cfg-salvar').addEventListener('change', (ev) => {
    if (!ev.target.checked &&
        !window.confirm('Desligar o salvamento apaga os jogadores e o histórico já guardados. Continuar?')) {
      ev.target.checked = true;
      return;
    }
    Dados.definir('salvar', ev.target.checked);
    Dados.carregar();
    participantes = [];
    montarPerfisConfig();
    atualizarMenu();
  });

  $('#btn-apagar-estatisticas').addEventListener('click', () => {
    const p = perfilAtual();
    if (!p) { window.alert('Nenhum jogador escolhido.'); return; }
    if (!window.confirm(`Apagar o histórico de "${p.apelido}"? O jogador continua existindo.`)) return;
    Dados.apagarEstatisticas(p.id);
    montarPerfisConfig();
    atualizarMenu();
  });

  $('#btn-apagar-tudo').addEventListener('click', () => {
    if (!window.confirm('Apagar todos os jogadores, históricos e partidas salvas deste aparelho? Não dá para desfazer.')) return;
    Dados.apagarTudo();
    participantes = [];
    modoJogo = 'solo';
    montarPerfisConfig();
    atualizarMenu();
  });

  $('#btn-voltar-menu').addEventListener('click', () => {
    descartarPartida();
    aplicarCores({});
    document.title = 'Show da Revisão';
    mostrarTela('#tela-menu');
  });

  $('#entrada-arquivo').addEventListener('change', (ev) => {
    const arquivo = ev.target.files && ev.target.files[0];
    if (arquivo) carregarDoArquivo(arquivo);
    ev.target.value = '';
  });

  document.addEventListener('keydown', (ev) => {
    if (!$('#config').hidden) {
      if (ev.key === 'Escape') { ev.preventDefault(); fecharConfig(); }
      return;
    }
    if (!$('#relatorio').hidden) {
      if (ev.key === 'Escape') { ev.preventDefault(); fecharRelatorio(); }
      return;
    }
    if (!$('#tela-jogo').classList.contains('ativa')) return;

    if (ev.key === 'Escape') { ev.preventDefault(); alternarPausa(); return; }
    if (jogo && jogo.pausado) return;

    if (jogo && jogo.respondida) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); continuar(); }
      return;
    }

    const porNumero = '1234567'.indexOf(ev.key);
    const porLetra = 'abcdefg'.indexOf(ev.key.toLowerCase());
    const posicao = porNumero >= 0 ? porNumero : porLetra;
    if (posicao >= 0) {
      const botao = document.querySelector(`.alternativa[data-posicao="${posicao}"]`);
      if (botao && !botao.disabled) responder(posicao);
    }
  });
}

/* ---------- inicio ---------- */

/* A partida vive só na memória: recarregar a página já começa limpo. Isto cobre
   o caso em que o navegador restaura a página do cache (botão voltar). */
window.addEventListener('pageshow', (ev) => {
  if (!ev.persisted) return;
  descartarPartida();
  mostrarTela('#tela-menu');
});

(function iniciar() {
  document.body.dataset.tela = 'tela-menu';

  Dados.carregar();
  const cfg = Dados.pegarConfig();
  Som.definirLigado(cfg.som);
  Som.definirVolume(cfg.volume);
  /* O navegador só libera áudio após um gesto; o primeiro toque destrava. */
  document.addEventListener('pointerdown', () => Som.destravar(), { once: true });

  montarSeletorModo();
  atualizarMenu();

  console.log(`[quiz] versão ${VERSAO}`);
  const sel = $('#versao');
  if (sel) sel.textContent = `v${VERSAO}`;
  recuperarTamanho();
  recuperarTempo();
  montarSeletorTamanho();
  montarSeletorTempo();
  ligarEventos();
  carregarIndice();
})();
