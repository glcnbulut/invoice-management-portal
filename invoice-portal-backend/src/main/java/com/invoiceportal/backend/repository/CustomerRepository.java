package com.invoiceportal.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.invoiceportal.backend.entity.Customer;
import com.invoiceportal.backend.entity.User;

public interface CustomerRepository
        extends JpaRepository<Customer, Long> {

    List<Customer> findByUserAndStatusTrue(
            User user
    );

    Optional<Customer> findByIdAndUserAndStatusTrue(
            Long id,
            User user
    );

    Optional<Customer> findByIdAndUserAndStatusFalse(
            Long id,
            User user
    );
}