package com.mercearia.fiado_api.dto;
import java.math.BigDecimal;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record ItemNotinhaDTO(@NotBlank(message = "A descrição é obrigatória.") String descricao,
                             @NotNull(message = "O valor unitário deve ser maior que zero.") BigDecimal valorUnitario,
                             @Positive(message = "A quantidade deve ser maior que zero.") int quantidade) {
                                
                             }
