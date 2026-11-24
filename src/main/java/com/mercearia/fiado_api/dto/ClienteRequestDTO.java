package com.mercearia.fiado_api.dto;
import jakarta.validation.constraints.NotBlank;


public record ClienteRequestDTO(@NotBlank(message = "O nome do cliente não pode ser nulo ou vazio.")String nome){}
