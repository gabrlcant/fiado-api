package com.mercearia.fiado_api.controller;
import java.util.List;
import com.mercearia.fiado_api.service.ClienteService;
import com.mercearia.fiado_api.model.Cliente;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.PostMapping;

@RestController
@RequestMapping("/clientes")


public class ClienteController {
    
    private final ClienteService clienteService;
    
    public ClienteController(ClienteService clienteService) {
        this.clienteService = clienteService;
    }

    @GetMapping
    public List<Cliente> listarTodosClientes(){
        return clienteService.listarTodosClientes();
    }

    @GetMapping("/{id}")
    public Cliente buscarPorId(@PathVariable Long id){
        return clienteService.buscarPorId(id);
    }

    @PostMapping
    public Cliente cadastrarCliente(@RequestParam String nome){
        return clienteService.cadastrarCliente(nome);
    }
    
    @PostMapping("/{id}/definir-pin")
    public Cliente definirPin(@PathVariable Long id, @RequestParam String pin, @RequestParam String confirmacaoPin){
        return clienteService.definirPin(id, pin, confirmacaoPin);
    }

    @PostMapping("/{id}/validar-pin")
    public String validarPin(@PathVariable Long id, @RequestParam String pinDigitado){ 
        clienteService.validarPin(id, pinDigitado);
        return "PIN validado com sucesso.";
    }

    @PostMapping("/{id}/desbloquear-pin")
    public Cliente desbloquearPin(@PathVariable Long id) {
        return clienteService.desbloquearCliente(id);
    }
    
}
