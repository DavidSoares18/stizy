import { useState } from 'react';
import { Check, Copy, Link2, Plus, Trash2 } from 'lucide-react';
import TopoMobile from '../../components/layout/TopoMobile';
import Abas from '../../components/ui/Abas';
import Modal from '../../components/ui/Modal';
import useDados from '../../hooks/useDados';
import {
    alterarAtivoServico, listarMeusServicos, obterGradeSemanal, obterMeuNegocio,
    salvarGradeSemanal, salvarMeuNegocio, salvarServico,
} from '../../services/provedorService';
import { duracaoEmMinutos, precoEmNumero } from '../../services/authService';
import { CATEGORIAS } from '../../constants/categorias';
import { formatarMoeda, mascaraCep } from '../../utils/formatters';
import '../provedor_produtos/ProvedorProdutos.css';
import './ProvedorNegocio.css';

const ABAS = [
    { id: 'servicos', rotulo: 'Serviços' },
    { id: 'horarios', rotulo: 'Horários' },
    { id: 'dados', rotulo: 'Dados do negócio' },
];

/** Mensagem da API (4xx) com os erros de campo, ou a genérica */
function mensagemDe(e, generica) {
    if (e?.campos) return Object.values(e.campos).join(' ');
    if (e?.status >= 400 && e.status < 500 && e.message !== 'Falha na requisição') return e.message;
    return e?.status === 0 ? e.message : generica;
}

/**
 * "Meu negócio" do provedor: gerencia o que foi informado no cadastro.
 *  - Serviços  (STZ-15): listar, criar, editar, desativar e reativar  -> /api/servicos
 *  - Horários  (STZ-16): grade semanal com várias faixas por dia      -> /api/provedor/horarios
 *  - Dados     : nome, categoria, endereço e link público (EXTRA-02)  -> /api/provedor/negocio
 */
function ProvedorNegocio() {
    const [aba, setAba] = useState('servicos');

    return (
        <>
            <TopoMobile titulo="Meu negócio" />
            <div className="pagina coluna-unica">
                <div className="pagina-principal negocio-gestao">
                    <header className="negocio-gestao-topo">
                        <h1 className="pagina-titulo so-desktop">Meu negócio</h1>
                        <Abas abas={ABAS} ativa={aba} onMudar={setAba} rotulo="Seções do negócio" />
                    </header>
                    {aba === 'servicos' && <AbaServicos />}
                    {aba === 'horarios' && <AbaHorarios />}
                    {aba === 'dados' && <AbaDados />}
                </div>
            </div>
        </>
    );
}

// ---------------------------------------------------------------- Serviços

function AbaServicos() {
    const { dados, carregando, erro, recarregar } = useDados(listarMeusServicos, [], []);
    const servicos = dados || [];
    const [editando, setEditando] = useState(null); // null | servico | { novo: true }
    const [erroAcao, setErroAcao] = useState('');

    const alternar = async (s) => {
        setErroAcao('');
        try {
            await alterarAtivoServico(s.id, !s.ativo);
            recarregar();
        } catch (e) {
            setErroAcao(mensagemDe(e, 'Não foi possível alterar o serviço.'));
        }
    };

    return (
        <section aria-label="Serviços" className={carregando ? 'carregando' : ''}>
            <div className="negocio-gestao-acoes">
                <p className="campo-ajuda">Serviços desativados não aparecem para os clientes, mas o histórico continua.</p>
                <button type="button" className="btn btn-primario btn-pequeno" onClick={() => setEditando({ novo: true })}>
                    <Plus size={16} /> Novo serviço
                </button>
            </div>

            {erro && (
                <div className="aviso-erro" role="alert">
                    Não foi possível carregar os serviços.{' '}
                    <button type="button" className="link-roxo" onClick={recarregar}>Tentar novamente</button>
                </div>
            )}
            {erroAcao && <p className="campo-erro" role="alert">{erroAcao}</p>}
            {!carregando && !erro && servicos.length === 0 && (
                <p className="aviso-erro" role="status">Você ainda não cadastrou serviços. Clique em “Novo serviço”.</p>
            )}

            {servicos.length > 0 && (
                <div className="tabela-produtos" role="table" aria-label="Serviços">
                    <div className="tabela-cabecalho" role="row">
                        <span role="columnheader">Serviço</span>
                        <span role="columnheader">Preço</span>
                        <span role="columnheader">Duração</span>
                        <span role="columnheader">Situação</span>
                        <span role="columnheader" className="sr-only">Ações</span>
                    </div>
                    {servicos.map((s) => (
                        <div key={s.id} className={`tabela-linha ${s.ativo ? '' : 'inativo'}`} role="row">
                            <strong role="cell" className="produto-celula-nome">{s.nome}</strong>
                            <span role="cell" className="produto-celula-preco">{formatarMoeda(s.preco)}</span>
                            <strong role="cell">{s.duracaoMin} min</strong>
                            <span role="cell"><span className={`selo ${s.ativo ? '' : 'selo-tinta'}`}>{s.ativo ? 'Ativo' : 'Desativado'}</span></span>
                            <span role="cell" className="negocio-celula-acoes">
                                <button type="button" className="btn btn-contorno btn-pequeno" onClick={() => setEditando(s)}>Editar</button>
                                <button type="button" className="link-roxo" onClick={() => alternar(s)}>{s.ativo ? 'Desativar' : 'Reativar'}</button>
                            </span>
                        </div>
                    ))}
                </div>
            )}

            {editando && (
                <ModalServico
                    servico={editando.novo ? null : editando}
                    onFechar={() => setEditando(null)}
                    onSalvo={() => { setEditando(null); recarregar(); }}
                />
            )}
        </section>
    );
}

function ModalServico({ servico, onFechar, onSalvo }) {
    const [nome, setNome] = useState(servico?.nome || '');
    const [duracao, setDuracao] = useState(servico?.duracaoMin ? String(servico.duracaoMin) : '30');
    const [preco, setPreco] = useState(servico ? String(servico.preco).replace('.', ',') : '');
    const [erro, setErro] = useState('');
    const [salvando, setSalvando] = useState(false);

    const salvar = async (e) => {
        e.preventDefault();
        const minutos = duracaoEmMinutos(duracao);
        const valor = precoEmNumero(preco);
        if (!nome.trim()) { setErro('Informe o nome do serviço.'); return; }
        if (!minutos || minutos > 1440) { setErro('Informe a duração em minutos (ex.: 30).'); return; }
        if (valor == null || valor < 0) { setErro('Informe um preço válido (ex.: 35,00).'); return; }
        setSalvando(true);
        setErro('');
        try {
            await salvarServico({ id: servico?.id, nome: nome.trim(), duracaoMin: minutos, preco: valor });
            onSalvo();
        } catch (e2) {
            setErro(mensagemDe(e2, 'Não foi possível salvar agora. Tente novamente.'));
        } finally {
            setSalvando(false);
        }
    };

    return (
        <Modal aberto onFechar={onFechar} titulo={servico ? 'Editar serviço' : 'Novo serviço'}>
            <form className="modal-form" onSubmit={salvar} noValidate>
                <div className="campo">
                    <label htmlFor="serv-nome">Nome do serviço</label>
                    <input id="serv-nome" value={nome} maxLength={120} placeholder="Ex.: Corte masculino" onChange={(e) => setNome(e.target.value)} />
                </div>
                <div className="linha">
                    <div className="campo">
                        <label htmlFor="serv-duracao">Duração (minutos)</label>
                        <input id="serv-duracao" inputMode="numeric" value={duracao} placeholder="30"
                            onChange={(e) => setDuracao(e.target.value.replace(/\D/g, ''))} />
                    </div>
                    <div className="campo">
                        <label htmlFor="serv-preco">Preço (R$)</label>
                        <input id="serv-preco" inputMode="decimal" value={preco} placeholder="0,00"
                            onChange={(e) => setPreco(e.target.value.replace(/[^\d,.]/g, ''))} />
                    </div>
                </div>
                <p className="campo-ajuda">Mudar o preço não altera agendamentos já feitos.</p>
                {erro && <p className="campo-erro" role="alert">{erro}</p>}
                <div className="modal-acoes">
                    <button type="button" className="btn btn-contorno" onClick={onFechar}>Cancelar</button>
                    <button type="submit" className="btn btn-primario" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar'}</button>
                </div>
            </form>
        </Modal>
    );
}

// ---------------------------------------------------------------- Horários

const DIAS_SEMANA = [
    [1, 'Segunda'], [2, 'Terça'], [3, 'Quarta'], [4, 'Quinta'], [5, 'Sexta'], [6, 'Sábado'], [7, 'Domingo'],
];

/** Confere a grade antes de enviar (a API valida de novo) */
function validarGrade(grade) {
    for (const [dia, nomeDia] of DIAS_SEMANA) {
        const faixas = [...grade[dia]].sort((a, b) => a.inicio.localeCompare(b.inicio));
        for (let i = 0; i < faixas.length; i++) {
            if (!faixas[i].inicio || !faixas[i].fim) return `${nomeDia}: preencha início e fim.`;
            if (faixas[i].fim <= faixas[i].inicio) return `${nomeDia}: o fim deve ser depois do início.`;
            if (i > 0 && faixas[i].inicio < faixas[i - 1].fim) return `${nomeDia}: as faixas não podem se cruzar.`;
        }
    }
    return null;
}

function AbaHorarios() {
    const { dados, carregando, erro, recarregar } = useDados(obterGradeSemanal, [], null);
    // Edição local: começa com o que veio da API; "null" = ainda sem alterações
    const [rascunho, setRascunho] = useState(null);
    const [salvando, setSalvando] = useState(false);
    const [mensagem, setMensagem] = useState({ tipo: '', texto: '' });

    const grade = rascunho || dados;
    const alterar = (fn) => {
        setMensagem({ tipo: '', texto: '' });
        setRascunho((atual) => {
            const base = structuredClone(atual || dados);
            fn(base);
            return base;
        });
    };

    const alternarDia = (dia) => alterar((g) => {
        g[dia] = g[dia].length > 0 ? [] : [{ inicio: '08:00', fim: '12:00' }, { inicio: '13:00', fim: '18:00' }];
    });
    const adicionarFaixa = (dia) => alterar((g) => {
        const ultima = g[dia][g[dia].length - 1];
        g[dia].push(ultima ? { inicio: ultima.fim, fim: ultima.fim < '22:00' ? '22:00' : '23:59' } : { inicio: '08:00', fim: '12:00' });
    });
    const removerFaixa = (dia, i) => alterar((g) => { g[dia].splice(i, 1); });
    const mudarFaixa = (dia, i, campo, valor) => alterar((g) => { g[dia][i][campo] = valor; });
    const copiarSegunda = () => alterar((g) => {
        for (const [dia] of DIAS_SEMANA.slice(1, 6)) g[dia] = structuredClone(g[1]);
    });

    const salvar = async () => {
        const problema = validarGrade(grade);
        if (problema) { setMensagem({ tipo: 'erro', texto: problema }); return; }
        setSalvando(true);
        try {
            await salvarGradeSemanal(grade);
            setRascunho(null);
            recarregar();
            setMensagem({ tipo: 'ok', texto: 'Horários salvos. Os clientes já veem a nova grade.' });
        } catch (e) {
            setMensagem({ tipo: 'erro', texto: mensagemDe(e, 'Não foi possível salvar agora. Tente novamente.') });
        } finally {
            setSalvando(false);
        }
    };

    if (erro) {
        return (
            <div className="aviso-erro" role="alert">
                Não foi possível carregar os horários.{' '}
                <button type="button" className="link-roxo" onClick={recarregar}>Tentar novamente</button>
            </div>
        );
    }
    if (carregando && !grade) return <p className="campo-ajuda">Carregando horários...</p>;

    return (
        <section aria-label="Horários de atendimento">
            <div className="negocio-gestao-acoes">
                <p className="campo-ajuda">Horário de Recife. Para a pausa do almoço, use duas faixas no mesmo dia.</p>
                <button type="button" className="btn btn-contorno btn-pequeno" onClick={copiarSegunda}>Copiar segunda para ter–sex</button>
            </div>

            <ul className="grade-dias">
                {DIAS_SEMANA.map(([dia, nome]) => {
                    const faixas = grade[dia];
                    const atende = faixas.length > 0;
                    return (
                        <li key={dia} className={`grade-dia ${atende ? '' : 'fechado'}`}>
                            <label className="grade-dia-nome">
                                <input type="checkbox" checked={atende} onChange={() => alternarDia(dia)} />
                                <strong>{nome}</strong>
                            </label>
                            <div className="grade-faixas">
                                {!atende && <span className="campo-ajuda">Fechado</span>}
                                {faixas.map((f, i) => (
                                    <div key={i} className="grade-faixa">
                                        <input type="time" value={f.inicio} aria-label={`${nome}: início da faixa ${i + 1}`}
                                            onChange={(e) => mudarFaixa(dia, i, 'inicio', e.target.value)} />
                                        <span aria-hidden="true">às</span>
                                        <input type="time" value={f.fim} aria-label={`${nome}: fim da faixa ${i + 1}`}
                                            onChange={(e) => mudarFaixa(dia, i, 'fim', e.target.value)} />
                                        <button type="button" className="grade-remover" aria-label={`Remover faixa ${i + 1} de ${nome}`}
                                            onClick={() => removerFaixa(dia, i)}><Trash2 size={16} /></button>
                                    </div>
                                ))}
                                {atende && (
                                    <button type="button" className="link-roxo grade-adicionar" onClick={() => adicionarFaixa(dia)}>
                                        <Plus size={14} /> Adicionar faixa
                                    </button>
                                )}
                            </div>
                        </li>
                    );
                })}
            </ul>

            {mensagem.texto && (
                <p className={mensagem.tipo === 'erro' ? 'campo-erro' : 'aviso-ok'} role={mensagem.tipo === 'erro' ? 'alert' : 'status'}>
                    {mensagem.tipo === 'ok' && <Check size={16} />} {mensagem.texto}
                </p>
            )}
            <div className="negocio-gestao-rodape">
                <button type="button" className="btn btn-contorno" disabled={!rascunho || salvando}
                    onClick={() => { setRascunho(null); setMensagem({ tipo: '', texto: '' }); }}>Desfazer</button>
                <button type="button" className="btn btn-primario" disabled={!rascunho || salvando} onClick={salvar}>
                    {salvando ? 'Salvando...' : 'Salvar horários'}
                </button>
            </div>
        </section>
    );
}

// ---------------------------------------------------------------- Dados do negócio

const VAZIO = { nome: '', descricao: '', categoria: '', cep: '', endereco: '', complemento: '', bairro: '', cidade: '' };

function AbaDados() {
    const { dados, carregando, erro, recarregar } = useDados(obterMeuNegocio, [], null);
    const [form, setForm] = useState(null);
    const [salvando, setSalvando] = useState(false);
    const [mensagem, setMensagem] = useState({ tipo: '', texto: '' });
    const [copiado, setCopiado] = useState(false);

    const atual = form || (dados ? {
        ...VAZIO,
        ...Object.fromEntries(Object.keys(VAZIO).map((k) => [k, dados[k] ?? ''])),
        cep: dados.cep ? mascaraCep(dados.cep) : '',
    } : VAZIO);
    const atualizar = (campo, valor) => { setMensagem({ tipo: '', texto: '' }); setForm({ ...atual, [campo]: valor }); };

    const salvar = async (e) => {
        e.preventDefault();
        if (!atual.nome.trim()) { setMensagem({ tipo: 'erro', texto: 'Informe o nome do negócio.' }); return; }
        if (!atual.categoria) { setMensagem({ tipo: 'erro', texto: 'Escolha a categoria.' }); return; }
        const cep = atual.cep.replace(/\D/g, '');
        if (cep && cep.length !== 8) { setMensagem({ tipo: 'erro', texto: 'CEP com 8 dígitos.' }); return; }
        setSalvando(true);
        try {
            const vazioNulo = (v) => (v && v.trim() ? v.trim() : null);
            await salvarMeuNegocio({
                nome: atual.nome.trim(), descricao: vazioNulo(atual.descricao), categoria: atual.categoria,
                cep: cep || null, endereco: vazioNulo(atual.endereco), complemento: vazioNulo(atual.complemento),
                bairro: vazioNulo(atual.bairro), cidade: vazioNulo(atual.cidade),
            });
            setForm(null);
            recarregar();
            setMensagem({ tipo: 'ok', texto: 'Dados salvos.' });
        } catch (e2) {
            setMensagem({ tipo: 'erro', texto: mensagemDe(e2, 'Não foi possível salvar agora. Tente novamente.') });
        } finally {
            setSalvando(false);
        }
    };

    const copiarLink = async () => {
        try {
            await navigator.clipboard.writeText(dados.linkPublico);
            setCopiado(true);
            setTimeout(() => setCopiado(false), 2000);
        } catch { /* sem permissão: o link continua visível para copiar à mão */ }
    };

    if (erro) {
        return (
            <div className="aviso-erro" role="alert">
                Não foi possível carregar os dados.{' '}
                <button type="button" className="link-roxo" onClick={recarregar}>Tentar novamente</button>
            </div>
        );
    }
    if (carregando && !dados) return <p className="campo-ajuda">Carregando dados...</p>;

    return (
        <form className="negocio-dados" onSubmit={salvar} noValidate>
            {dados?.linkPublico && (
                <div className="link-publico">
                    <span className="link-publico-icone"><Link2 size={18} /></span>
                    <div>
                        <strong>Link para seus clientes agendarem</strong>
                        <a href={dados.linkPublico} target="_blank" rel="noreferrer">{dados.linkPublico}</a>
                    </div>
                    <button type="button" className="btn btn-contorno btn-pequeno" onClick={copiarLink}>
                        {copiado ? <><Check size={16} /> Copiado</> : <><Copy size={16} /> Copiar</>}
                    </button>
                </div>
            )}
            {!dados && <p className="aviso-erro" role="status">Seu negócio ainda não foi cadastrado. Preencha e salve para aparecer para os clientes.</p>}

            <div className="campo">
                <label htmlFor="neg-nome">Nome do negócio</label>
                <input id="neg-nome" value={atual.nome} maxLength={120} onChange={(e) => atualizar('nome', e.target.value)} />
            </div>
            <div className="campo">
                <label htmlFor="neg-desc">Descrição</label>
                <textarea id="neg-desc" value={atual.descricao} maxLength={300} onChange={(e) => atualizar('descricao', e.target.value)} />
                <span className="campo-ajuda contador">{atual.descricao.length}/300</span>
            </div>
            <div className="campo">
                <label htmlFor="neg-cat">Categoria</label>
                <select id="neg-cat" value={atual.categoria} onChange={(e) => atualizar('categoria', e.target.value)}>
                    <option value="">Escolha...</option>
                    {CATEGORIAS.map((c) => <option key={c.slug} value={c.slug}>{c.nome}</option>)}
                </select>
            </div>
            <div className="linha">
                <div className="campo">
                    <label htmlFor="neg-cep">CEP</label>
                    <input id="neg-cep" inputMode="numeric" value={atual.cep} placeholder="00000-000"
                        onChange={(e) => atualizar('cep', mascaraCep(e.target.value))} />
                </div>
                <div className="campo">
                    <label htmlFor="neg-end">Rua e número</label>
                    <input id="neg-end" value={atual.endereco} maxLength={150} onChange={(e) => atualizar('endereco', e.target.value)} />
                </div>
            </div>
            <div className="linha">
                <div className="campo">
                    <label htmlFor="neg-bairro">Bairro</label>
                    <input id="neg-bairro" value={atual.bairro} maxLength={80} onChange={(e) => atualizar('bairro', e.target.value)} />
                </div>
                <div className="campo">
                    <label htmlFor="neg-cidade">Cidade / UF</label>
                    <input id="neg-cidade" value={atual.cidade} maxLength={80} onChange={(e) => atualizar('cidade', e.target.value)} />
                </div>
            </div>
            <div className="campo">
                <label htmlFor="neg-comp">Complemento (opcional)</label>
                <input id="neg-comp" value={atual.complemento} maxLength={80} onChange={(e) => atualizar('complemento', e.target.value)} />
            </div>
            <p className="campo-ajuda">Freelancer sem endereço fixo pode deixar o endereço em branco.</p>

            {mensagem.texto && (
                <p className={mensagem.tipo === 'erro' ? 'campo-erro' : 'aviso-ok'} role={mensagem.tipo === 'erro' ? 'alert' : 'status'}>
                    {mensagem.tipo === 'ok' && <Check size={16} />} {mensagem.texto}
                </p>
            )}
            <div className="negocio-gestao-rodape">
                <button type="button" className="btn btn-contorno" disabled={!form || salvando} onClick={() => setForm(null)}>Desfazer</button>
                <button type="submit" className="btn btn-primario" disabled={!form || salvando}>{salvando ? 'Salvando...' : 'Salvar dados'}</button>
            </div>
        </form>
    );
}

export default ProvedorNegocio;
