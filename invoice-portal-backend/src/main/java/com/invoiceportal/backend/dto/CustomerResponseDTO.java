package com.invoiceportal.backend.dto;

import java.time.LocalDateTime;

import lombok.Data;

@Data
public class CustomerResponseDTO {

    private Long id;
    private String firstName;
    private String lastName;
    private String title;
    private String email;
    private String phone;
    private String taxNumber;
    private String taxOffice;
    private String address;
    private String fax;
    private String website;
    private Boolean status;
    private LocalDateTime createdAt;
}