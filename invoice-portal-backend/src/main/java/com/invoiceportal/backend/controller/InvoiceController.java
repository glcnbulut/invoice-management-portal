package com.invoiceportal.backend.controller;

import java.security.Principal;
import java.util.List;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

import com.invoiceportal.backend.dto.InvoiceCreateRequestDTO;
import com.invoiceportal.backend.dto.InvoiceResponseDTO;
import com.invoiceportal.backend.dto.InvoiceUpdateRequestDTO;
import com.invoiceportal.backend.dto.MessageResponseDTO;
import com.invoiceportal.backend.service.InvoiceService;

@RestController
@RequestMapping("/api/invoices")
public class InvoiceController {

    private final InvoiceService
            invoiceService;

    public InvoiceController(
            InvoiceService invoiceService
    ) {
        this.invoiceService =
                invoiceService;
    }

    @PostMapping
    public InvoiceResponseDTO createInvoice(
            @Valid @RequestBody
            InvoiceCreateRequestDTO requestDTO,
            Principal principal
    ) {
        return invoiceService.createInvoice(
                requestDTO,
                principal.getName()
        );
    }

    @GetMapping
    public List<InvoiceResponseDTO> getInvoices(
            Principal principal
    ) {
        return invoiceService
                .getInvoicesByUsername(
                        principal.getName()
                );
    }

    /*
     * Sabit /cancelled yolu,
     * /{id} yolundan ayrı çalışır.
     */
    @GetMapping("/cancelled")
    public List<InvoiceResponseDTO>
            getCancelledInvoices(
                    Principal principal
            ) {

        return invoiceService
                .getCancelledInvoicesByUsername(
                        principal.getName()
                );
    }

    @GetMapping("/{id}")
    public InvoiceResponseDTO getInvoiceById(
            @PathVariable Long id,
            Principal principal
    ) {
        return invoiceService.getInvoiceById(
                id,
                principal.getName()
        );
    }

    @PutMapping("/{id}")
    public InvoiceResponseDTO updateInvoice(
            @PathVariable Long id,
            @Valid @RequestBody
            InvoiceUpdateRequestDTO requestDTO,
            Principal principal
    ) {
        return invoiceService.updateInvoice(
                id,
                requestDTO,
                principal.getName()
        );
    }

    @PatchMapping("/{id}/send")
    public MessageResponseDTO sendInvoice(
            @PathVariable Long id,
            Principal principal
    ) {
        return invoiceService.sendInvoice(
                id,
                principal.getName()
        );
    }

    @DeleteMapping("/{id}")
    public MessageResponseDTO cancelInvoice(
            @PathVariable Long id,
            Principal principal
    ) {
        return invoiceService.cancelInvoice(
                id,
                principal.getName()
        );
    }

    @PatchMapping("/{id}/restore")
    public MessageResponseDTO restoreInvoice(
            @PathVariable Long id,
            Principal principal
    ) {
        return invoiceService.restoreInvoice(
                id,
                principal.getName()
        );
    }
}