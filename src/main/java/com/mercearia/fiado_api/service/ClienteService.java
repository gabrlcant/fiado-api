package com.mercearia.fiado_api.service;
import java.util.List;  
import org.springframework.stereotype.Service;
import com.mercearia.fiado_api.model.Cliente;
import com.mercearia.fiado_api.repository.ClienteRepository;

@Service 
public class ClienteService {
    
    private final ClienteRepository clienteRepository;
    public ClienteService(ClienteRepository clienteRepository) {
        this.clienteRepository = clienteRepository;
    }


    public Cliente cadastrarCliente(String nome){
        if (nome == null || nome.isBlank()) {
            throw new IllegalArgumentException("O nome do cliente não pode ser nulo ou vazio.");
        }
        Cliente cliente = new Cliente(nome);
        clienteRepository.save(cliente); 
        return cliente;
    }

    public List<Cliente> listarTodosClientes() {
        return clienteRepository.findAll();
    }
}