#!/usr/bin/env bash
# STIZY: cria dados de demonstração pela própria API (não mexe no banco direto).
# Pode rodar mais de uma vez: contas que já existem são reaproveitadas.
#
# Uso (com a API rodando em http://localhost:8080):
#   bash docs/popular_dados_demo.sh
#   API=http://outro-host:8080 bash docs/popular_dados_demo.sh
#
# Contas criadas (as mesmas dos atalhos "Conta de cliente / Conta de provedor" da tela de login):
#   cliente@teste.com   / stizy12345   (cliente)
#   provedor@teste.com  / stizy12345   (provedor: "Barbearia do Zé", barbearia)
#   salao@teste.com     / stizy12345   (provedor: "Studio Bella", salão)
# Precisa de: curl e python3 (só para ler o JSON).
set -euo pipefail

API="${API:-http://localhost:8080}"
SENHA="stizy12345"

json() { python3 -c "import sys,json; d=json.load(sys.stdin); print(d$1)"; }

chamar() { # metodo caminho token corpo
  local metodo="$1" caminho="$2" token="${3:-}" corpo="${4:-}"
  local args=(-sS -X "$metodo" "$API$caminho" -H 'Content-Type: application/json' -w '\n%{http_code}')
  [[ -n "$token" ]] && args+=(-H "Authorization: Bearer $token")
  [[ -n "$corpo" ]] && args+=(--data "$corpo")
  curl "${args[@]}"
}

conta() { # nome email papel -> imprime o token
  local nome="$1" email="$2" papel="$3" saida status
  saida=$(chamar POST /api/auth/cadastro "" "{\"nome\":\"$nome\",\"email\":\"$email\",\"senha\":\"$SENHA\",\"papel\":\"$papel\",\"aceitouTermos\":true}")
  status=$(tail -n1 <<<"$saida")
  if [[ "$status" != "201" && "$status" != "409" ]]; then
    echo "Falha ao cadastrar $email (HTTP $status): $(head -n -1 <<<"$saida")" >&2; exit 1
  fi
  saida=$(chamar POST /api/auth/login "" "{\"email\":\"$email\",\"senha\":\"$SENHA\"}")
  [[ "$(tail -n1 <<<"$saida")" == "200" ]] || { echo "Falha no login de $email" >&2; exit 1; }
  head -n -1 <<<"$saida" | json "['token']"
}

provedor() { # email nomePessoa nomeNegocio categoria descricao servicos(json lines "nome|min|preco")
  local email="$1" pessoa="$2" negocio="$3" categoria="$4" descricao="$5" servicos="$6" token saida
  token=$(conta "$pessoa" "$email" PROFISSIONAL)
  chamar PUT /api/provedor/negocio "$token" "{\"nome\":\"$negocio\",\"descricao\":\"$descricao\",\"categoria\":\"$categoria\",\"cep\":\"55150000\",\"endereco\":\"Rua das Flores, 120\",\"bairro\":\"Centro\",\"cidade\":\"Belo Jardim, PE\"}" >/dev/null
  # Grade: segunda a sábado, 08:00-12:00 e 13:00-18:00
  local faixas="" dia
  for dia in 1 2 3 4 5 6; do
    faixas+="{\"diaSemana\":$dia,\"horaInicio\":\"08:00\",\"horaFim\":\"12:00\"},{\"diaSemana\":$dia,\"horaInicio\":\"13:00\",\"horaFim\":\"18:00\"},"
  done
  chamar PUT /api/provedor/horarios "$token" "{\"faixas\":[${faixas%,}]}" >/dev/null
  # Serviços (só cria se ainda não houver nenhum)
  saida=$(chamar GET /api/servicos "$token")
  if [[ "$(head -n -1 <<<"$saida" | json '.__len__()')" == "0" ]]; then
    while IFS='|' read -r nome minutos preco; do
      [[ -z "$nome" ]] && continue
      chamar POST /api/servicos "$token" "{\"nome\":\"$nome\",\"duracaoMinutos\":$minutos,\"preco\":$preco}" >/dev/null
    done <<<"$servicos"
  fi
  echo "  provedor $email -> $negocio"
}

echo "API: $API"
chamar GET /api/health >/dev/null || { echo "A API não respondeu em $API" >&2; exit 1; }

conta "Cliente Teste" cliente@teste.com CLIENTE >/dev/null && echo "  cliente cliente@teste.com"
provedor provedor@teste.com "Zé Barbeiro" "Barbearia do Zé" barbearia "Corte masculino, barba e sobrancelha no centro." \
"Corte masculino|30|35.00
Barba|30|25.00
Corte + barba|60|55.00"
provedor salao@teste.com "Bella Souza" "Studio Bella" salao "Escova, corte feminino e manicure." \
"Escova|45|40.00
Manicure|30|30.00"

echo "Pronto. Senha de todas as contas: $SENHA"
