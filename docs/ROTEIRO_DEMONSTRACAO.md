# Roteiro da demonstração do STIZY

Duração sugerida: **10 a 12 minutos** de demonstração + perguntas.
Divisão sugerida: **João** conduz as telas, **David** explica a API e as regras, **Ian** explica o banco e a prevenção de conflitos.

## Antes de começar (no dia, 15 min antes)

1. Subir o banco, a API e o front (ver "Como executar" no [README](../README.md)), com um `JWT_SECRET` fixo.
2. Rodar `bash docs/popular_dados_demo.sh` (contas de teste, senha `stizy12345`).
3. Conferir: http://localhost:8080/api/health responde `UP`, e o login com `cliente@teste.com` funciona.
4. Abrir **duas janelas** do navegador lado a lado: uma normal (cliente) e uma anônima (provedor).
5. Deixar um terminal aberto na pasta `backend` para mostrar os testes, se der tempo.
6. Plano B: se a rede ou a máquina falharem, ter prints ou um vídeo curto de cada etapa abaixo.

## 1. O problema (1 min) — quem apresentar o projeto

- Pequenos negócios (barbeiro, manicure, personal) marcam horário por mensagem, caderno ou planilha.
- Resultado: horários duplicados, faltas e tempo perdido respondendo "tem horário amanhã?".
- O STIZY deixa o cliente ver os horários livres e reservar sozinho, sem conflito.

## 2. O provedor configura o negócio (2 min) — janela anônima

1. Login com **provedor@teste.com**. Cai direto na **Agenda do dia**.
2. Menu **Meu negócio** → aba **Serviços**: mostrar os serviços com preço e duração; criar um ("Sobrancelha, 15 min, R$ 12,50").
3. Aba **Horários**: mostrar a grade com a pausa do almoço (duas faixas no mesmo dia). Tirar a tarde de sábado e salvar.
4. Aba **Dados do negócio**: mostrar o **link público** e clicar em **Copiar**.

> Fala técnica (David): cada tela chama a API REST (`/api/servicos`, `/api/provedor/horarios`); o back-end valida
> (duração, preço, faixas que se cruzam) e só o próprio profissional mexe nos dados dele (JWT + papel).

## 3. O cliente agenda pelo link (3 min) — janela normal

1. Colar o link público **sem estar logado**: a página do negócio abre. O serviço desativado não aparece.
2. Escolher "Corte masculino" → **Escolher horário** → o sistema pede login → entrar com **cliente@teste.com** → volta direto para os horários.
3. Mostrar os dias e os horários: os que já passaram e os ocupados aparecem riscados. Explicar que só aparecem horários
   em que o serviço inteiro cabe (um serviço de 60 min não começa às 11:30 se o almoço é às 12:00).
4. Escolher um horário → **Pagar no local** → **Confirmar agendamento** → "Tudo certo!".
5. Menu **Agenda**: o horário aparece em "Seus agendamentos".

## 4. Sem conflito, nem com pressa (2 min) — Ian

1. Na janela do provedor, abrir **Agenda** no mesmo dia: o horário reservado aparece com o nome do cliente, e o "Previsto" do dia subiu.
2. Tentar reservar **o mesmo horário** com outra conta (ou mostrar o teste automatizado):
   a API responde **409** e a tela avisa "Esse horário acabou de ser reservado por outra pessoa".
3. Explicar: quem garante é o **PostgreSQL** (restrição `EXCLUDE` em `agendamentos`), não só o código Java.
   O teste `ReservasSimultaneasTest` dispara 20 reservas ao mesmo tempo para o mesmo horário: exatamente 1 é aceita.

## 5. Cancelar, remarcar, ausências (2 min)

1. Cliente: **Agenda** → **Remarcar** → escolher outro horário → "Seu horário foi remarcado e o anterior foi liberado".
2. Cliente: **Cancelar** → o horário volta a ficar livre para outros clientes.
3. Provedor: **Bloquear** um horário livre da agenda; **Registrar ausência ou férias** de dois dias → os dias ficam todos bloqueados.

## 6. Gestão do provedor (1 min)

1. **Clientes**: lista de quem já agendou, com faltas e valor gasto; clicar para ver o histórico.
2. **Folha de pagamento**: ganhos do período (atendimentos concluídos), por serviço, e a taxa de 8% calculada.

## 7. Qualidade e encerramento (1 min)

- Testes: `./mvnw test` → **39 testes** de integração da API no banco real; `docs/testes_banco.sql` → **52 testes** das regras do banco.
- Funciona no celular (layout com barra inferior) e no computador.
- Próximos passos (fora do MVP): pagamento online, produtos com estoque, chat e avaliações.

## Perguntas prováveis

| Pergunta | Resposta curta |
| --- | --- |
| E se duas pessoas clicarem no mesmo horário ao mesmo tempo? | O banco recusa a segunda (restrição `EXCLUDE`); a API devolve 409 e a tela pede outro horário. |
| Como funciona o fuso horário? | Agendamentos ficam em UTC no banco; a grade do negócio fica na hora local (Recife); o front mostra no fuso do usuário. |
| A senha fica salva? | Só o hash BCrypt. O login devolve um JWT que vale 120 minutos. |
| Por que não tem pagamento online? | Ficou fora do escopo do MVP (README); a tela já existe no protótipo. |
| O que é LGPD aqui? | Coletamos só o essencial: sem CPF, foto opcional, aceite dos termos registrado com data. |

## Checklist do ensaio

- [ ] Roteiro cronometrado (meta: 12 min)
- [ ] Cada integrante ensaiou a sua parte
- [ ] Dados de demonstração recriados no computador da apresentação
- [ ] Plano B (prints ou vídeo) salvo fora da máquina
