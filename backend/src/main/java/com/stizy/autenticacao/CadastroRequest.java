package com.stizy.autenticacao;

import com.stizy.usuario.Papel;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Cadastro de cliente ou profissional.
 * celular, bairro, cidade e aceitouTermos são opcionais (o front de cliente envia; ver V5).
 */
public record CadastroRequest(

    @NotBlank
    @Size(min = 3, max = 120)
    String nome,

    @NotBlank
    @Email
    @Size(max = 180)
    String email,

    @NotBlank
    @Size(min = 8, max = 72)
    String senha,

    @NotNull
    Papel papel,

    // Aceita com máscara: "(81) 99999-8888". A API guarda só os dígitos.
    @Pattern(regexp = "^[\\d\\s()+-]*$", message = "Celular deve conter só números")
    @Size(max = 20, message = "Celular inválido")
    String celular,

    @Size(max = 80, message = "Bairro deve ter no máximo 80 caracteres")
    String bairro,

    @Size(max = 80, message = "Cidade deve ter no máximo 80 caracteres")
    String cidade,

    Boolean aceitouTermos

) {
    /** Construtor curto (mantém compatíveis os testes e chamadas que só usam os 4 campos). */
    public CadastroRequest(String nome, String email, String senha, Papel papel) {
        this(nome, email, senha, papel, null, null, null, null);
    }
}
