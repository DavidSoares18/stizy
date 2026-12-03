package com.stizy;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Regressão: a hora da grade (LocalTime -> TIME) não pode mudar de fuso ao ser gravada.
 * Com "hibernate.jdbc.time_zone: UTC", 08:00 era gravado como 11:00 (servidor em UTC-3)
 * e uma faixa até 22:00 virava 01:00, recusada pelo CHECK hora_fim > hora_inicio.
 */
class GradeHorarioBancoTest extends ApiTeste {

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    @DisplayName("Grade gravada no banco com a mesma hora enviada, inclusive à noite")
    void horaDaGradeNaoMudaDeFuso() {
        Conta p = novaConta("PROFISSIONAL");
        Resposta grade = put("/api/provedor/horarios", p.token(), Map.of("faixas", List.of(
                Map.of("diaSemana", 5, "horaInicio", "08:00", "horaFim", "12:00"),
                Map.of("diaSemana", 5, "horaInicio", "18:00", "horaFim", "23:30"))));
        assertEquals(200, grade.status(), () -> grade.corpo().toString());

        List<LocalTime> noBanco = jdbc.queryForList(
                "SELECT hora_inicio FROM horarios_funcionamento WHERE profissional_id = ? ORDER BY hora_inicio",
                LocalTime.class, p.id());
        assertEquals(List.of(LocalTime.of(8, 0), LocalTime.of(18, 0)), noBanco);

        Resposta lida = get("/api/provedor/horarios", p.token());
        assertEquals("23:30:00", lida.corpo().get(1).get("horaFim").asString().length() == 5
                ? lida.corpo().get(1).get("horaFim").asString() + ":00"
                : lida.corpo().get(1).get("horaFim").asString());
    }
}
