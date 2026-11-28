package com.mercearia.fiado_api;

import static org.junit.jupiter.api.Assertions.*;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.LocalDateTime;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.support.TransactionTemplate;

import com.mercearia.fiado_api.model.Cliente;
import com.mercearia.fiado_api.model.ItemNotinha;
import com.mercearia.fiado_api.model.Notinha;
import com.mercearia.fiado_api.model.StatusNotinha;
import com.mercearia.fiado_api.repository.ClienteRepository;
import com.mercearia.fiado_api.repository.NotinhaRepository;
import com.mercearia.fiado_api.service.NotinhaService;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "spring.datasource.url=jdbc:h2:mem:pagamento-integral-testes")
class PagamentoIntegralTests {

    @Autowired NotinhaService service;
    @Autowired NotinhaRepository notinhas;
    @Autowired ClienteRepository clientes;
    @Autowired TransactionTemplate transactions;
    @Value("${local.server.port}") int port;

    @BeforeEach
    void limparBancoDeTeste() {
        notinhas.deleteAll();
        clientes.deleteAll();
    }

    @Test
    void quitaSomenteConfirmadasDoClienteComSomatorioExatoEMesmaData() {
        Cliente cliente = clientes.save(new Cliente("Maria"));
        Cliente outro = clientes.save(new Cliente("João"));
        Notinha primeira = criar(cliente, "10.10", StatusNotinha.CONFIRMADA);
        Notinha segunda = criar(cliente, "20.20", StatusNotinha.CONFIRMADA);
        Notinha pendente = criar(cliente, "99.90", StatusNotinha.AGUARDANDO_CONFIRMACAO);
        Notinha cancelada = criar(cliente, "50.00", StatusNotinha.CANCELADA);
        Notinha paga = criar(cliente, "7.00", StatusNotinha.PAGA);
        LocalDateTime pagamentoAnterior = paga.getDataPagamento();
        Notinha alheia = criar(outro, "80.00", StatusNotinha.CONFIRMADA);

        var resposta = service.pagarTodasNotinhasDoCliente(cliente.getId());

        assertEquals(cliente.getId(), resposta.clienteId());
        assertEquals(2, resposta.quantidadeNotinhas());
        assertEquals(0, new BigDecimal("30.30").compareTo(resposta.valorTotalPago()));
        assertEquals(List.of(primeira.getId(), segunda.getId()), resposta.notinhasPagas());
        assertNotNull(resposta.dataPagamento());
        for (Long id : resposta.notinhasPagas()) {
            Notinha atualizada = notinhas.findById(id).orElseThrow();
            assertEquals(StatusNotinha.PAGA, atualizada.getStatus());
            // O H2 armazena timestamps com precisão de microssegundos.
            assertTrue(Math.abs(Duration.between(resposta.dataPagamento(),
                    atualizada.getDataPagamento()).toNanos()) <= 1000);
        }
        assertEquals(notinhas.findById(primeira.getId()).orElseThrow().getDataPagamento(),
                notinhas.findById(segunda.getId()).orElseThrow().getDataPagamento());
        assertEquals(StatusNotinha.AGUARDANDO_CONFIRMACAO, notinhas.findById(pendente.getId()).orElseThrow().getStatus());
        assertEquals(StatusNotinha.CANCELADA, notinhas.findById(cancelada.getId()).orElseThrow().getStatus());
        assertEquals(pagamentoAnterior, notinhas.findById(paga.getId()).orElseThrow().getDataPagamento());
        assertEquals(StatusNotinha.CONFIRMADA, notinhas.findById(alheia.getId()).orElseThrow().getStatus());
    }

    @Test
    void clienteSemComprasConfirmadasNaoGeraPagamento() {
        Cliente cliente = clientes.save(new Cliente("Maria"));
        criar(cliente, "50.00", StatusNotinha.AGUARDANDO_CONFIRMACAO);
        assertThrows(IllegalStateException.class, () -> service.pagarTodasNotinhasDoCliente(cliente.getId()));
    }

    @Test
    void clienteInexistenteNaoGeraPagamento() {
        assertThrows(IllegalArgumentException.class, () -> service.pagarTodasNotinhasDoCliente(Long.MAX_VALUE));
    }

    @Test
    void repetirPagamentoNaoAlteraDataOuQuitaNovamente() {
        Cliente cliente = clientes.save(new Cliente("Maria"));
        Notinha notinha = criar(cliente, "50.00", StatusNotinha.CONFIRMADA);
        service.pagarTodasNotinhasDoCliente(cliente.getId());
        LocalDateTime data = notinhas.findById(notinha.getId()).orElseThrow().getDataPagamento();
        assertThrows(IllegalStateException.class, () -> service.pagarTodasNotinhasDoCliente(cliente.getId()));
        assertEquals(data, notinhas.findById(notinha.getId()).orElseThrow().getDataPagamento());
    }

    @Test
    void falhaNaTransacaoReverteTodasAsNotinhas() {
        Cliente cliente = clientes.save(new Cliente("Maria"));
        Notinha primeira = criar(cliente, "10.00", StatusNotinha.CONFIRMADA);
        Notinha segunda = criar(cliente, "20.00", StatusNotinha.CONFIRMADA);

        assertThrows(IllegalStateException.class, () -> transactions.executeWithoutResult(status -> {
            service.pagarTodasNotinhasDoCliente(cliente.getId());
            notinhas.flush();
            throw new IllegalStateException("Falha antes de concluir a transação");
        }));

        for (Long id : List.of(primeira.getId(), segunda.getId())) {
            Notinha atual = notinhas.findById(id).orElseThrow();
            assertEquals(StatusNotinha.CONFIRMADA, atual.getStatus());
            assertNull(atual.getDataPagamento());
        }
    }

    @Test
    void endpointRetornaResumoDoPagamentoEErroQuandoNaoHaSaldo() throws Exception {
        Cliente cliente = clientes.save(new Cliente("Maria"));
        criar(cliente, "12.34", StatusNotinha.CONFIRMADA);
        HttpRequest request = HttpRequest.newBuilder(URI.create(
                "http://localhost:" + port + "/notinhas/cliente/" + cliente.getId() + "/pagar"))
                .POST(HttpRequest.BodyPublishers.noBody()).build();
        try (HttpClient http = HttpClient.newHttpClient()) {
            var resposta = http.send(request, HttpResponse.BodyHandlers.ofString());
            assertEquals(200, resposta.statusCode());
            assertTrue(resposta.body().contains("\"valorTotalPago\":12.34"));
            assertTrue(resposta.body().contains("\"quantidadeNotinhas\":1"));
            assertFalse(resposta.body().contains("pinAtual"));
            var repeticao = http.send(request, HttpResponse.BodyHandlers.ofString());
            assertEquals(400, repeticao.statusCode());
            assertTrue(repeticao.body().contains("não possui notinhas em aberto"));
        }
    }

    @Test
    void pagamentoIndividualContinuaDisponivel() {
        Cliente cliente = clientes.save(new Cliente("Maria"));
        Notinha notinha = criar(cliente, "9.99", StatusNotinha.CONFIRMADA);
        assertEquals(StatusNotinha.PAGA, service.pagarNotinha(notinha.getId()).getStatus());
        assertThrows(IllegalStateException.class, () -> service.pagarNotinha(notinha.getId()));
    }

    @Test
    void duasQuitacoesSimultaneasNaoPagamAMesmaContaDuasVezes() throws Exception {
        Cliente cliente = clientes.save(new Cliente("Maria"));
        criar(cliente, "10.00", StatusNotinha.CONFIRMADA);
        criar(cliente, "20.00", StatusNotinha.CONFIRMADA);
        CountDownLatch inicio = new CountDownLatch(1);
        Callable<Boolean> pagar = () -> {
            inicio.await();
            try {
                service.pagarTodasNotinhasDoCliente(cliente.getId());
                return true;
            } catch (IllegalStateException semSaldo) {
                return false;
            }
        };
        try (var executor = Executors.newFixedThreadPool(2)) {
            var primeira = executor.submit(pagar);
            var segunda = executor.submit(pagar);
            inicio.countDown();
            assertNotEquals(primeira.get(10, TimeUnit.SECONDS), segunda.get(10, TimeUnit.SECONDS));
        }
        assertTrue(notinhas.findByClienteId(cliente.getId()).stream()
                .allMatch(notinha -> notinha.getStatus() == StatusNotinha.PAGA));
    }

    private Notinha criar(Cliente cliente, String valor, StatusNotinha status) {
        Notinha notinha = new Notinha(cliente,
                new ArrayList<>(List.of(new ItemNotinha("Produto", 1, new BigDecimal(valor)))));
        notinha.setStatus(status);
        if (status == StatusNotinha.CONFIRMADA || status == StatusNotinha.PAGA) {
            notinha.setDataConfirmacao(LocalDateTime.of(2026, 11, 27, 10, 0));
        }
        if (status == StatusNotinha.PAGA) {
            notinha.setDataPagamento(LocalDateTime.of(2026, 11, 27, 11, 0));
        }
        return notinhas.save(notinha);
    }
}
