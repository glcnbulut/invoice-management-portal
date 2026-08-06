package com.invoiceportal.backend.dto;

import java.time.LocalDate;
import java.time.LocalTime;

import com.invoiceportal.backend.enums.CurrencyType;
import com.invoiceportal.backend.enums.InvoiceType;
import com.invoiceportal.backend.enums.ScenarioType;
import com.invoiceportal.backend.enums.XsltType;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class InvoiceUpdateRequestDTO {

    @NotNull(message = "Müşteri seçimi zorunludur")
    private Long customerId;

    @NotNull(message = "Senaryo türü zorunludur")
    private ScenarioType scenarioType;

    @NotNull(message = "Fatura türü zorunludur")
    private InvoiceType invoiceType;

    @NotNull(message = "Düzenlenme tarihi zorunludur")
    private LocalDate issueDate;

    @NotNull(message = "Düzenlenme saati zorunludur")
    private LocalTime issueTime;

    @NotNull(message = "Para birimi zorunludur")
    private CurrencyType currency;

    private XsltType xsltFile;

    private Boolean isDispatchReplacement = false;

    private String description;
}