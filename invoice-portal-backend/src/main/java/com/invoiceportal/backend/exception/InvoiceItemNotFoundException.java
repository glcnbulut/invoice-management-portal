package com.invoiceportal.backend.exception;

public class InvoiceItemNotFoundException extends RuntimeException {

    public InvoiceItemNotFoundException(String message) {
        super(message);
    }
}