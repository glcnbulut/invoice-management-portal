package com.invoiceportal.backend.dto;

import lombok.Data;

@Data
public class CustomerUpdateRequestDTO {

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
}