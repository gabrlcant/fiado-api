package com.mercearia.fiado_api.model;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Column;
import jakarta.persistence.Enumerated;
import jakarta.persistence.EnumType;

@Entity
public class Cliente {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nome;

    private String pinAtual;
    private String pinAnterior;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatusCliente status;

    private int tentativasFalhasPin;

    protected Cliente() {
    }

    public Cliente(String nome){
        this.nome = nome;
        status = StatusCliente.PENDENTE_PIN;
        tentativasFalhasPin = 0;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public String getPinAtual() {
        return pinAtual;
    }

    public void setPinAtual(String pinAtual) {
        this.pinAtual = pinAtual;
    }

    public String getPinAnterior() {
        return pinAnterior;
    }

    public void setPinAnterior(String pinAnterior) {
        this.pinAnterior = pinAnterior;
    }

    public StatusCliente getStatus() {
        return status;
    }

    public void setStatus(StatusCliente status) {
        this.status = status;
    }

    public int getTentativasFalhasPin() {
        return tentativasFalhasPin;
    }

    public void setTentativasFalhasPin(int tentativasFalhasPin) {
        this.tentativasFalhasPin = tentativasFalhasPin;
    }

    



}
