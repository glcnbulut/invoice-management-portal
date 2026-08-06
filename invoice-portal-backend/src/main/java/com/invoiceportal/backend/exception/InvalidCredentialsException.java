package com.invoiceportal.backend.exception;

public class InvalidCredentialsException extends RuntimeException {

    public InvalidCredentialsException() {
        super("Kullanıcı adı veya şifre hatalı");
    }
}