import { createContext, useContext, useEffect, useState } from 'react';
import { STORAGE_KEYS } from '../constants/storage';

const PedidoContext = createContext({});

/**
 * Guarda o pedido em andamento enquanto o cliente percorre o fluxo:
 *   Estabelecimento -> (Agendar) -> Pagamento -> (QR Code) -> Confirmado
 *
 * Formato:
 *   {
 *     tipo: 'agendamento' | 'compra',
 *     negocioId, negocio,            // dados do negócio (vindos do backend)
 *     itens: [...],                  // serviços escolhidos ou produtos + quantidade
 *     entrega: 'retirar' | 'entregar',   // só para compras
 *     dia, horario,                  // só para agendamentos
 *     pagamento: 'online' | 'presencial',
 *     total
 *   }
 */
/** O pedido sobrevive a um recarregar da página (sessionStorage: some ao fechar a aba) */
function lerPedido() {
    try {
        return JSON.parse(sessionStorage.getItem(STORAGE_KEYS.PEDIDO)) || {};
    } catch {
        return {};
    }
}

export function PedidoProvider({ children }) {
    const [pedido, setPedido] = useState(lerPedido);

    useEffect(() => {
        try { sessionStorage.setItem(STORAGE_KEYS.PEDIDO, JSON.stringify(pedido)); } catch { /* sem storage */ }
    }, [pedido]);

    const atualizarPedido = (parcial) => setPedido((atual) => ({ ...atual, ...parcial }));
    const limparPedido = () => setPedido({});

    return (
        <PedidoContext.Provider value={{ pedido, atualizarPedido, limparPedido }}>
            {children}
        </PedidoContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePedido() {
    return useContext(PedidoContext);
}
