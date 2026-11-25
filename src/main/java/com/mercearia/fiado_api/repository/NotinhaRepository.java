package com.mercearia.fiado_api.repository;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.mercearia.fiado_api.model.Notinha;

public interface NotinhaRepository extends JpaRepository<Notinha, Long> {
    List <Notinha> findByClienteId(Long clienteId);
}
