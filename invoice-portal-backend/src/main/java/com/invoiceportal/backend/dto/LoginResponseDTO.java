package com.invoiceportal.backend.dto;

import lombok.Data;

@Data
public class LoginResponseDTO {

    private Long id;
    private String username;
    private String message;
    private String token;


}