package com.mercearia.fiado_api.dto;
import com.mercearia.fiado_api.model.Cliente;
import com.mercearia.fiado_api.model.StatusCliente;

public record ClienteResponseDTO(Long id, String nome, StatusCliente status, int tentativasFalhasPin){
        
    public ClienteResponseDTO(Cliente cliente){
        this(cliente.getId(), cliente.getNome(), cliente.getStatus(), cliente.getTentativasFalhasPin());
    }
}