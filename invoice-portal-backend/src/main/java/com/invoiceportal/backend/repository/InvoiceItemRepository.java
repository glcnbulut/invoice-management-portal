package com.invoiceportal.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.invoiceportal.backend.entity.Invoice;
import com.invoiceportal.backend.entity.InvoiceItem;

public interface InvoiceItemRepository
        extends JpaRepository<InvoiceItem, Long> {

    List<InvoiceItem> findByInvoice(
            Invoice invoice
    );

    Optional<InvoiceItem> findByIdAndInvoice(
            Long id,
            Invoice invoice
    );

    boolean existsByInvoice(
            Invoice invoice
    );
}