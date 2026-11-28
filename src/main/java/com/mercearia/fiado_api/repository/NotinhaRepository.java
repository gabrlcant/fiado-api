package com.mercearia.fiado_api.repository;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.mercearia.fiado_api.model.Notinha;
import com.mercearia.fiado_api.model.StatusNotinha;
import jakarta.persistence.LockModeType;

public interface NotinhaRepository extends JpaRepository<Notinha, Long> {
    List <Notinha> findByClienteId(Long clienteId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    List<Notinha> findByClienteIdAndStatusOrderByIdAsc(Long clienteId, StatusNotinha status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select n from Notinha n where n.id = :id")
    Optional<Notinha> buscarParaPagamento(@Param("id") Long id);
}
