package com.invoiceportal.backend.enums;

public enum CurrencyType {

    TRY("Türk Lirası"),
    USD("Amerikan Doları"),
    EUR("Euro");

    private final String label;

    CurrencyType(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}