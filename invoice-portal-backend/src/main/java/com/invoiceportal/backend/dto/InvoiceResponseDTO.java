package com.invoiceportal.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

import com.invoiceportal.backend.enums.CurrencyType;
import com.invoiceportal.backend.enums.InvoiceType;
import com.invoiceportal.backend.enums.ScenarioType;
import com.invoiceportal.backend.enums.XsltType;

import lombok.Data;

@Data
public class InvoiceResponseDTO {

    private Long id;
    private String invoiceNumber;

    private Long customerId;

    private String status;
    private LocalDateTime createdAt;

    private ScenarioType scenarioType;
    private InvoiceType invoiceType;

    private LocalDate issueDate;
    private LocalTime issueTime;

    private CurrencyType currency;
    private XsltType xsltFile;

    private Boolean isDispatchReplacement;

    private String description;

    private BigDecimal productServiceTotal;
    private BigDecimal discountTotal;
    private BigDecimal vatTotal;
    private BigDecimal amountWithoutTax;
    private BigDecimal amountWithTax;
    private BigDecimal grandTotal;
}