package com.mercearia.fiado_api.service;
import java.util.List;
import org.springframework.stereotype.Service;
import com.mercearia.fiado_api.model.Cliente;
import com.mercearia.fiado_api.model.ItemNotinha;
import com.mercearia.fiado_api.model.Notinha;
import com.mercearia.fiado_api.model.StatusNotinha;
import com.mercearia.fiado_api.repository.NotinhaRepository;

@Service 
public class NotinhaService {
    
    private final NotinhaRepository notinhaRepository;
    private final ClienteService clienteService;

    public NotinhaService(NotinhaRepository notinhaRepository, ClienteService clienteService) {
        this.notinhaRepository = notinhaRepository;
        this.clienteService = clienteService;
    }

    public Notinha criarNotinha(Long clienteId, List<ItemNotinha> itens){
        Cliente cliente = clienteService.buscarPorId(clienteId);
        if(cliente.getStatus() != com.mercearia.fiado_api.model.StatusCliente.ATIVO){
            throw new IllegalStateException("O cliente não está ativo para criar uma notinha.");
        }
        if(itens == null || itens.isEmpty()){
            throw new IllegalArgumentException("A notinha deve conter pelo menos um item.");
        }
        Notinha notinha = new Notinha(cliente, itens);
        return notinhaRepository.save(notinha);
    }

    public Notinha buscarNotinhaPorId(Long id){
        return notinhaRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Notinha não encontrada com o ID: " + id));
    }

    public List<Notinha> listarTodasNotinhasPorCliente(Long clienteID){
        clienteService.buscarPorId(clienteID);
        return notinhaRepository.findByClienteId(clienteID);
    }

    public List<Notinha> listarTodas(Long clienteId){
        return notinhaRepository.findByClienteId(clienteId);
    }


    public Notinha confirmarNotinha(Long id, String pinDigitado){
        Notinha notinha = buscarNotinhaPorId(id);
        if(notinha.getStatus() != com.mercearia.fiado_api.model.StatusNotinha.AGUARDANDO_CONFIRMACAO){
            throw new IllegalStateException("A notinha não está pendente de confirmação.");
        }
        clienteService.validarPin(notinha.getCliente().getId(), pinDigitado);
        notinha.setStatus(StatusNotinha.CONFIRMADA);
        notinha.setDataConfirmacao(java.time.LocalDateTime.now());
        return notinhaRepository.save(notinha);
    }

    public Notinha pagarNotinha(Long notinhaId){
        Notinha notinha = buscarNotinhaPorId(notinhaId);
        if(notinha.getStatus() != StatusNotinha.CONFIRMADA){
            throw new IllegalStateException("A notinha não está confirmada para pagamento.");
        }
        notinha.setStatus(StatusNotinha.PAGA);
        notinha.setDataPagamento(java.time.LocalDateTime.now());
        return notinhaRepository.save(notinha);
    }

    public Notinha cancelarNotinha(Long notinhaId){
        Notinha notinha = buscarNotinhaPorId(notinhaId);
        if(notinha.getStatus() != StatusNotinha.AGUARDANDO_CONFIRMACAO){
            throw new IllegalStateException("A notinha não está pendente de confirmação e não pode ser cancelada.");
        }
        notinha.setStatus(StatusNotinha.CANCELADA);
        return notinhaRepository.save(notinha);
    }


}

