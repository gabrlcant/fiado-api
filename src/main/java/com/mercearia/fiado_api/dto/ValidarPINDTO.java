package com.mercearia.fiado_api.dto;
import jakarta.validation.constraints.NotBlank;

public record ValidarPINDTO(@NotBlank (message = "O PIN é obrigatório.") String pinDigitado){}
