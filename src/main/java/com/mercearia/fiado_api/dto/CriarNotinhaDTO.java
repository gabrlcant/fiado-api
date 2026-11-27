package com.mercearia.fiado_api.dto;
import java.util.List;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

public record CriarNotinhaDTO(@NotNull (message = "O ID do cliente é obrigatório.") Long clienteId,
                               @NotEmpty(message = "A notinha deve conter pelo menos um item.") List<@Valid ItemNotinhaDTO> itens) {
                                
                               }
