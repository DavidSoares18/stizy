import { naoDisponivel } from './api';

/**
 * Chat interno entre cliente e provedor (RF09, RF16) e notificações.
 *
 * O back-end ainda não tem conversas nem notificações (não fazem parte do MVP):
 * as listas ficam vazias e enviar mensagem avisa que a função não está disponível.
 * Formatos previstos quando as rotas existirem:
 *   GET  /api/conversas                      -> { id, interlocutorNome, ultimaMensagem, ultimaEmUtc, naoLidas }[]
 *   GET  /api/conversas/:id/mensagens        -> { id, texto, enviadaPorMim, enviadaEmUtc }[]
 *   POST /api/conversas/:id/mensagens        body: { texto }
 *   GET  /api/notificacoes                   -> { id, tipo, titulo, descricao, lida }[]
 */

export async function listarConversas() {
    return [];
}

export async function listarMensagens(conversaId) {
    void conversaId;
    return [];
}

export async function enviarMensagem(conversaId, texto) {
    void conversaId; void texto;
    throw naoDisponivel('O chat');
}

export async function listarNotificacoes() {
    return [];
}
