#!/usr/bin/env bash
# Procura segredos nos commits entre <base> e <head> do repositório atual.
# Uso: scan-secrets.sh <base> <head>
set -euo pipefail

base=$1
head=$2

version=8.30.0
sha256=79a3ab579b53f71efd634f3aaf7e04a0fa0cf206b7ed434638d1547a2470a66e

# Com um intervalo inválido, o gitleaks examina 0 commits e sai com sucesso.
commits=$(git rev-list --count "$base..$head")
if [ "$commits" -eq 0 ]; then
  echo "Nenhum commit entre $base e $head." >&2
  exit 1
fi

bin=$(mktemp -d)
trap 'rm -rf "$bin"' EXIT
curl -fsSL --retry 3 -o "$bin/gitleaks.tar.gz" \
  "https://github.com/gitleaks/gitleaks/releases/download/v$version/gitleaks_${version}_linux_x64.tar.gz"
echo "$sha256  $bin/gitleaks.tar.gz" | sha256sum --check --quiet
tar -xzf "$bin/gitleaks.tar.gz" -C "$bin" gitleaks

"$bin/gitleaks" git --no-banner --verbose --redact --log-opts="$base..$head"
