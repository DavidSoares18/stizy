# 📅 STIZY

**Seu horário, sem complicação.**

> Sistema web de agendamento para pequenos negócios, desenvolvido como projeto acadêmico da disciplina de **Gerência de Projetos de Software**.

## 📖 Sobre o projeto

O **STIZY** tem como objetivo facilitar o agendamento de serviços para pequenos negócios e profissionais autônomos, como barbeiros, manicures e personal trainers.

Em vez de depender de mensagens, cadernos ou planilhas, o profissional poderá cadastrar seus serviços e definir os horários de atendimento. Os clientes poderão consultar os horários disponíveis e realizar agendamentos diretamente pelo sistema.

O projeto busca reduzir conflitos de horários, simplificar o gerenciamento da agenda e melhorar a experiência de clientes e profissionais.

## 🎯 Objetivos

- Permitir que clientes agendem serviços de forma simples e autônoma.
- Oferecer aos profissionais uma visão organizada da agenda diária e semanal.
- Evitar reservas duplicadas ou sobrepostas.
- Possibilitar o cancelamento e a remarcação de atendimentos.
- Centralizar as informações de serviços, horários e agendamentos.

## 👥 Público-alvo

- **Profissionais e donos de pequenos negócios:** cadastram serviços, definem sua disponibilidade e gerenciam os atendimentos.
- **Clientes:** consultam horários livres, agendam, cancelam e remarcam serviços.

## ✅ Funcionalidades do MVP

- [x] Cadastro e login de clientes e profissionais.
- [x] Cadastro e gerenciamento de serviços (nome, duração e preço).
- [x] Configuração dos horários de funcionamento dos profissionais.
- [x] Consulta de serviços, datas e horários disponíveis.
- [x] Criação e confirmação de agendamentos.
- [x] Bloqueio automático de horários ocupados, evitando conflitos.
- [x] Painel profissional com agenda do dia (a API também tem a visão da semana).
- [x] Cancelamento e remarcação de agendamentos.

### 💡 Melhorias futuras

Estas funcionalidades **não faziam parte do compromisso inicial do MVP**. Situação atual:

- [x] Lembretes de agendamento por e-mail (precisa de um servidor SMTP; ver [docs/API.md](docs/API.md)).
- [x] Histórico de atendimentos por cliente.
- [x] Relatórios de atendimentos e faturamento (tela "Folha de pagamento").
- [x] Link público do profissional para agendamentos.
- [x] Bloqueio de dias de folga e férias.

**Fora do escopo atual:** pagamentos online e integração com WhatsApp.

## 🛠️ Tecnologias

| Camada | Tecnologia |
| --- | --- |
| Front-end | React 19, React Router 7, Vite 7, lucide-react (ícones) |
| Back-end e APIs | Java 21, Spring Boot 4 (Web MVC, Data JPA, Validation, Security com JWT, Mail) |
| Banco de dados | PostgreSQL 17, migrações com Flyway |
| Testes | JUnit 5 + testes de integração por HTTP no banco `stizy_test`; testes das regras do banco em SQL |
| Hospedagem / deploy | A definir |

## 🧱 Arquitetura

```text
Navegador (React, porta 5173)
   │  páginas (src/pages) → hooks → services (src/services) → fetch + JWT
   ▼
API REST (Spring Boot, porta 8080, rotas /api/...)
   │  controller → service (regras) → repository (JPA)
   ▼
PostgreSQL 17 (Flyway aplica backend/src/main/resources/db/migration)
```

- **Front-end** (`frontend/`): as telas nunca chamam `fetch` direto; tudo passa por `src/services/`, que conversa com a API.
- **Back-end** (`backend/`): um pacote por assunto (`autenticacao`, `negocio`, `servico`, `horario`, `disponibilidade`,
  `agendamento`, `agenda`, `bloqueio`, `historico`, `relatorio`, `lembrete`).
- **Banco:** a regra "o mesmo profissional nunca tem dois agendamentos ativos que se cruzam" é garantida pelo próprio
  PostgreSQL (restrição `EXCLUDE`), mesmo com reservas simultâneas. Instantes ficam em UTC; a grade semanal, na hora local do negócio.

Documentação técnica:

- [docs/API.md](docs/API.md): todas as rotas, formatos, erros e variáveis de ambiente.
- [docs/BANCO_DE_DADOS.md](docs/BANCO_DE_DADOS.md): tabelas, regras e migrações.
- [docs/ROTEIRO_DEMONSTRACAO.md](docs/ROTEIRO_DEMONSTRACAO.md): roteiro da apresentação.
- [frontend/docs/INTEGRACAO.md](frontend/docs/INTEGRACAO.md): como o front fala com a API.

## 👨‍💻 Equipe e responsabilidades

| Integrante | Área | Responsabilidades |
| --- | --- | --- |
| **David** | Back-end e integração de APIs | Regras de negócio, autenticação, endpoints, validações e integração entre os componentes. |
| **João** | Front-end | Protótipos, interfaces de clientes e profissionais, responsividade e consumo das APIs. |
| **Ian** | Banco de dados | Modelagem, tabelas, relacionamentos, persistência, consultas e integridade dos dados. |

A integração e os testes completos do sistema são responsabilidades compartilhadas pela equipe.

## 🗓️ Cronograma

**Período:** 19 de outubro a 18 de dezembro de 2026.  
**Organização:** 9 semanas, com entregas de acompanhamento às sextas-feiras.

| Semana | Período | Entrega planejada |
| --- | --- | --- |
| 1 | 19 a 23/10 | Requisitos, arquitetura inicial, protótipos e modelagem do banco. |
| 2 | 26 a 30/10 | Estrutura do projeto, cadastro e autenticação. |
| 3 | 02 a 06/11 | Cadastro de serviços e horários de funcionamento. |
| 4 | 09 a 13/11 | Consulta e cálculo de horários disponíveis. |
| 5 | 16 a 20/11 | Criação de agendamentos e prevenção de conflitos. |
| 6 | 23 a 27/11 | Painel da agenda, cancelamento e remarcação. |
| 7 | 30/11 a 04/12 | Integração completa, testes e validação do MVP. |
| 8 | 07 a 11/12 | Publicação, documentação e ajustes. |
| 9 | 14 a 18/12 | Revisão, demonstração e entrega final. |

> **Meta interna:** concluir o MVP até **04/12/2026**, reservando as duas últimas semanas para estabilização, documentação e apresentação.

## 📋 Gestão do projeto

O desenvolvimento será organizado por meio do **GitHub Issues**, **GitHub Projects**, **Milestones** e **Pull Requests**.

Fluxo sugerido do quadro Kanban:

`A fazer → Em andamento → Em revisão → Concluído`

Cada funcionalidade terá uma Issue com responsável, descrição, critérios de aceitação e semana de entrega. As alterações serão desenvolvidas em branches próprias e integradas por Pull Requests.

### 🌿 Padrão de branches (sugestão)

```text
main
feature/backend/nome-da-funcionalidade
feature/frontend/nome-da-funcionalidade
feature/database/nome-da-funcionalidade
fix/descricao-do-erro
```

### 💬 Padrão de commits (sugestão)

```text
feat: implementa cadastro de serviços
fix: corrige validação de horários disponíveis
docs: atualiza documentação da API
test: adiciona testes de agendamento
```

## 🚀 Como executar

**Pré-requisitos:** Java 21, Node.js 20 ou mais novo e Docker (ou um PostgreSQL 17 instalado na máquina).

1. **Banco de dados**

   ```bash
   docker compose up -d
   ```

   Sem Docker: crie o usuário e os bancos com `psql -U postgres -h localhost -f docs/criar_banco_local.sql`.
   Para os testes automatizados também é preciso o banco `stizy_test` (o script acima já cria).

2. **API** (porta 8080). O `JWT_SECRET` é obrigatório; use sempre o mesmo valor em desenvolvimento:

   ```bash
   cd backend
   export JWT_SECRET=$(echo -n "chave-de-desenvolvimento-com-32-bytes-ou-mais" | base64)
   ./mvnw spring-boot:run
   ```

   No Windows (PowerShell): `$env:JWT_SECRET="Y2hhdmUtZGUtZGVzZW52b2x2aW1lbnRvLWNvbS0zMi1ieXRlcy1vdS1tYWlz"` e depois `.\mvnw spring-boot:run`.
   O Flyway cria as tabelas na primeira execução. Teste: http://localhost:8080/api/health

3. **Dados de demonstração** (opcional; com a API rodando):

   ```bash
   bash docs/popular_dados_demo.sh
   ```

   Cria `cliente@teste.com`, `provedor@teste.com` e `salao@teste.com`, todos com a senha `stizy12345`.

4. **Front-end** (porta 5173):

   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm run dev
   ```

   Abra http://localhost:5173. Na tela de login, os botões "Conta de cliente" e "Conta de provedor" preenchem as contas de demonstração.

### Testes

```bash
cd backend && ./mvnw test                                                  # API + banco (usa o banco stizy_test)
docker exec -i stizy-postgres psql -U stizy -d stizy < docs/testes_banco.sql  # regras do banco
cd frontend && npm run lint && npm run build                               # front-end
```

## 📌 Status

**🟢 MVP concluído e integrado (front-end, API e banco).** Em andamento: publicação para demonstração, validação com usuários e entrega final.

Telas que existem no protótipo mas ainda **não têm back-end** (mostram lista vazia ou um aviso): produtos e estoque,
compras, chat, notificações, avaliações, pagamento online pelo STIZY e cobrança da taxa de 8%.

## 🎓 Contexto acadêmico

Projeto desenvolvido por **David, João e Ian** para a disciplina de **Gerência de Projetos de Software**, com foco em planejamento, divisão de responsabilidades, desenvolvimento colaborativo, acompanhamento de entregas e construção de um produto mínimo viável.

---

**STIZY** — Seu horário, sem complicação.