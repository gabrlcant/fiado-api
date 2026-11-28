package com.mercearia.fiado_api.controller;
import java.util.List;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.mercearia.fiado_api.dto.CriarNotinhaDTO;
import com.mercearia.fiado_api.dto.ItemNotinhaDTO;
import com.mercearia.fiado_api.dto.NotinhaResponse;
import com.mercearia.fiado_api.dto.PagamentoIntegralResponse;
import com.mercearia.fiado_api.dto.ValidarPINDTO;
import com.mercearia.fiado_api.model.ItemNotinha;
import com.mercearia.fiado_api.service.NotinhaService;
import jakarta.validation.Valid;


@RestController
@RequestMapping("/notinhas")
@CrossOrigin(origins = "*")
public class NotinhaController{
    
    private final NotinhaService notinhaService;
    public NotinhaController(NotinhaService notinhaService){
        this.notinhaService = notinhaService;
    }

    @GetMapping
    public List<NotinhaResponse> listarTodas(){
        return notinhaService.listarTodas().stream().map(NotinhaResponse::new).toList();
    }
    
    @GetMapping("/{id}")
    public NotinhaResponse buscarPorId(@PathVariable Long id) {
        return new NotinhaResponse(notinhaService.buscarNotinhaPorId(id));
    }

    @GetMapping("/cliente/{clienteId}")
    public List<NotinhaResponse> listarPorClientes(@PathVariable Long clienteId){
        return notinhaService.listarTodasNotinhasPorCliente(clienteId).stream().map(NotinhaResponse::new).toList();
    }

    @PostMapping()
    public NotinhaResponse criarNotinha(@Valid @RequestBody CriarNotinhaDTO dto){
        List<ItemNotinha> itens = dto.itens().stream().map(item -> new ItemNotinha(item.descricao(), item.quantidade(), item.valorUnitario())).toList();
        return new NotinhaResponse(notinhaService.criarNotinha(dto.clienteId(), itens));
    }
    
    @PostMapping("/{id}/confirmar")
    public NotinhaResponse confirmarNotinha(@PathVariable Long id, @Valid @RequestBody ValidarPINDTO dto){
    return new NotinhaResponse(notinhaService.confirmarNotinha(id, dto.pinDigitado()));
    }

    @PostMapping("/{id}/pagar")
    public NotinhaResponse pagarNotinha(@PathVariable Long id){
        return new NotinhaResponse(notinhaService.pagarNotinha(id));
    }

    @PostMapping("/cliente/{clienteId}/pagar")
    public PagamentoIntegralResponse pagarTodasDoCliente(@PathVariable Long clienteId) {
        return notinhaService.pagarTodasNotinhasDoCliente(clienteId);
    }

    @PostMapping("/{id}/cancelar")
    public NotinhaResponse cancelarNotinha(@PathVariable Long id){
        return new NotinhaResponse(notinhaService.cancelarNotinha(id));
    }
    
}

