package com.invoiceportal.backend.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;

import com.invoiceportal.backend.dto.CustomerCreateRequestDTO;
import com.invoiceportal.backend.dto.CustomerResponseDTO;
import com.invoiceportal.backend.dto.CustomerUpdateRequestDTO;
import com.invoiceportal.backend.dto.MessageResponseDTO;
import com.invoiceportal.backend.entity.Customer;
import com.invoiceportal.backend.entity.User;
import com.invoiceportal.backend.exception.CustomerNotFoundException;
import com.invoiceportal.backend.repository.CustomerRepository;
import com.invoiceportal.backend.repository.UserRepository;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final UserRepository userRepository;

    public CustomerService(
            CustomerRepository customerRepository,
            UserRepository userRepository
    ) {
        this.customerRepository = customerRepository;
        this.userRepository = userRepository;
    }

    public CustomerResponseDTO createCustomer(
            CustomerCreateRequestDTO requestDTO,
            String username
    ) {

        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new RuntimeException("Kullanıcı bulunamadı")
                );

        Customer customer = new Customer();

        customer.setFirstName(requestDTO.getFirstName());
        customer.setLastName(requestDTO.getLastName());
        customer.setTitle(requestDTO.getTitle());
        customer.setEmail(requestDTO.getEmail());
        customer.setPhone(requestDTO.getPhone());
        customer.setTaxNumber(requestDTO.getTaxNumber());
        customer.setTaxOffice(requestDTO.getTaxOffice());
        customer.setAddress(requestDTO.getAddress());
        customer.setFax(requestDTO.getFax());
        customer.setWebsite(requestDTO.getWebsite());

        customer.setStatus(true);
        customer.setCreatedAt(LocalDateTime.now());
        customer.setUser(user);

        Customer savedCustomer =
                customerRepository.save(customer);

        return convertToResponseDTO(savedCustomer);
    }

    public List<CustomerResponseDTO> getCustomersByUsername(
            String username
    ) {

        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new RuntimeException("Kullanıcı bulunamadı")
                );

        List<Customer> customers =
                customerRepository.findByUserAndStatusTrue(user);

        return customers.stream()
                .map(this::convertToResponseDTO)
                .toList();
    }

    public CustomerResponseDTO getCustomerById(
            Long id,
            String username
    ) {

        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new RuntimeException("Kullanıcı bulunamadı")
                );

        Customer customer = customerRepository
                .findByIdAndUserAndStatusTrue(id, user)
                .orElseThrow(() ->
                        new CustomerNotFoundException(
                                "Müşteri bulunamadı"
                        )
                );

        return convertToResponseDTO(customer);
    }

    public CustomerResponseDTO updateCustomer(
            Long id,
            CustomerUpdateRequestDTO requestDTO,
            String username
    ) {

        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new RuntimeException("Kullanıcı bulunamadı")
                );

        Customer customer = customerRepository
                .findByIdAndUserAndStatusTrue(id, user)
                .orElseThrow(() ->
                        new CustomerNotFoundException(
                                "Müşteri bulunamadı"
                        )
                );

        customer.setFirstName(requestDTO.getFirstName());
        customer.setLastName(requestDTO.getLastName());
        customer.setTitle(requestDTO.getTitle());
        customer.setEmail(requestDTO.getEmail());
        customer.setPhone(requestDTO.getPhone());
        customer.setTaxNumber(requestDTO.getTaxNumber());
        customer.setTaxOffice(requestDTO.getTaxOffice());
        customer.setAddress(requestDTO.getAddress());
        customer.setFax(requestDTO.getFax());
        customer.setWebsite(requestDTO.getWebsite());

        Customer updatedCustomer =
                customerRepository.save(customer);

        return convertToResponseDTO(updatedCustomer);
    }

    public MessageResponseDTO deleteCustomer(
            Long id,
            String username
    ) {

        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new RuntimeException("Kullanıcı bulunamadı")
                );

        Customer customer = customerRepository
                .findByIdAndUserAndStatusTrue(id, user)
                .orElseThrow(() ->
                        new CustomerNotFoundException(
                                "Müşteri bulunamadı"
                        )
                );

        customer.setStatus(false);

        customerRepository.save(customer);

        return new MessageResponseDTO(
                "Müşteri başarıyla pasife alındı"
        );
    }

    public MessageResponseDTO restoreCustomer(
            Long id,
            String username
    ) {

        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new RuntimeException("Kullanıcı bulunamadı")
                );

        Customer customer = customerRepository
                .findByIdAndUserAndStatusFalse(id, user)
                .orElseThrow(() ->
                        new CustomerNotFoundException(
                                "Pasif müşteri bulunamadı"
                        )
                );

        customer.setStatus(true);

        customerRepository.save(customer);

        return new MessageResponseDTO(
                "Müşteri başarıyla yeniden aktifleştirildi"
        );
    }

    private CustomerResponseDTO convertToResponseDTO(
            Customer customer
    ) {

        CustomerResponseDTO responseDTO =
                new CustomerResponseDTO();

        responseDTO.setId(customer.getId());
        responseDTO.setFirstName(customer.getFirstName());
        responseDTO.setLastName(customer.getLastName());
        responseDTO.setTitle(customer.getTitle());
        responseDTO.setEmail(customer.getEmail());
        responseDTO.setPhone(customer.getPhone());
        responseDTO.setTaxNumber(customer.getTaxNumber());
        responseDTO.setTaxOffice(customer.getTaxOffice());
        responseDTO.setAddress(customer.getAddress());
        responseDTO.setFax(customer.getFax());
        responseDTO.setWebsite(customer.getWebsite());
        responseDTO.setStatus(customer.getStatus());
        responseDTO.setCreatedAt(customer.getCreatedAt());

        return responseDTO;
    }
}