package com.mercearia.fiado_api.dto;
import java.math.BigDecimal;
import java.util.List;
import java.time.LocalDateTime;
import com.mercearia.fiado_api.model.StatusNotinha;
import com.mercearia.fiado_api.model.Notinha;
import com.mercearia.fiado_api.model.ItemNotinha;

public record NotinhaResponse(Long id, ClienteResponseDTO cliente, List<ItemNotinha> itens, BigDecimal valorTotal, StatusNotinha status, LocalDateTime dataCriacao, LocalDateTime dataConfirmacao, LocalDateTime dataPagamento){
    public NotinhaResponse(Notinha notinha){
        this(notinha.getId(), new ClienteResponseDTO(notinha.getCliente()), notinha.getItens(), notinha.getValorTotal(), notinha.getStatus(), notinha.getDataCriacao(), notinha.getDataConfirmacao(), notinha.getDataPagamento());
    }
}
