package com.invoiceportal.backend.exception;

public class UsernameAlreadyExistsException extends RuntimeException {

    public UsernameAlreadyExistsException() {
        super("Bu kullanıcı adı zaten kullanılıyor");
    }
}