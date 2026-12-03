package com.stizy.usuario;

import com.stizy.autenticacao.UsuarioResponse;
import com.stizy.comum.UsuarioAutenticado;
import jakarta.validation.Valid;
import java.util.Locale;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/** Dados do próprio usuário logado (modal "Editar perfil" do front). */
@RestController
@RequestMapping("/api/usuarios/me")
public class UsuarioController {

    private final UsuarioRepository repository;

    public UsuarioController(UsuarioRepository repository) {
        this.repository = repository;
    }

    /** 200 = atualizado. 409 = e-mail já usado por outra conta. */
    @PutMapping
    @Transactional
    public UsuarioResponse atualizar(@AuthenticationPrincipal Jwt jwt,
                                     @Valid @RequestBody AtualizarPerfilRequest request) {
        UUID id = UsuarioAutenticado.id(jwt);
        Usuario usuario = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuário não encontrado"));

        String email = request.email().strip().toLowerCase(Locale.ROOT);
        if (!email.equals(usuario.getEmail()) && repository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "E-mail já cadastrado.");
        }

        usuario.alterarNome(request.nome().strip());
        usuario.alterarEmail(email);
        return UsuarioResponse.de(repository.saveAndFlush(usuario));
    }
}
