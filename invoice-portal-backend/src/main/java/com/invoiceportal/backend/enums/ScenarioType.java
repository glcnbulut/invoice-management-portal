package com.invoiceportal.backend.enums;

public enum ScenarioType {

    BASIC_INVOICE("Temel Fatura"),
    COMMERCIAL_INVOICE("Ticari Fatura");

    private final String label;

    ScenarioType(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}