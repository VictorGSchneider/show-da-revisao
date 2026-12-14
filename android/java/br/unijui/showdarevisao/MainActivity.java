/*
 * Show da Revisão — jogo de perguntas e respostas para estudar.
 * Copyright (c) 2026 Victor Gabriel Schneider
 * Licenciado sob a Licença MIT. Veja o arquivo LICENSE na raiz do projeto.
 */

package br.unijui.showdarevisao;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.view.KeyEvent;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Casca nativa do Show da Revisão.
 *
 * O jogo é HTML/CSS/JS puro, guardado em assets/. Em vez de abrir com file://
 * (onde o navegador bloqueia fetch de arquivos vizinhos), os arquivos são
 * servidos por uma origem https falsa, interceptada aqui dentro. Assim fetch,
 * localStorage e tudo o mais funcionam igual ao navegador, e sem internet.
 */
public class MainActivity extends Activity {

    private static final String ORIGEM = "https://jogo.local/";
    private static final int PEDIDO_ARQUIVO = 1001;

    private WebView web;
    private ValueCallback<Uri[]> retornoArquivo;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);

        web = new WebView(this);
        setContentView(web, new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);            // localStorage: guarda as preferências
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setBuiltInZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                return servirDosAssets(req.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                // Tudo o que não for a origem interna fica fora: o app é offline.
                return !req.getUrl().toString().startsWith(ORIGEM);
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> retorno,
                                             FileChooserParams params) {
                if (retornoArquivo != null) retornoArquivo.onReceiveValue(null);
                retornoArquivo = retorno;

                Intent escolha = new Intent(Intent.ACTION_GET_CONTENT);
                escolha.addCategory(Intent.CATEGORY_OPENABLE);
                escolha.setType("*/*");
                escolha.putExtra(Intent.EXTRA_MIME_TYPES,
                        new String[]{"application/json", "text/json", "text/plain"});
                try {
                    startActivityForResult(
                            Intent.createChooser(escolha, "Escolha o arquivo .json"),
                            PEDIDO_ARQUIVO);
                    return true;
                } catch (Exception e) {
                    retornoArquivo = null;
                    aviso("Nenhum gerenciador de arquivos encontrado.");
                    return false;
                }
            }
        });

        web.addJavascriptInterface(new Ponte(), "Android");

        if (estado != null) web.restoreState(estado);
        else web.loadUrl(ORIGEM + "index.html");
    }

    /** Entrega os arquivos de assets/ como se viessem de um servidor. */
    private WebResourceResponse servirDosAssets(Uri url) {
        if (url == null || !url.toString().startsWith(ORIGEM)) return null;

        String caminho = url.getPath();
        if (caminho == null || caminho.equals("/")) caminho = "/index.html";
        if (caminho.startsWith("/")) caminho = caminho.substring(1);

        try {
            InputStream entrada = getAssets().open(caminho);
            WebResourceResponse r = new WebResourceResponse(tipoDe(caminho), "utf-8", entrada);
            r.setStatusCodeAndReasonPhrase(200, "OK");
            return r;
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Nao encontrado",
                    null, new java.io.ByteArrayInputStream(new byte[0]));
        }
    }

    private String tipoDe(String caminho) {
        String c = caminho.toLowerCase();
        if (c.endsWith(".html")) return "text/html";
        if (c.endsWith(".css")) return "text/css";
        if (c.endsWith(".js")) return "application/javascript";
        if (c.endsWith(".json")) return "application/json";
        if (c.endsWith(".webp")) return "image/webp";
        if (c.endsWith(".jpg") || c.endsWith(".jpeg")) return "image/jpeg";
        if (c.endsWith(".png")) return "image/png";
        if (c.endsWith(".svg")) return "image/svg+xml";
        return "application/octet-stream";
    }

    @Override
    protected void onActivityResult(int pedido, int resultado, Intent dados) {
        if (pedido != PEDIDO_ARQUIVO) {
            super.onActivityResult(pedido, resultado, dados);
            return;
        }
        if (retornoArquivo == null) return;
        Uri[] uris = null;
        if (resultado == RESULT_OK && dados != null && dados.getData() != null) {
            uris = new Uri[]{dados.getData()};
        }
        retornoArquivo.onReceiveValue(uris);
        retornoArquivo = null;
    }

    /** Ponte para o JS salvar o relatório em Downloads. */
    private class Ponte {
        @JavascriptInterface
        public void salvarRelatorio(String nome, String conteudo) {
            try {
                gravar(nome, conteudo);
                runOnUiThread(() -> aviso("Relatório salvo em Downloads: " + nome));
            } catch (Exception e) {
                runOnUiThread(() -> aviso("Não consegui salvar: " + e.getMessage()));
            }
        }
    }

    private void gravar(String nome, String conteudo) throws IOException {
        byte[] bytes = conteudo.getBytes(StandardCharsets.UTF_8);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ContentValues v = new ContentValues();
            v.put(MediaStore.Downloads.DISPLAY_NAME, nome);
            v.put(MediaStore.Downloads.MIME_TYPE, "text/markdown");
            v.put(MediaStore.Downloads.IS_PENDING, 1);
            Uri destino = getContentResolver()
                    .insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (destino == null) throw new IOException("sem destino em Downloads");
            try (OutputStream saida = getContentResolver().openOutputStream(destino)) {
                if (saida == null) throw new IOException("sem fluxo de escrita");
                saida.write(bytes);
            }
            v.clear();
            v.put(MediaStore.Downloads.IS_PENDING, 0);
            getContentResolver().update(destino, v, null, null);
        } else {
            File pasta = Environment
                    .getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
            if (!pasta.exists() && !pasta.mkdirs()) throw new IOException("sem pasta Downloads");
            try (FileOutputStream saida = new FileOutputStream(new File(pasta, nome))) {
                saida.write(bytes);
            }
        }
    }

    private void aviso(String texto) {
        Toast.makeText(this, texto, Toast.LENGTH_LONG).show();
    }

    @Override
    public boolean onKeyDown(int codigo, KeyEvent evento) {
        if (codigo == KeyEvent.KEYCODE_BACK && web.canGoBack()) {
            web.goBack();
            return true;
        }
        return super.onKeyDown(codigo, evento);
    }

    @Override
    protected void onSaveInstanceState(Bundle estado) {
        super.onSaveInstanceState(estado);
        web.saveState(estado);
    }
}
