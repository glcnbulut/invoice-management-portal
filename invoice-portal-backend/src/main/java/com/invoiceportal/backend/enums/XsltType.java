package com.invoiceportal.backend.enums;

public enum XsltType {

    GIB_STANDARD("GİB Standart XSLT");

    private final String label;

    XsltType(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}