import { createContext, useContext, useEffect, useState } from 'react';
import { STORAGE_KEYS } from '../constants/storage';
import { EVENTO_SESSAO_EXPIRADA } from '../services/api';

const AuthContext = createContext({});

/** Lê com segurança do localStorage (pode estar bloqueado em alguns navegadores) */
function lerStorage(chave) {
    try {
        return localStorage.getItem(chave);
    } catch {
        return null;
    }
}

function lerUsuario() {
    // Sessão antiga do protótipo (sem token real) não vale mais
    if (!lerStorage(STORAGE_KEYS.TOKEN) || lerStorage(STORAGE_KEYS.TOKEN) === 'token-de-prototipo') return null;
    try {
        const salvo = lerStorage(STORAGE_KEYS.USUARIO);
        return salvo ? JSON.parse(salvo) : null;
    } catch {
        return null;
    }
}

export function AuthProvider({ children }) {
    const [usuario, setUsuario] = useState(lerUsuario);

    // Provedor alterna entre "negocio" (Meu negócio) e "comprar" (RF02)
    const [modo, setModoState] = useState(() => lerStorage(STORAGE_KEYS.MODO) || 'negocio');

    /**
     * Salva a sessão. "resposta" vem do authService.entrar():
     * { token, usuario: { id, nome, email, perfil: 'cliente' | 'provedor' } }
     */
    const login = (resposta) => {
        setUsuario(resposta.usuario);
        // Ao entrar, o provedor sempre começa em "Meu negócio"
        setModoState('negocio');
        try {
            localStorage.setItem(STORAGE_KEYS.TOKEN, resposta.token);
            localStorage.setItem(STORAGE_KEYS.USUARIO, JSON.stringify(resposta.usuario));
            localStorage.setItem(STORAGE_KEYS.MODO, 'negocio');
        } catch { /* sem storage: a sessão vale só até recarregar */ }
    };

    const logout = () => {
        setUsuario(null);
        try {
            localStorage.removeItem(STORAGE_KEYS.TOKEN);
            localStorage.removeItem(STORAGE_KEYS.USUARIO);
            localStorage.removeItem(STORAGE_KEYS.MODO);
            sessionStorage.removeItem(STORAGE_KEYS.PEDIDO);
        } catch { /* ignora */ }
    };

    // Token vencido/inválido (401 em qualquer chamada): encerra a sessão; o PrivateRoute leva ao login
    useEffect(() => {
        const aoExpirar = () => logout();
        window.addEventListener(EVENTO_SESSAO_EXPIRADA, aoExpirar);
        return () => window.removeEventListener(EVENTO_SESSAO_EXPIRADA, aoExpirar);
    });

    const setModo = (novoModo) => {
        setModoState(novoModo);
        try { localStorage.setItem(STORAGE_KEYS.MODO, novoModo); } catch { /* ignora */ }
    };

    /** Atualiza nome/e-mail depois de "Editar perfil" */
    const atualizarUsuario = (dados) => {
        const novo = { ...usuario, ...dados };
        setUsuario(novo);
        try { localStorage.setItem(STORAGE_KEYS.USUARIO, JSON.stringify(novo)); } catch { /* ignora */ }
    };

    return (
        <AuthContext.Provider value={{ usuario, modo, login, logout, setModo, atualizarUsuario }}>
            {children}
        </AuthContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
    return useContext(AuthContext);
}
