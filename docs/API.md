# API do STIZY

> Back-end: Spring Boot 4 (Java 21), porta **8080**. Todas as rotas começam com **`/api`**.
> Front-end: as chamadas ficam em `frontend/src/services/` (o prefixo `/api` é colocado em `services/api.js`).

## Convenções

- **JSON** no corpo e na resposta.
- **Autenticação:** JWT no cabeçalho `Authorization: Bearer <token>` (vale 120 min). O token é obtido em `POST /api/auth/login`.
- **Papéis:** `CLIENTE` e `PROFISSIONAL`. As rotas `/api/provedor/**` e `/api/servicos/**` exigem `PROFISSIONAL`.
  O profissional também pode agendar com outros profissionais (RF02), nunca consigo mesmo.
- **Datas e horas:**
  - instantes (agendamentos, bloqueios) em **UTC, ISO 8601**: `2026-12-05T16:30:00Z`. O front converte para o fuso do usuário.
  - grade semanal (`horaInicio`, `horaFim`) e o campo `hora` dos horários livres na **hora local do negócio** (`America/Recife`).
  - datas sem hora como `AAAA-MM-DD`.
- **Erros** têm sempre o mesmo formato:

```json
{ "status": 409, "erro": "Horário indisponível: conflita com outro registro", "campos": { "nome": "..." }, "instante": "2026-12-03T22:00:00Z" }
```

| Código | Quando |
| --- | --- |
| 400 | Dados inválidos (`campos` traz o erro de cada campo) ou parâmetro faltando |
| 401 | Sem token, token inválido/vencido ou e-mail/senha errados no login |
| 403 | Papel sem permissão (ex.: cliente em `/api/provedor/**`) |
| 404 | Registro não encontrado (ou de outro usuário) |
| 409 | Conflito: horário ocupado/bloqueado, e-mail já cadastrado, regra de integridade |

## Público (sem login)

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/api/health` | Verificação: `{ aplicacao, status: "UP", mensagem }` |
| POST | `/api/auth/cadastro` | Cria conta. Corpo: `{ nome (3–120), email, senha (8–72), papel, celular?, bairro?, cidade?, aceitouTermos? }`. `201` + `{ id, nome, email, papel }`. `409` se o e-mail já existe |
| POST | `/api/auth/login` | Corpo: `{ email, senha }`. Resposta: `{ token, tipo: "Bearer", expiraEmSegundos, usuario }` |
| GET | `/api/negocios?categoria=&q=` | Lista negócios (filtro por slug de categoria e/ou texto) |
| GET | `/api/negocios/busca?q=` | Busca por nome/descrição do negócio ou nome de serviço |
| GET | `/api/negocios/{id}` | Detalhe: `{ id, nome, descricao, categoria, tipo, cep, endereco, complemento, bairro, cidade, linkPublico }` |
| GET | `/api/negocios/{id}/servicos` | Serviços **ativos**: `{ id, nome, duracaoMinutos, preco, ativo }[]` |
| GET | `/api/negocios/{id}/funcionamento` | Grade semanal do negócio |
| GET | `/api/negocios/{id}/horarios?data=AAAA-MM-DD&servicoId=` | Horários do dia para o serviço: `{ hora, inicioUtc, fimUtc, livre, situacao }[]`; `situacao` = `livre`, `ocupado`, `bloqueado` ou `passado` |

O catálogo é público para o **link de agendamento** (EXTRA-02) funcionar: `linkPublico` aponta para
`<FRONT_URL>/estabelecimento/{id}`, que abre sem login; o login só é pedido ao escolher o horário.

## Usuário logado (cliente ou profissional)

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/api/auth/me` | Dados do usuário do token |
| PUT | `/api/usuarios/me` | Edita `{ nome, email }`. `409` se o e-mail é de outra conta |
| POST | `/api/agendamentos` | Reserva. Corpo: `{ negocioId, servicoId, inicioUtc }`. `201` = confirmado; `409` = horário ocupado (o banco garante, mesmo com reservas simultâneas) |
| GET | `/api/agendamentos` | Agenda do cliente: `{ proximos[], anteriores[] }` (inclui o histórico, EXTRA-03) |
| GET | `/api/agendamentos/{id}` | Um agendamento (do cliente ou do profissional) |
| DELETE | `/api/agendamentos/{id}` | Cancela (o registro fica com status `cancelado` e o horário é liberado) |
| PUT | `/api/agendamentos/{id}/remarcar` | Corpo: `{ inicioUtc }`. `409` se o novo horário estiver ocupado |

Formato de um agendamento:

```json
{
  "id": "…", "titulo": "Barba", "servicoId": "…", "negocioId": "…", "negocioNome": "Barbearia do Zé",
  "clienteId": "…", "clienteNome": "…", "profissionalId": "…", "profissionalNome": "…",
  "inicioUtc": "2026-12-05T16:30:00Z", "fimUtc": "2026-12-05T17:00:00Z", "valor": 25.00,
  "pagamento": "presencial", "tipo": "servico", "status": "confirmado", "canceladoEm": null
}
```

`status`: `confirmado`, `cancelado`, `concluido` ou `faltou`.

## Profissional (papel `PROFISSIONAL`)

| Método | Rota | Descrição |
| --- | --- | --- |
| GET / PUT | `/api/provedor/negocio` | Negócio do profissional (um por conta). O PUT cria na primeira vez e atualiza depois: `{ nome, descricao?, categoria (slug), cep?, endereco?, complemento?, bairro?, cidade? }` |
| GET | `/api/servicos` | Todos os serviços, inclusive desativados |
| POST | `/api/servicos` | Cria `{ nome, duracaoMinutos (1–1440), preco (≥ 0) }` |
| GET / PUT | `/api/servicos/{id}` | Busca / edita |
| DELETE | `/api/servicos/{id}` | Desativa (lógico: o histórico continua) |
| PATCH | `/api/servicos/{id}/ativar` | Reativa |
| GET / PUT | `/api/provedor/horarios` | Grade semanal. PUT substitui tudo: `{ faixas: [{ diaSemana (1=seg … 7=dom), horaInicio: "08:00", horaFim: "12:00" }] }`. Pausa de almoço = duas faixas no mesmo dia |
| GET | `/api/provedor/agenda?data=` | Agenda do dia: `{ data, resumo { atendimentos, horariosLivres, previsto }, proximo, horarios[], agendamentos[] }` |
| GET | `/api/provedor/agenda/semana?data=` | Agenda da semana (segunda a domingo) |
| GET | `/api/provedor/agendamentos?inicio=&fim=` | Agendamentos no período (datas locais, inclusive) |
| GET | `/api/provedor/agendamentos/{id}` | Um agendamento |
| PUT | `/api/provedor/agendamentos/{id}/concluir` | Marca como concluído (só depois do início) |
| PUT | `/api/provedor/agendamentos/{id}/faltou` | Cliente não compareceu (só depois do início) |
| GET | `/api/provedor/bloqueios?inicio=&fim=` | Bloqueios (instantes UTC) |
| POST | `/api/provedor/bloqueios` | Bloqueia um intervalo: `{ inicio, fim, motivo? }`. `409` se houver agendamento no intervalo |
| POST | `/api/provedor/ausencias` | Folga/férias de dias inteiros: `{ dataInicio, dataFim, motivo? }` (EXTRA-01) |
| DELETE | `/api/provedor/bloqueios/{id}` | Remove um bloqueio |
| GET | `/api/provedor/clientes` | Clientes com totais: agendamentos, concluídos, faltas, cancelados, valor gasto (EXTRA-03) |
| GET | `/api/provedor/clientes/{id}/historico` | `{ cliente, agendamentos[] }` |
| GET | `/api/provedor/relatorios?inicio=&fim=` | Relatório do período (padrão: mês atual): faturamento, previsto, ticket médio, comparecimento, por serviço e por dia (EXTRA-05) |

## Lembretes por e-mail (EXTRA-04)

O agendador procura, a cada 5 minutos, agendamentos confirmados que começam nas próximas 24 h e ainda não receberam lembrete.

| Variável | Uso |
| --- | --- |
| `LEMBRETES_HABILITADOS=true` | Liga o agendador (desligado por padrão) |
| `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD` | Servidor SMTP. Sem `SPRING_MAIL_HOST` o e-mail só aparece no log |
| `MAIL_REMETENTE` | Remetente (padrão `nao-responda@stizy.local`) |

## Variáveis de ambiente do back-end

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `JWT_SECRET` | — (**obrigatória**) | Chave em base64 com pelo menos 32 bytes. Use sempre a mesma: trocar desloga todo mundo |
| `DB_URL` / `DB_USER` / `DB_PASSWORD` | `jdbc:postgresql://localhost:5432/stizy` / `stizy` / `stizy_dev` | Banco |
| `PORT` | `8080` | Porta da API |
| `FRONT_URL` | `http://localhost:5173` | Usada no `linkPublico` |
| `CORS_ORIGENS` | `http://localhost:5173` | Origens liberadas no CORS (separadas por vírgula) |
| `AGENDA_FUSO` | `America/Recife` | Fuso da grade semanal |

## Ainda não existe na API

Produtos/estoque, compras, chat, notificações, avaliações, pagamento online e cobrança da taxa de 8%.
As telas correspondentes do front mostram lista vazia ou avisam que a função ainda não está disponível.
