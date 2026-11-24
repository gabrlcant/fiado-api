package com.mercearia.fiado_api.dto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record DefinirPINDTO(@NotBlank @Pattern(regexp = "\\d{6}", message = "O PIN deve conter exatamente 6 dígitos numéricos.") String pin, @NotBlank @Pattern(regexp = "\\d{6}", message = "A confirmação do PIN é obrigatória.") String confirmacaoPin) {}
