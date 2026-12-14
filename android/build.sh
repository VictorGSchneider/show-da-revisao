#!/usr/bin/env bash
# Show da Revisão — Copyright (c) 2026 Victor Gabriel Schneider
# Licenciado sob a Licença MIT. Veja LICENSE na raiz do projeto.

# Monta o APK do Show da Revisão sem Gradle e sem internet.
# Usa apenas aapt2, javac, d8, zipalign e apksigner do SDK Android.

set -euo pipefail
cd "$(dirname "$0")"

SDK="${ANDROID_HOME:-$HOME/Android/Sdk}"
BT="$(ls -d "$SDK"/build-tools/* 2>/dev/null | sort -V | tail -1)"
PLAT="$(ls -d "$SDK"/platforms/* 2>/dev/null | sort -V | tail -1)"
JAR="$PLAT/android.jar"

[ -x "$BT/aapt2" ] || { echo "Erro: aapt2 não encontrado em $BT" >&2; exit 1; }
[ -f "$JAR" ]      || { echo "Erro: android.jar não encontrado em $PLAT" >&2; exit 1; }

echo "SDK:         $SDK"
echo "build-tools: $(basename "$BT")"
echo "plataforma:  $(basename "$PLAT")"

OUT=build
rm -rf "$OUT"; mkdir -p "$OUT/res" "$OUT/classes" "$OUT/dex" "$OUT/assets"

# ---- 1. o jogo vai inteiro para assets/ ----
echo "==> copiando o jogo para assets"
for item in index.html js css img packs; do
  cp -r "../$item" "$OUT/assets/"
done
rm -f "$OUT/assets/packs/_modelo.json"    # modelo é material de autoria, não precisa ir
echo "    $(find "$OUT/assets" -type f | wc -l) arquivos"

# ---- 2. recursos ----
echo "==> compilando recursos"
"$BT/aapt2" compile --dir res -o "$OUT/res.zip"

echo "==> ligando recursos e manifesto"
"$BT/aapt2" link \
  -o "$OUT/base.apk" \
  -I "$JAR" \
  --manifest AndroidManifest.xml \
  -A "$OUT/assets" \
  --java "$OUT" \
  --min-sdk-version 24 \
  --target-sdk-version 34 \
  --version-code 1 \
  --version-name "1.0" \
  "$OUT/res.zip"

# ---- 3. Java -> .class -> .dex ----
echo "==> compilando Java"
javac -source 17 -target 17 -nowarn \
  -classpath "$JAR" \
  -d "$OUT/classes" \
  $(find java "$OUT/br" -name '*.java' 2>/dev/null)

echo "==> gerando dex"
"$BT/d8" --release --min-api 24 --lib "$JAR" \
  --output "$OUT/dex" \
  $(find "$OUT/classes" -name '*.class')

# ---- 4. junta o dex no apk ----
echo "==> empacotando"
cp "$OUT/base.apk" "$OUT/sem-assinatura.apk"
(cd "$OUT/dex" && zip -q -X ../sem-assinatura.apk classes.dex)

# ---- 5. alinhamento e assinatura ----
echo "==> alinhando"
"$BT/zipalign" -f -p 4 "$OUT/sem-assinatura.apk" "$OUT/alinhado.apk"

CHAVE="chave-debug.jks"
if [ ! -f "$CHAVE" ]; then
  echo "==> criando chave de assinatura local"
  keytool -genkeypair -v -keystore "$CHAVE" \
    -alias showdarevisao -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass showrevisao -keypass showrevisao \
    -dname "CN=Show da Revisao, OU=Estudo, O=UNIJUI, L=Ijui, S=RS, C=BR" 2>/dev/null
fi

echo "==> assinando"
"$BT/apksigner" sign \
  --ks "$CHAVE" --ks-pass pass:showrevisao --key-pass pass:showrevisao \
  --out "show-da-revisao.apk" "$OUT/alinhado.apk"

"$BT/apksigner" verify --print-certs "show-da-revisao.apk" | head -3

TAM=$(( $(stat -c%s show-da-revisao.apk) / 1024 ))
echo
echo "APK pronto: $(pwd)/show-da-revisao.apk  (${TAM} KB)"
echo "Instale com: adb install -r show-da-revisao.apk"
echo "Ou copie o arquivo para o celular e abra para instalar."
