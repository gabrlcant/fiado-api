package com.mercearia.fiado_api.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record PagamentoIntegralResponse(
        Long clienteId,
        int quantidadeNotinhas,
        BigDecimal valorTotalPago,
        LocalDateTime dataPagamento,
        List<Long> notinhasPagas) {
}
