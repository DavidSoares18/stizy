package com.stizy.usuario;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "usuarios")
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 120)
    private String nome;

    @Column(nullable = false, unique = true, length = 180)
    private String email;

    @Column(name = "senha_hash", nullable = false, length = 100)
    private String senhaHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Papel papel;

    // Dados de contato do cadastro (V5). Opcionais: só o essencial (LGPD, RNF06).
    @Column(length = 11)
    private String celular;

    @Column(length = 80)
    private String bairro;

    @Column(length = 80)
    private String cidade;

    @Column(name = "termos_aceitos_em")
    private Instant termosAceitosEm;

    protected Usuario() {
    }

    public Usuario(
            String nome,
            String email,
            String senhaHash,
            Papel papel
    ) {
        this.nome = nome;
        this.email = email;
        this.senhaHash = senhaHash;
        this.papel = papel;
    }

    public UUID getId() {
        return id;
    }

    public String getNome() {
        return nome;
    }

    public String getEmail() {
        return email;
    }

    public String getSenhaHash() {
        return senhaHash;
    }

    public Papel getPapel() {
        return papel;
    }

    public String getCelular() {
        return celular;
    }

    public String getBairro() {
        return bairro;
    }

    public String getCidade() {
        return cidade;
    }

    public Instant getTermosAceitosEm() {
        return termosAceitosEm;
    }

    public void alterarNome(String nome) {
        this.nome = nome;
    }

    public void alterarEmail(String email) {
        this.email = email;
    }

    public void definirContato(String celular, String bairro, String cidade) {
        this.celular = celular;
        this.bairro = bairro;
        this.cidade = cidade;
    }

    public void registrarAceiteDosTermos(Instant quando) {
        this.termosAceitosEm = quando;
    }
}
