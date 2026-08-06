package com.invoiceportal.backend.entity;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import com.invoiceportal.backend.enums.CurrencyType;
import com.invoiceportal.backend.enums.InvoiceType;
import com.invoiceportal.backend.enums.ScenarioType;
import com.invoiceportal.backend.enums.XsltType;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Data;

@Entity
@Table(name = "invoices")
@Data
public class Invoice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "invoice_number")
    private String invoiceNumber;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    private Customer customer;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    private String status;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Enumerated(EnumType.STRING)
    private ScenarioType scenarioType;

   @Enumerated(EnumType.STRING)
    private InvoiceType invoiceType;

    @Column(name = "issue_date")
    private LocalDate issueDate;

    @Column(name = "issue_time")
    private LocalTime issueTime;

   @Enumerated(EnumType.STRING)
    private CurrencyType currency;

    @Enumerated(EnumType.STRING)
    private XsltType xsltFile;

    @Column(name = "is_dispatch_replacement")
    private Boolean isDispatchReplacement;

    private String description;

    @Column(name = "product_service_total")
    private BigDecimal productServiceTotal;

    @Column(name = "discount_total")
    private BigDecimal discountTotal;

    @Column(name = "vat_total")
    private BigDecimal vatTotal;

    @Column(name = "amount_without_tax")
    private BigDecimal amountWithoutTax;

    @Column(name = "amount_with_tax")
    private BigDecimal amountWithTax;

    @Column(name = "grand_total")
    private BigDecimal grandTotal;
}