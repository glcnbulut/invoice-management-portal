package com.invoiceportal.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.invoiceportal.backend.entity.Invoice;
import com.invoiceportal.backend.entity.User;

public interface InvoiceRepository
        extends JpaRepository<Invoice, Long> {

    /*
     * CANCELLED dışındaki aktif faturaları
     * kullanıcıya göre listeler.
     */
    List<Invoice> findByUserAndStatusNot(
            User user,
            String status
    );

    /*
     * Belirli bir durumdaki bütün faturaları
     * kullanıcıya göre listeler.
     *
     * İptal edilen faturaları getirmek için
     * status değeri CANCELLED gönderilecektir.
     */
    List<Invoice> findByUserAndStatus(
            User user,
            String status
    );

    /*
     * Kullanıcıya ait ve belirtilen durumda
     * olmayan tek faturayı bulur.
     */
    Optional<Invoice> findByIdAndUserAndStatusNot(
            Long id,
            User user,
            String status
    );

    /*
     * Kullanıcıya ait ve belirtilen durumdaki
     * tek faturayı bulur.
     */
    Optional<Invoice> findByIdAndUserAndStatus(
            Long id,
            User user,
            String status
    );
}