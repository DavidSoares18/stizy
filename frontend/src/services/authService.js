import { requisicao } from './api';
import { STORAGE_KEYS } from '../constants/storage';

/**
 * Autenticação e cadastro (RF01).
 *
 * Fluxo da tela de login: um único formulário. O back-end identifica se a conta
 * é de "cliente" ou "provedor" pelo e-mail e senha, e devolve o papel.
 */

/** O back-end usa papel CLIENTE | PROFISSIONAL; o front usa perfil 'cliente' | 'provedor'. */
export function paraUsuarioDoFront(usuarioApi) {
    if (!usuarioApi) return null;
    return {
        id: usuarioApi.id,
        nome: usuarioApi.nome,
        email: usuarioApi.email,
        papel: usuarioApi.papel,
        perfil: usuarioApi.papel === 'PROFISSIONAL' ? 'provedor' : 'cliente',
    };
}

/**
 * Entrar na conta.
 * POST /api/auth/login   body: { email, senha }
 * Resposta: { token, tipo, expiraEmSegundos, usuario: { id, nome, email, papel } }
 * Devolve: { token, usuario: { id, nome, email, perfil } } (o AuthContext guarda no localStorage)
 */
export async function entrar(email, senha) {
    const resposta = await requisicao('POST', '/auth/login', { email, senha });
    return { token: resposta.token, usuario: paraUsuarioDoFront(resposta.usuario) };
}

/**
 * Cadastro de cliente (2 passos).
 * POST /api/auth/cadastro  body: { nome, email, senha, papel: 'CLIENTE', celular, bairro, cidade, aceitouTermos }
 * Depois do cadastro já faz o login e devolve a sessão.
 * RNF06 (LGPD): coletar apenas o essencial (sem CPF); a foto ainda não é enviada.
 */
export async function cadastrarCliente(dados) {
    const email = dados.email.trim();
    await requisicao('POST', '/auth/cadastro', {
        nome: dados.nome.trim(),
        email,
        senha: dados.senha,
        papel: 'CLIENTE',
        celular: dados.celular,
        bairro: dados.bairro.trim(),
        cidade: dados.cidade.trim(),
        aceitouTermos: !!dados.aceitouTermos,
    });
    return entrar(email, dados.senha);
}

// ----- Cadastro do provedor -----

const DIA_SEMANA = { seg: 1, ter: 2, qua: 3, qui: 4, sex: 5, sab: 6, dom: 7 };

/** "30 min" | "1 hora" | "1h30" | "45" -> minutos (ou null) */
export function duracaoEmMinutos(texto) {
    const t = String(texto || '').toLowerCase().replace(',', '.');
    const horas = t.match(/(\d+(?:\.\d+)?)\s*h/);
    const minutos = t.match(/(\d+)\s*(?:min|m\b)/) || (!horas && t.match(/(\d+)/));
    const depoisDoH = t.match(/h\s*(\d+)/);
    let total = 0;
    if (horas) total += Math.round(parseFloat(horas[1]) * 60);
    if (depoisDoH) total += parseInt(depoisDoH[1], 10);
    else if (minutos) total += parseInt(minutos[1], 10);
    return total > 0 ? total : null;
}

/** "35,50" | "35.50" | "1.234,56" -> 35.5 */
export function precoEmNumero(texto) {
    const t = String(texto ?? '').trim();
    if (!t) return null;
    const normalizado = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t;
    const valor = Number(normalizado);
    return Number.isFinite(valor) ? valor : null;
}

/** Monta as faixas semanais (com a pausa do almoço) para PUT /api/provedor/horarios */
export function montarFaixas(dados) {
    const faixas = [];
    for (const dia of dados.dias) {
        const diaSemana = DIA_SEMANA[dia];
        if (!diaSemana) continue;
        if (dados.temIntervalo) {
            faixas.push({ diaSemana, horaInicio: dados.abre, horaFim: dados.intervaloDe });
            faixas.push({ diaSemana, horaInicio: dados.intervaloAte, horaFim: dados.fecha });
        } else {
            faixas.push({ diaSemana, horaInicio: dados.abre, horaFim: dados.fecha });
        }
    }
    return faixas.filter((f) => f.horaInicio < f.horaFim);
}

/**
 * Cadastro do provedor (6 passos). O back-end separa em chamadas:
 *  1. POST /api/auth/cadastro  (papel PROFISSIONAL)  -> cria a conta
 *  2. POST /api/auth/login                           -> token
 *  3. PUT  /api/provedor/negocio                     -> nome, categoria, endereço
 *  4. POST /api/servicos (um por serviço)            -> RF03
 *  5. PUT  /api/provedor/horarios                    -> grade semanal (RF04)
 * Produtos (lojas) ainda não têm rota no back-end: só os serviços são enviados.
 * Devolve a sessão { token, usuario } já logada.
 */
export async function cadastrarProvedor(dados) {
    const email = dados.email.trim();
    try {
        await requisicao('POST', '/auth/cadastro', {
            nome: dados.nomeResponsavel.trim(),
            email,
            senha: dados.senha,
            papel: 'PROFISSIONAL',
        });
    } catch (e) {
        // Conta já criada numa tentativa anterior que falhou no meio: segue com o login.
        // Se a senha não bater, é e-mail de outra pessoa e o 409 original volta para a tela.
        if (e.status !== 409) throw e;
        const sessao = await entrar(email, dados.senha).catch(() => { throw e; });
        if (sessao.usuario.perfil !== 'provedor') throw e;
    }
    const sessao = await entrar(email, dados.senha);

    // As próximas chamadas precisam do token: guarda antes (o AuthContext grava de novo no login)
    try { localStorage.setItem(STORAGE_KEYS.TOKEN, sessao.token); } catch { /* sem storage */ }

    const fixo = dados.localTipo === 'fixo';
    await requisicao('PUT', '/provedor/negocio', {
        nome: dados.nomeNegocio.trim(),
        descricao: dados.descricao?.trim() || null,
        categoria: dados.categoria,
        cep: fixo ? dados.cep.replace(/\D/g, '') : null,
        endereco: fixo ? dados.rua.trim() : null,
        complemento: fixo ? dados.complemento.trim() || null : null,
        bairro: fixo ? dados.bairro.trim() : null,
        cidade: fixo ? dados.cidade.trim() : null,
    });

    if (dados.oferece !== 'produtos') {
        const duracaoPadrao = duracaoEmMinutos(dados.duracaoPadrao) || 30;
        for (const item of dados.itens.filter((i) => i.nome.trim())) {
            await requisicao('POST', '/servicos', {
                nome: item.nome.trim(),
                // "A combinar": o back-end exige duração e preço; usa a duração padrão e R$ 0,00
                duracaoMinutos: item.duracaoACombinar ? duracaoPadrao : (duracaoEmMinutos(item.duracao) || duracaoPadrao),
                preco: item.precoACombinar ? 0 : (precoEmNumero(item.preco) ?? 0),
            });
        }
    }

    await requisicao('PUT', '/provedor/horarios', { faixas: montarFaixas(dados) });
    return sessao;
}

/**
 * "Salvar e continuar depois": o rascunho fica só no navegador (localStorage),
 * feito pela própria tela. Não há rota de rascunho no back-end.
 */
export async function salvarRascunhoProvedor() {
    return { ok: true };
}

/**
 * Atualiza nome/e-mail do usuário logado (modal "Editar perfil").
 * PUT /api/usuarios/me   body: { nome, email }  -> { id, nome, email, papel }
 */
export async function atualizarPerfil(dados) {
    return paraUsuarioDoFront(await requisicao('PUT', '/usuarios/me', dados));
}
