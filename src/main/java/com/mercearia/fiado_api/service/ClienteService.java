package com.mercearia.fiado_api.service;
import java.util.List;  
import org.springframework.stereotype.Service;
import com.mercearia.fiado_api.model.Cliente;
import com.mercearia.fiado_api.repository.ClienteRepository;
import com.mercearia.fiado_api.model.StatusCliente;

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
        return clienteRepository.save(cliente); 
    }

    public List<Cliente> listarTodosClientes() {
        return clienteRepository.findAll();
    }

    public Cliente buscarPorId(Long id){
        return clienteRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Cliente não encontrado com o ID: " + id));
    }

    public Cliente definirPin(Long id, String pin, String confirmacaoPin){
        Cliente cliente = buscarPorId(id);
        
        if(cliente.getStatus() != StatusCliente.PENDENTE_PIN){
            throw new IllegalStateException("O cliente não está aguardando definição de PIN.");
        }
        if(pin == null || !pin.matches("\\d{6}")){
            throw new IllegalArgumentException("O PIN deve ser um número de 6 dígitos.");
        }
        if(!pin.equals(confirmacaoPin)){
            throw new IllegalArgumentException("O PIN e a confirmação do PIN não coincidem.");
        }
        if (pin.equals(cliente.getPinAnterior())){
            throw new IllegalArgumentException("O novo PIN não pode ser igual ao PIN anterior.");
        }
        cliente.setPinAtual(pin);
        cliente.setStatus(StatusCliente.ATIVO);
        cliente.setTentativasFalhasPin(0);
        return clienteRepository.save(cliente);
    }
}