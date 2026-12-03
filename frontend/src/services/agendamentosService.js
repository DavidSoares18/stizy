import { naoDisponivel, requisicao } from './api';

/**
 * Agendamentos do cliente (RF05, RF07, RF08, RF13).
 *
 * Agendamento (AgendamentoResponse da API):
 * {
 *   id, titulo (nome do serviço), servicoId, negocioId, negocioNome,
 *   clienteNome, profissionalNome,
 *   inicioUtc, fimUtc (ISO 8601 em UTC - o front converte para o fuso local),
 *   valor, pagamento: 'presencial', tipo: 'servico',
 *   status: 'confirmado' | 'cancelado' | 'concluido' | 'faltou'
 * }
 */

/** Agendamentos futuros e anteriores do cliente (tela Agenda). GET /api/agendamentos */
export async function listarAgendamentos() {
    const dados = await requisicao('GET', '/agendamentos');
    return { proximos: dados?.proximos || [], anteriores: dados?.anteriores || [] };
}

/**
 * Confirma o agendamento e BLOQUEIA o horário (RF07, RNF05).
 * POST /api/agendamentos   body: { negocioId, servicoId, inicioUtc }
 * 201 = confirmado. 409 = horário ocupado (inclusive em reservas simultâneas).
 */
export async function criarAgendamento({ negocioId, servicoId, inicioUtc }) {
    return requisicao('POST', '/agendamentos', { negocioId, servicoId, inicioUtc });
}

/** Cancelar (RF08). DELETE /api/agendamentos/:id  (o registro fica como "cancelado") */
export async function cancelarAgendamento(id) {
    return requisicao('DELETE', `/agendamentos/${encodeURIComponent(id)}`);
}

/** Remarcar (RF08). PUT /api/agendamentos/:id/remarcar   body: { inicioUtc }  (409 se o novo horário estiver ocupado) */
export async function remarcarAgendamento(id, inicioUtc) {
    return requisicao('PUT', `/agendamentos/${encodeURIComponent(id)}/remarcar`, { inicioUtc });
}

/**
 * Compra de produtos (retirar/entregar).
 * Ainda não há produtos nem pedidos no back-end (fora do MVP de agendamento).
 */
export async function criarPedido(dados) {
    void dados;
    throw naoDisponivel('A compra de produtos');
}

/**
 * Solicitação de serviço "a combinar" (RF16).
 * Ainda não há rota no back-end.
 */
export async function solicitarServico(dados) {
    void dados;
    throw naoDisponivel('A solicitação de serviço a combinar');
}

/**
 * Pagamento online pelo STIZY (QR Code / Pix).
 * Fora do escopo do MVP (README: "pagamentos online"): não há rota no back-end.
 * Os negócios chegam com aceitaPagamentoStizy = false, então a tela de pagamento
 * só oferece "Pagar no local".
 */
export async function iniciarPagamentoOnline(dados) {
    void dados;
    return null;
}

export async function consultarPagamento(id) {
    void id;
    throw naoDisponivel('O pagamento online');
}
