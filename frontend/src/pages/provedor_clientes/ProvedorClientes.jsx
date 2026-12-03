import { useState } from 'react';
import TopoMobile from '../../components/layout/TopoMobile';
import Modal from '../../components/ui/Modal';
import useDados from '../../hooks/useDados';
import { listarClientes, obterHistoricoCliente } from '../../services/provedorService';
import { formatarDataHora, formatarMoeda } from '../../utils/formatters';
import '../provedor_produtos/ProvedorProdutos.css';
import './ProvedorClientes.css';

const STATUS = {
    confirmado: { rotulo: 'Confirmado', classe: 'selo-amarelo' },
    concluido: { rotulo: 'Concluído', classe: '' },
    cancelado: { rotulo: 'Cancelado', classe: 'selo-tinta' },
    faltou: { rotulo: 'Faltou', classe: 'selo-tinta' },
};

const dataCurta = (iso) => (iso ? formatarDataHora(iso, { day: '2-digit', month: 'short', year: 'numeric' }) : '—');

/**
 * Clientes do provedor e histórico de atendimentos de cada um (EXTRA-03).
 * GET /api/provedor/clientes  e  GET /api/provedor/clientes/:id/historico
 */
function ProvedorClientes() {
    const { dados, carregando, erro, recarregar } = useDados(listarClientes, [], []);
    const clientes = dados || [];
    const [aberto, setAberto] = useState(null);

    return (
        <>
            <TopoMobile titulo="Clientes" />
            <div className={`pagina coluna-unica ${carregando ? 'carregando' : ''}`}>
                <div className="pagina-principal clientes-pagina">
                    <h1 className="pagina-titulo so-desktop">Clientes</h1>
                    <p className="campo-ajuda">Quem já agendou com você. Clique em um cliente para ver o histórico.</p>

                    {erro && (
                        <div className="aviso-erro" role="alert">
                            Não foi possível carregar os clientes.{' '}
                            <button type="button" className="link-roxo" onClick={recarregar}>Tentar novamente</button>
                        </div>
                    )}
                    {!carregando && !erro && clientes.length === 0 && (
                        <p className="aviso-erro" role="status">Nenhum cliente agendou com você ainda.</p>
                    )}

                    {clientes.length > 0 && (
                        <div className="tabela-produtos tabela-clientes" role="table" aria-label="Clientes">
                            <div className="tabela-cabecalho" role="row">
                                <span role="columnheader">Cliente</span>
                                <span role="columnheader">Agendamentos</span>
                                <span role="columnheader">Faltas</span>
                                <span role="columnheader">Gasto</span>
                                <span role="columnheader">Último atendimento</span>
                            </div>
                            {clientes.map((c) => (
                                <button key={c.clienteId} type="button" className="tabela-linha cliente-linha" role="row" onClick={() => setAberto(c)}>
                                    <span role="cell" className="cliente-celula-nome"><strong>{c.nome}</strong><small>{c.email}</small></span>
                                    <span role="cell" data-rotulo="Agendamentos">{c.agendamentos} <small>({c.concluidos} concluídos)</small></span>
                                    <span role="cell" data-rotulo="Faltas">{c.faltas}</span>
                                    <strong role="cell" data-rotulo="Gasto">{formatarMoeda(c.valorGasto)}</strong>
                                    <span role="cell" data-rotulo="Último atendimento">{dataCurta(c.ultimoAtendimento)}</span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {aberto && <ModalHistorico cliente={aberto} onFechar={() => setAberto(null)} />}
        </>
    );
}

function ModalHistorico({ cliente, onFechar }) {
    const { dados, carregando, erro } = useDados(() => obterHistoricoCliente(cliente.clienteId), [cliente.clienteId], null);
    const agendamentos = dados?.agendamentos || [];

    return (
        <Modal aberto onFechar={onFechar} titulo={`Histórico · ${cliente.nome}`}>
            <div className="historico-resumo">
                <div><span>Agendamentos</span><strong>{cliente.agendamentos}</strong></div>
                <div><span>Concluídos</span><strong>{cliente.concluidos}</strong></div>
                <div><span>Faltas</span><strong>{cliente.faltas}</strong></div>
                <div><span>Gasto</span><strong>{formatarMoeda(cliente.valorGasto)}</strong></div>
            </div>
            {carregando && <p className="campo-ajuda">Carregando...</p>}
            {erro && <p className="campo-erro" role="alert">Não foi possível carregar o histórico.</p>}
            <ul className="historico-lista">
                {agendamentos.map((a) => {
                    const s = STATUS[a.status] || { rotulo: a.status, classe: '' };
                    return (
                        <li key={a.id}>
                            <span>
                                <strong>{a.titulo}</strong>
                                <small>{formatarDataHora(a.inicioUtc)} · {formatarMoeda(Number(a.valor))}</small>
                            </span>
                            <span className={`selo ${s.classe}`}>{s.rotulo}</span>
                        </li>
                    );
                })}
            </ul>
            <div className="modal-acoes">
                <button type="button" className="btn btn-primario" onClick={onFechar}>Fechar</button>
            </div>
        </Modal>
    );
}

export default ProvedorClientes;
