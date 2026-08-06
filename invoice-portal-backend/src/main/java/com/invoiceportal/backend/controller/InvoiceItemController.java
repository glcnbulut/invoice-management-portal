package com.invoiceportal.backend.controller;

import java.security.Principal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

import com.invoiceportal.backend.dto.InvoiceItemCreateRequestDTO;
import com.invoiceportal.backend.dto.InvoiceItemResponseDTO;
import com.invoiceportal.backend.dto.InvoiceItemUpdateRequestDTO;
import com.invoiceportal.backend.dto.InvoiceItemCreateRequestDTO;
import com.invoiceportal.backend.service.InvoiceItemService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/invoices")
@RequiredArgsConstructor
public class InvoiceItemController {

    private final InvoiceItemService invoiceItemService;

@PostMapping("/{invoiceId}/items")
public ResponseEntity<InvoiceItemResponseDTO> createInvoiceItem(
        @PathVariable Long invoiceId,
        @Valid @RequestBody InvoiceItemCreateRequestDTO requestDTO,
        Principal principal
) {

    requestDTO.setInvoiceId(invoiceId);

    InvoiceItemResponseDTO responseDTO =
            invoiceItemService.createInvoiceItem(
                    requestDTO,
                    principal.getName()
            );

    return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(responseDTO);
}
@GetMapping("/{invoiceId}/items")
public ResponseEntity<List<InvoiceItemResponseDTO>> getInvoiceItemsByInvoiceId(
        @PathVariable Long invoiceId,
        Principal principal
) {

    List<InvoiceItemResponseDTO> responseDTOList =
            invoiceItemService.getInvoiceItemsByInvoiceId(
                    invoiceId,
                    principal.getName()
            );

    return ResponseEntity.ok(responseDTOList);
}
@GetMapping("/{invoiceId}/items/{itemId}")
public ResponseEntity<InvoiceItemResponseDTO> getInvoiceItemById(
        @PathVariable Long invoiceId,
        @PathVariable Long itemId,
        Principal principal
) {

    InvoiceItemResponseDTO responseDTO =
            invoiceItemService.getInvoiceItemById(
                    invoiceId,
                    itemId,
                    principal.getName()
            );

    return ResponseEntity.ok(responseDTO);
}
@PutMapping("/{invoiceId}/items/{itemId}")
public ResponseEntity<InvoiceItemResponseDTO> updateInvoiceItem(
        @PathVariable Long invoiceId,
        @PathVariable Long itemId,
        @Valid @RequestBody InvoiceItemUpdateRequestDTO requestDTO,
        Principal principal
) {

    InvoiceItemResponseDTO responseDTO =
            invoiceItemService.updateInvoiceItem(
                    invoiceId,
                    itemId,
                    requestDTO,
                    principal.getName()
            );

    return ResponseEntity.ok(responseDTO);
}
@DeleteMapping("/{invoiceId}/items/{itemId}")
public ResponseEntity<Void> deleteInvoiceItem(
        @PathVariable Long invoiceId,
        @PathVariable Long itemId,
        Principal principal
) {

    invoiceItemService.deleteInvoiceItem(
            invoiceId,
            itemId,
            principal.getName()
    );

    return ResponseEntity.noContent().build();
}
}