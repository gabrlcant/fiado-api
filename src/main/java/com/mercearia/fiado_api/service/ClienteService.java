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

    public void validarPin(Long id, String pinDigitado){
        Cliente cliente = buscarPorId(id);
        if(cliente.getStatus() == StatusCliente.BLOQUEADO){
            throw new IllegalStateException("O cliente está bloqueado devido a 3 tentativas falhas de PIN, solicite o desbloqueio ao administrador.");
        }
        if(cliente.getStatus() != StatusCliente.ATIVO){
            throw new IllegalStateException("O cliente ainda não está ativo, defina o PIN primeiro.");
        }

        if(cliente.getPinAtual().equals(pinDigitado)){
            cliente.setTentativasFalhasPin(0);
            clienteRepository.save(cliente);
        }else {
            int tentativas = cliente.getTentativasFalhasPin() + 1;
            cliente.setTentativasFalhasPin(tentativas);
            
            if(tentativas < 3){
                clienteRepository.save(cliente);
                throw new IllegalArgumentException("PIN incorreto. Tentativa " + tentativas + " de 3.");
               
            }else{
                 cliente.setStatus(StatusCliente.BLOQUEADO);
                clienteRepository.save(cliente);
                throw new IllegalStateException("O cliente foi bloqueado devido a 3 tentativas falhas de PIN, solicite o desbloqueio ao administrador.");
            }
        }
    }

    public Cliente desbloquearCliente(Long id){
        Cliente cliente = buscarPorId(id);
        if(cliente.getStatus() != StatusCliente.BLOQUEADO){
            throw new IllegalStateException("O cliente não está bloqueado.");
        }else{
            cliente.setPinAnterior(cliente.getPinAtual());
            cliente.setPinAtual(null);
            cliente.setStatus(StatusCliente.PENDENTE_PIN);
            cliente.setTentativasFalhasPin(0);
            clienteRepository.save(cliente);
            return cliente;
        }
    }
}