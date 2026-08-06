package com.invoiceportal.backend.controller;

import java.security.Principal;
import java.util.List;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RestController;

import com.invoiceportal.backend.dto.CustomerCreateRequestDTO;
import com.invoiceportal.backend.dto.CustomerResponseDTO;
import com.invoiceportal.backend.dto.CustomerUpdateRequestDTO;
import com.invoiceportal.backend.dto.MessageResponseDTO;
import com.invoiceportal.backend.service.CustomerService;

@RestController
@RequestMapping("/api/customers")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @PostMapping
    public CustomerResponseDTO createCustomer(
            @RequestBody CustomerCreateRequestDTO requestDTO,
            Principal principal
    ) {
        return customerService.createCustomer(
                requestDTO,
                principal.getName()
        );
    }

    @GetMapping
    public List<CustomerResponseDTO> getCustomers(
            Principal principal
    ) {
        return customerService.getCustomersByUsername(
                principal.getName()
        );
    }

    @GetMapping("/{id}")
    public CustomerResponseDTO getCustomerById(
            @PathVariable Long id,
            Principal principal
    ) {
        return customerService.getCustomerById(
                id,
                principal.getName()
        );
    }

    @PutMapping("/{id}")
    public CustomerResponseDTO updateCustomer(
            @PathVariable Long id,
            @RequestBody CustomerUpdateRequestDTO requestDTO,
            Principal principal
    ) {
        return customerService.updateCustomer(
                id,
                requestDTO,
                principal.getName()
        );
    }

    @DeleteMapping("/{id}")
    public MessageResponseDTO deleteCustomer(
            @PathVariable Long id,
            Principal principal
    ) {
        return customerService.deleteCustomer(
                id,
                principal.getName()
        );
    }

    @PatchMapping("/{id}/restore")
public MessageResponseDTO restoreCustomer(
        @PathVariable Long id,
        Principal principal
) {
    return customerService.restoreCustomer(
            id,
            principal.getName()
    );
}
}