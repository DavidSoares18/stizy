import { requisicao } from './api';
import { CATEGORIAS, SECOES_INICIO } from '../constants/categorias';

/**
 * Negócios (provedores) vistos pelo cliente: listas, busca, detalhe,
 * serviços, produtos e avaliações. Rotas públicas de /api/negocios.
 *
 * Formato de um "negócio" no front (card e cabeçalho):
 *   {
 *     id, nome, descricao, categoria (nome legível), categoriaSlug,
 *     endereco, bairro, cidade, local ("Centro · Belo Jardim, PE"),
 *     tipo: 'horario' | 'combinar' | 'produtos',
 *     nota, totalAvaliacoes, distanciaKm, aberto   -> ainda não existem no back-end (null)
 *     aceitaPagamentoStizy                        -> false: pagamento online fora do escopo do MVP
 *   }
 */

/** Converte o NegocioResponse da API para o formato das telas */
export function paraNegocioDoFront(n) {
    if (!n) return null;
    const categoria = CATEGORIAS.find((c) => c.slug === n.categoria);
    const endereco = [n.endereco, n.complemento].filter(Boolean).join(', ');
    return {
        id: n.id,
        nome: n.nome,
        descricao: n.descricao,
        categoria: categoria?.nome || n.categoria,
        categoriaSlug: n.categoria,
        endereco: [endereco, n.bairro, n.cidade].filter(Boolean).join(' · ') || null,
        bairro: n.bairro,
        cidade: n.cidade,
        local: [n.bairro, n.cidade].filter(Boolean).join(' · ') || null,
        tipo: n.tipo || 'horario',
        linkPublico: n.linkPublico,
        nota: null,
        totalAvaliacoes: null,
        distanciaKm: null,
        aberto: undefined,
        aceitaPagamentoStizy: false,
    };
}

/** Categorias de cada seção da tela de início (não há recomendação/geolocalização no back-end ainda) */
const CATEGORIAS_DA_SECAO = {
    alimentos: CATEGORIAS.filter((c) => c.tipoPadrao === 'produtos').map((c) => c.slug),
    'mao-de-obra': CATEGORIAS.filter((c) => c.tipoPadrao !== 'produtos').map((c) => c.slug),
};

/**
 * Lista de negócios de uma seção da tela de início ou de uma categoria.
 *   categoria (barbearia, salao...)  -> GET /api/negocios?categoria=:slug
 *   seção do início                  -> GET /api/negocios (filtrado aqui pelas categorias da seção)
 */
export async function listarNegocios(slug) {
    const ehCategoria = CATEGORIAS.some((c) => c.slug === slug);
    if (ehCategoria) {
        const lista = await requisicao('GET', `/negocios?categoria=${encodeURIComponent(slug)}`);
        return lista.map(paraNegocioDoFront);
    }
    const lista = (await requisicao('GET', '/negocios')).map(paraNegocioDoFront);
    const categorias = CATEGORIAS_DA_SECAO[slug];
    if (categorias) return lista.filter((n) => categorias.includes(n.categoriaSlug));
    if (SECOES_INICIO.some((s) => s.slug === slug)) return lista;
    return lista;
}

/**
 * Busca por serviço ou provedor (campo de busca do cabeçalho).
 * GET /api/negocios/busca?q=:termo  (nome do negócio, descrição ou nome do serviço)
 */
export async function buscarNegocios(termo) {
    const lista = await requisicao('GET', `/negocios/busca?q=${encodeURIComponent(termo || '')}`);
    return lista.map(paraNegocioDoFront);
}

/** Detalhe do negócio (cabeçalho da página do estabelecimento). GET /api/negocios/:id */
export async function obterNegocio(id) {
    return paraNegocioDoFront(await requisicao('GET', `/negocios/${encodeURIComponent(id)}`));
}

/**
 * Serviços ativos do negócio (RF03). GET /api/negocios/:id/servicos
 * API: { id, nome, duracaoMinutos, preco, ativo }  ->  front: { id, nome, duracaoMin, preco, aCombinar }
 */
export async function listarServicos(id) {
    const lista = await requisicao('GET', `/negocios/${encodeURIComponent(id)}/servicos`);
    return lista.map((s) => ({
        id: s.id,
        nome: s.nome,
        duracaoMin: s.duracaoMinutos,
        preco: s.preco != null ? Number(s.preco) : null,
        aCombinar: false,
    }));
}

/**
 * Produtos do negócio com estoque (RF19).
 * O back-end ainda não tem produtos (o MVP é de agendamento): a lista fica vazia.
 */
export async function listarProdutos(id) {
    void id;
    return [];
}

/**
 * Avaliações do negócio (aba "Avaliações").
 * O back-end ainda não tem avaliações: a lista fica vazia.
 */
export async function listarAvaliacoes(id) {
    void id;
    return [];
}

/**
 * Horários de um dia, respeitando a duração do serviço (RF05, RNF02).
 * GET /api/negocios/:id/horarios?data=AAAA-MM-DD&servicoId=:servicoId
 * Resposta: { hora: 'HH:mm' (hora local do negócio), inicioUtc, fimUtc, livre, situacao }[]
 *   - livre=false aparece riscado (ocupado/bloqueado/passado - RF07, RF14, RF17)
 *   - inicioUtc é o que vai no POST /api/agendamentos
 */
export async function listarHorarios(id, data, servicoId) {
    if (!servicoId) return [];
    return requisicao(
        'GET',
        `/negocios/${encodeURIComponent(id)}/horarios?data=${data}&servicoId=${encodeURIComponent(servicoId)}`,
    );
}

/**
 * Buscas recentes do usuário: ficam no localStorage (ver STORAGE_KEYS.BUSCAS_RECENTES).
 */
