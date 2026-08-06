package com.invoiceportal.backend.dto;

import java.math.BigDecimal;

import lombok.Data;

@Data
public class InvoiceItemResponseDTO {

    private Long id;

    private Long invoiceId;

    private String productCode;

    private String productService;

    private BigDecimal quantity;

    private String unit;

    private BigDecimal unitPrice;

    private BigDecimal discountRate;

    private BigDecimal discountAmount;

    private BigDecimal vatRate;

    private BigDecimal vatAmount;

    private BigDecimal lineTotal;
}