import { STORAGE_KEYS } from '../constants/storage';

/**
 * Cliente HTTP base do STIZY.
 *
 * A URL do servidor vem do .env (VITE_API_URL, ex.: http://localhost:8080 - sem "/api" no final).
 * Todas as rotas do back-end começam com /api, então o prefixo é colocado aqui, em um só lugar:
 * os serviços chamam requisicao('GET', '/negocios') e a chamada vai para .../api/negocios.
 * RNF03: sempre HTTPS em produção.
 */
const SERVIDOR = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/+$/, '');
const API_URL = SERVIDOR.endsWith('/api') ? SERVIDOR : `${SERVIDOR}/api`;

/** Evento disparado quando o token expira/é inválido: o AuthContext escuta e faz logout. */
export const EVENTO_SESSAO_EXPIRADA = 'stizy:sessao-expirada';

function lerToken() {
    try {
        return localStorage.getItem(STORAGE_KEYS.TOKEN);
    } catch {
        return null;
    }
}

/**
 * Faz a chamada e devolve o JSON da resposta.
 * Em erro lança Error com:
 *   .status  -> código HTTP (0 = servidor fora do ar)
 *   .message -> mensagem da API ({ erro }) ou uma genérica
 *   .campos  -> erros de validação por campo (400), quando houver
 */
export async function requisicao(metodo, caminho, corpo) {
    const token = lerToken();

    let resposta;
    try {
        resposta = await fetch(`${API_URL}${caminho}`, {
            method: metodo,
            headers: {
                ...(corpo !== undefined ? { 'Content-Type': 'application/json' } : {}),
                // RNF03: autenticação das requisições via JWT
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
        });
    } catch {
        const erro = new Error('Não foi possível falar com o servidor. Verifique se a API está rodando.');
        erro.status = 0;
        throw erro;
    }

    // Respostas sem corpo (204)
    const texto = resposta.status === 204 ? '' : await resposta.text();
    let dados = null;
    if (texto) {
        try { dados = JSON.parse(texto); } catch { dados = null; }
    }

    if (!resposta.ok) {
        // Token vencido (120 min) ou inválido: encerra a sessão e volta ao login
        if (resposta.status === 401 && token) {
            window.dispatchEvent(new Event(EVENTO_SESSAO_EXPIRADA));
        }
        const erro = new Error(dados?.erro || 'Falha na requisição');
        erro.status = resposta.status;
        erro.campos = dados?.campos;
        throw erro;
    }

    return dados;
}

/** Erro para funcionalidades da interface que ainda não têm rota no back-end. */
export function naoDisponivel(funcionalidade) {
    const erro = new Error(`${funcionalidade} ainda não está disponível nesta versão do STIZY.`);
    erro.status = 501;
    return erro;
}
