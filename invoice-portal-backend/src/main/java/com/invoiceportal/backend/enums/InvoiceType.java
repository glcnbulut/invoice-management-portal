package com.invoiceportal.backend.enums;

public enum InvoiceType {

    SALE("Satış"),
    RETURN("İade");

    private final String label;

    InvoiceType(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}