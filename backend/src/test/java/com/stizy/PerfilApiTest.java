package com.stizy;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/** Cadastro com os dados de contato do front e edição do próprio perfil (PUT /api/usuarios/me). */
class PerfilApiTest extends ApiTeste {

    @Test
    @DisplayName("Cadastro de cliente aceita celular com máscara, bairro, cidade e termos")
    void cadastroComContato() {
        String email = "contato-" + UUID.randomUUID() + "@teste.stizy";
        Resposta cadastro = post("/api/auth/cadastro", null, Map.of(
                "nome", "Maria da Silva", "email", email, "senha", "senha-de-teste-123", "papel", "CLIENTE",
                "celular", "(81) 99999-8888", "bairro", "Centro", "cidade", "Belo Jardim, PE",
                "aceitouTermos", true));
        assertEquals(201, cadastro.status(), () -> cadastro.corpo().toString());

        Resposta celularInvalido = post("/api/auth/cadastro", null, Map.of(
                "nome", "Maria da Silva", "email", "x-" + email, "senha", "senha-de-teste-123",
                "papel", "CLIENTE", "celular", "123"));
        assertEquals(400, celularInvalido.status());
    }

    @Test
    @DisplayName("Editar perfil: 200 atualiza; e-mail de outra conta = 409; sem token = 401")
    void editarPerfil() {
        Conta conta = novoCliente();
        Conta outra = novoCliente();
        String novoEmail = "novo-" + UUID.randomUUID() + "@teste.stizy";

        Resposta ok = put("/api/usuarios/me", conta.token(), Map.of("nome", "Nome Novo", "email", novoEmail.toUpperCase()));
        assertEquals(200, ok.status(), () -> ok.corpo().toString());
        assertEquals("Nome Novo", ok.texto("nome"));
        assertEquals(novoEmail, ok.texto("email"));
        assertEquals(200, post("/api/auth/login", null, Map.of("email", novoEmail, "senha", "senha-de-teste-123")).status());

        assertEquals(409, put("/api/usuarios/me", conta.token(), Map.of("nome", "Nome Novo", "email", outra.email())).status());
        assertEquals(400, put("/api/usuarios/me", conta.token(), Map.of("nome", "A", "email", "x")).status());
        assertEquals(401, put("/api/usuarios/me", null, Map.of("nome", "Nome Novo", "email", novoEmail)).status());
    }
}
