package com.mercearia.fiado_api.controller;
import java.util.List;

import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.mercearia.fiado_api.dto.ClienteRequestDTO;
import com.mercearia.fiado_api.dto.ClienteResponseDTO;
import com.mercearia.fiado_api.dto.DefinirPINDTO;
import com.mercearia.fiado_api.dto.ValidarPINDTO;
import com.mercearia.fiado_api.service.ClienteService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/clientes")
@CrossOrigin(origins = "*")

public class ClienteController {
    
    private final ClienteService clienteService;
    
    public ClienteController(ClienteService clienteService) {
        this.clienteService = clienteService;
    }

    @GetMapping
    public List<ClienteResponseDTO> listarTodosClientes(){
        return clienteService.listarTodosClientes().stream().map(ClienteResponseDTO::new).toList();
    }

    @GetMapping("/{id}")
    public ClienteResponseDTO buscarPorId(@PathVariable Long id){
        return new ClienteResponseDTO(clienteService.buscarPorId(id));
    }

    @PostMapping
    public ClienteResponseDTO cadastrarCliente(@Valid @RequestBody ClienteRequestDTO dto) {
        return new ClienteResponseDTO(clienteService.cadastrarCliente(dto.nome()));
    }
    
    @PostMapping("/{id}/definir-pin")
    public ClienteResponseDTO definirPin(@PathVariable Long id, @Valid @RequestBody DefinirPINDTO dto) {
        return new ClienteResponseDTO(clienteService.definirPin(id, dto.pin(), dto.confirmacaoPin()));
    }

    @PostMapping("/{id}/validar-pin")
    public String validarPin(@PathVariable Long id, @Valid @RequestBody ValidarPINDTO dto){
        clienteService.validarPin(id, dto.pinDigitado());
        return "PIN validado com sucesso.";
    }

    @PostMapping("/{id}/desbloquear-pin")
    public ClienteResponseDTO desbloquearPin(@PathVariable Long id) {
        return new ClienteResponseDTO(clienteService.desbloquearCliente(id));
    }
    
}
