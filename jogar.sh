#!/usr/bin/env bash
# Show da Revisão — Copyright (c) 2026 Victor Gabriel Schneider
# Licenciado sob a Licença MIT. Veja LICENSE na raiz do projeto.

# Sobe um servidor local e abre o quiz no navegador.
# Uso: ./jogar.sh [porta]

set -euo pipefail
cd "$(dirname "$0")"

PORTA="${1:-8000}"

# Escolhe um interpretador Python disponível.
if command -v python3 >/dev/null 2>&1; then
  PY=python3
elif command -v python >/dev/null 2>&1; then
  PY=python
else
  echo "Erro: preciso do python3 para servir os arquivos." >&2
  exit 1
fi

# Procura uma porta livre a partir da pedida.
porta_livre() {
  "$PY" - "$1" <<'PYEOF'
import socket, sys
inicio = int(sys.argv[1])
for porta in range(inicio, inicio + 20):
    with socket.socket() as s:
        try:
            s.bind(("127.0.0.1", porta))
        except OSError:
            continue
        print(porta)
        break
else:
    sys.exit(1)
PYEOF
}

PORTA="$(porta_livre "$PORTA")" || { echo "Erro: nenhuma porta livre entre $PORTA e $((PORTA+19))." >&2; exit 1; }
URL="http://localhost:${PORTA}/"

echo "Quiz de Estudo em ${URL}"
echo "Ctrl+C para encerrar."

# Servidor sem cache: editar um pack vale assim que a pagina recarrega.
"$PY" - "$PORTA" >/dev/null 2>&1 <<'SERVIDOR' &
import functools, http.server, socketserver, sys

class SemCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()
    def log_message(self, *a):
        pass

socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(("127.0.0.1", int(sys.argv[1])), SemCache) as s:
    s.serve_forever()
SERVIDOR
SERVIDOR=$!
trap 'kill "$SERVIDOR" 2>/dev/null || true' EXIT INT TERM

# Dá um instante para o servidor subir antes de abrir o navegador.
sleep 1

if command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$URL" >/dev/null 2>&1 || true
elif command -v open >/dev/null 2>&1; then
  open "$URL" >/dev/null 2>&1 || true
else
  echo "Abra o endereço acima manualmente no navegador."
fi

wait "$SERVIDOR"
