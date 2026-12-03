import { naoDisponivel, requisicao } from './api';

/**
 * Área do provedor: agenda, bloqueios, produtos/estoque e folha de pagamento.
 * Todas as rotas de /api/provedor exigem login com papel PROFISSIONAL.
 */

/** Tamanho de cada linha da agenda (stizy.agenda.intervalo-minutos no back-end) */
const MINUTOS_POR_LINHA = 30;

/** Hora local "HH:mm" de um instante UTC */
const horaLocal = (iso) => new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

/**
 * Agenda do dia (RF06). GET /api/provedor/agenda?data=AAAA-MM-DD
 * Resposta: {
 *   resumo: { atendimentos, horariosLivres, previsto },
 *   proximo: Agendamento | null,
 *   horarios: { hora, inicioUtc, livre, situacao: 'livre'|'ocupado'|'bloqueado'|'passado',
 *               agendamentoId?, clienteNome?, servico?, pagamento?, valor? }[]
 * }
 */
export async function obterAgendaDoDia(dataIso) {
    const agenda = await requisicao('GET', `/provedor/agenda?data=${dataIso}`);
    const p = agenda.proximo;
    return {
        resumo: {
            atendimentos: agenda.resumo.atendimentos,
            horariosLivres: agenda.resumo.horariosLivres,
            previsto: Number(agenda.resumo.previsto ?? 0),
        },
        proximo: p ? { clienteNome: p.clienteNome, hora: horaLocal(p.inicioUtc), servico: p.titulo, pagamento: p.pagamento } : null,
        horarios: agenda.horarios.map((h) => ({ ...h, valor: h.valor != null ? Number(h.valor) : null })),
    };
}

/** Detalhes de um atendimento. GET /api/provedor/agendamentos/:id */
export async function obterAtendimento(id) {
    const a = await requisicao('GET', `/provedor/agendamentos/${encodeURIComponent(id)}`);
    return { clienteNome: a.clienteNome, servico: a.titulo, hora: horaLocal(a.inicioUtc), pagamento: a.pagamento, valor: Number(a.valor) };
}

/** PUT /api/provedor/agendamentos/:id/concluir */
export async function concluirAtendimento(id) {
    return requisicao('PUT', `/provedor/agendamentos/${encodeURIComponent(id)}/concluir`);
}

/** Cliente não compareceu: status FALTOU. PUT /api/provedor/agendamentos/:id/faltou */
export async function marcarFalta(id) {
    return requisicao('PUT', `/provedor/agendamentos/${encodeURIComponent(id)}/faltou`);
}

/**
 * Bloquear um horário livre (RF17): bloqueia a linha inteira da agenda.
 * POST /api/provedor/bloqueios   body: { inicio, fim, motivo }  (instantes UTC)
 */
export async function bloquearHorario(inicioUtc, minutos = MINUTOS_POR_LINHA) {
    const inicio = new Date(inicioUtc);
    const fim = new Date(inicio.getTime() + minutos * 60_000);
    return requisicao('POST', '/provedor/bloqueios', {
        inicio: inicio.toISOString(),
        fim: fim.toISOString(),
        motivo: 'Bloqueado pela agenda',
    });
}

/**
 * Registrar ausência/férias (RF14) - bloqueia a agenda nos dias do período (inclusive).
 * POST /api/provedor/ausencias   body: { dataInicio, dataFim, motivo? }  (datas AAAA-MM-DD)
 */
export async function registrarAusencia({ inicio, fim, motivo }) {
    return requisicao('POST', '/provedor/ausencias', { dataInicio: inicio, dataFim: fim, motivo: motivo || null });
}

/**
 * Produtos e estoque (RF19).
 * O back-end ainda não tem produtos (o MVP é de agendamento): a lista fica vazia.
 */
export async function listarProdutosDoProvedor() {
    return [];
}

export async function salvarProduto(produto) {
    void produto;
    throw naoDisponivel('O cadastro de produtos');
}

/** AAAA-MM-DD no fuso local */
const paraIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Período da folha -> intervalo de datas (inclusive) */
function intervaloDoPeriodo(periodo, hoje = new Date()) {
    if (periodo === 'dia') return { inicio: hoje, fim: hoje };
    if (periodo === 'ano') return { inicio: new Date(hoje.getFullYear(), 0, 1), fim: new Date(hoje.getFullYear(), 11, 31) };
    return { inicio: new Date(hoje.getFullYear(), hoje.getMonth(), 1), fim: new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0) };
}

/** Taxa da plataforma sobre os ganhos (RF18) */
const TAXA_STIZY = 0.08;
const arredondar = (v) => Math.round(v * 100) / 100;

/**
 * Folha de pagamento (RF15, RF18), montada a partir do relatório do back-end (EXTRA-05).
 * GET /api/provedor/relatorios?inicio=AAAA-MM-DD&fim=AAAA-MM-DD
 *   -> { faturamento (concluídos), previsto, porServico: { nome, atendimentos, faturamento }[] ... }
 * Ganhos = faturamento dos atendimentos concluídos no período. Todos os pagamentos são presenciais
 * (pagamento online fora do MVP). A taxa de 8% é só exibida: ainda não há cobrança no back-end.
 */
export async function obterFolha(periodo) {
    const hoje = new Date();
    const { inicio, fim } = intervaloDoPeriodo(periodo, hoje);
    const r = await requisicao('GET', `/provedor/relatorios?inicio=${paraIso(inicio)}&fim=${paraIso(fim)}`);

    const ganhos = Number(r.faturamento ?? 0);
    const taxaStizy = arredondar(ganhos * TAXA_STIZY);
    const formatoTitulo = periodo === 'dia'
        ? { day: 'numeric', month: 'long', year: 'numeric' }
        : periodo === 'ano' ? { year: 'numeric' } : { month: 'long', year: 'numeric' };

    return {
        referenciaTitulo: new Intl.DateTimeFormat('pt-BR', formatoTitulo).format(hoje),
        ganhos,
        taxaStizy,
        liquido: arredondar(ganhos - taxaStizy),
        previsto: Number(r.previsto ?? 0),
        totalAgendamentos: r.totalAgendamentos,
        porServico: (r.porServico || []).map((s) => ({ nome: s.nome, atendimentos: s.atendimentos, valor: Number(s.faturamento) })),
        porFormaPagamento: { online: 0, presencial: ganhos },
        taxa: { valor: taxaStizy, vencimento: null, paga: false },
    };
}

/** Pagar a taxa mensal de 8% à plataforma: ainda não há rota no back-end. */
export async function pagarTaxa(referencia) {
    void referencia;
    throw naoDisponivel('O pagamento da taxa');
}

// ----- Meu negócio: serviços, horários e dados (STZ-15, STZ-16, EXTRA-02) -----

const paraServico = (s) => ({ id: s.id, nome: s.nome, duracaoMin: s.duracaoMinutos, preco: Number(s.preco), ativo: s.ativo });

/** Todos os serviços do provedor, ativos e desativados. GET /api/servicos */
export async function listarMeusServicos() {
    return (await requisicao('GET', '/servicos')).map(paraServico);
}

/** Cria (POST /api/servicos) ou edita (PUT /api/servicos/:id). body: { nome, duracaoMinutos, preco } */
export async function salvarServico({ id, nome, duracaoMin, preco }) {
    const corpo = { nome, duracaoMinutos: duracaoMin, preco };
    const salvo = id
        ? await requisicao('PUT', `/servicos/${encodeURIComponent(id)}`, corpo)
        : await requisicao('POST', '/servicos', corpo);
    return paraServico(salvo);
}

/** Desativação lógica (DELETE /api/servicos/:id) e reativação (PATCH /api/servicos/:id/ativar) */
export async function alterarAtivoServico(id, ativo) {
    return ativo
        ? requisicao('PATCH', `/servicos/${encodeURIComponent(id)}/ativar`)
        : requisicao('DELETE', `/servicos/${encodeURIComponent(id)}`);
}

/**
 * Grade semanal. GET /api/provedor/horarios
 * Devolve { [diaSemana 1..7]: [{ inicio: 'HH:mm', fim: 'HH:mm' }] }
 */
export async function obterGradeSemanal() {
    const faixas = await requisicao('GET', '/provedor/horarios');
    const grade = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [] };
    for (const f of faixas) {
        grade[f.diaSemana].push({ inicio: String(f.horaInicio).slice(0, 5), fim: String(f.horaFim).slice(0, 5) });
    }
    Object.values(grade).forEach((lista) => lista.sort((a, b) => a.inicio.localeCompare(b.inicio)));
    return grade;
}

/** Substitui a grade inteira. PUT /api/provedor/horarios  body: { faixas: [{ diaSemana, horaInicio, horaFim }] } */
export async function salvarGradeSemanal(grade) {
    const faixas = Object.entries(grade).flatMap(([dia, lista]) =>
        lista.map((f) => ({ diaSemana: Number(dia), horaInicio: f.inicio, horaFim: f.fim })));
    return requisicao('PUT', '/provedor/horarios', { faixas });
}

/** Negócio do provedor logado (null se ainda não cadastrou). GET /api/provedor/negocio */
export async function obterMeuNegocio() {
    try {
        return await requisicao('GET', '/provedor/negocio');
    } catch (e) {
        if (e.status === 404) return null;
        throw e;
    }
}

/** Cria ou atualiza o negócio. PUT /api/provedor/negocio */
export async function salvarMeuNegocio(dados) {
    return requisicao('PUT', '/provedor/negocio', dados);
}

// ----- Clientes e histórico (EXTRA-03) -----

/** GET /api/provedor/clientes -> { clienteId, nome, email, agendamentos, concluidos, faltas, cancelados, valorGasto, ultimoAtendimento, proximoAgendamento }[] */
export async function listarClientes() {
    return (await requisicao('GET', '/provedor/clientes')).map((c) => ({ ...c, valorGasto: Number(c.valorGasto) }));
}

/** GET /api/provedor/clientes/:id/historico -> { cliente, agendamentos[] } */
export async function obterHistoricoCliente(clienteId) {
    return requisicao('GET', `/provedor/clientes/${encodeURIComponent(clienteId)}/historico`);
}
