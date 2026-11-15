package com.mercearia.fiado_api.repository;
import com.mercearia.fiado_api.model.Cliente;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ClienteRepository extends JpaRepository<Cliente, Long> {
    
}
