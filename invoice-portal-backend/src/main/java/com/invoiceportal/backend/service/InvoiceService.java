package com.invoiceportal.backend.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import org.springframework.stereotype.Service;

import com.invoiceportal.backend.dto.InvoiceCreateRequestDTO;
import com.invoiceportal.backend.dto.InvoiceResponseDTO;
import com.invoiceportal.backend.dto.InvoiceUpdateRequestDTO;
import com.invoiceportal.backend.dto.MessageResponseDTO;
import com.invoiceportal.backend.entity.Customer;
import com.invoiceportal.backend.entity.Invoice;
import com.invoiceportal.backend.entity.User;
import com.invoiceportal.backend.exception.CustomerNotFoundException;
import com.invoiceportal.backend.exception.InvalidInvoiceOperationException;
import com.invoiceportal.backend.exception.InvoiceNotFoundException;
import com.invoiceportal.backend.repository.CustomerRepository;
import com.invoiceportal.backend.repository.InvoiceItemRepository;
import com.invoiceportal.backend.repository.InvoiceRepository;
import com.invoiceportal.backend.repository.UserRepository;

@Service
public class InvoiceService {

    private static final String STATUS_DRAFT =
            "DRAFT";

    private static final String STATUS_SENT =
            "SENT";

    private static final String STATUS_CANCELLED =
            "CANCELLED";

    private final InvoiceRepository
            invoiceRepository;

    private final CustomerRepository
            customerRepository;

    private final UserRepository
            userRepository;

    private final InvoiceItemRepository
            invoiceItemRepository;

    public InvoiceService(
            InvoiceRepository invoiceRepository,
            CustomerRepository customerRepository,
            UserRepository userRepository,
            InvoiceItemRepository invoiceItemRepository
    ) {
        this.invoiceRepository =
                invoiceRepository;

        this.customerRepository =
                customerRepository;

        this.userRepository =
                userRepository;

        this.invoiceItemRepository =
                invoiceItemRepository;
    }

    public InvoiceResponseDTO createInvoice(
            InvoiceCreateRequestDTO requestDTO,
            String username
    ) {

        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Kullanıcı bulunamadı"
                        )
                );

        Customer customer = customerRepository
                .findByIdAndUserAndStatusTrue(
                        requestDTO.getCustomerId(),
                        user
                )
                .orElseThrow(() ->
                        new CustomerNotFoundException(
                                "Müşteri bulunamadı"
                        )
                );

        Invoice invoice = new Invoice();

        invoice.setInvoiceNumber(
                generateInvoiceNumber()
        );

        invoice.setCustomer(customer);
        invoice.setUser(user);

        invoice.setStatus(
                STATUS_DRAFT
        );

        invoice.setCreatedAt(
                LocalDateTime.now()
        );

        invoice.setScenarioType(
                requestDTO.getScenarioType()
        );

        invoice.setInvoiceType(
                requestDTO.getInvoiceType()
        );

        invoice.setIssueDate(
                requestDTO.getIssueDate() != null
                        ? requestDTO.getIssueDate()
                        : LocalDate.now()
        );

        invoice.setIssueTime(
                requestDTO.getIssueTime() != null
                        ? requestDTO.getIssueTime()
                        : LocalTime.now()
        );

        invoice.setCurrency(
                requestDTO.getCurrency()
        );

        invoice.setXsltFile(
                requestDTO.getXsltFile()
        );

        invoice.setIsDispatchReplacement(
                requestDTO.getIsDispatchReplacement()
        );

        invoice.setDescription(
                requestDTO.getDescription()
        );

        invoice.setProductServiceTotal(
                BigDecimal.ZERO
        );

        invoice.setDiscountTotal(
                BigDecimal.ZERO
        );

        invoice.setVatTotal(
                BigDecimal.ZERO
        );

        invoice.setAmountWithoutTax(
                BigDecimal.ZERO
        );

        invoice.setAmountWithTax(
                BigDecimal.ZERO
        );

        invoice.setGrandTotal(
                BigDecimal.ZERO
        );

        Invoice savedInvoice =
                invoiceRepository.save(invoice);

        return convertToResponseDTO(
                savedInvoice
        );
    }

    public List<InvoiceResponseDTO>
            getInvoicesByUsername(
                    String username
            ) {

        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Kullanıcı bulunamadı"
                        )
                );

        List<Invoice> invoices =
                invoiceRepository
                        .findByUserAndStatusNot(
                                user,
                                STATUS_CANCELLED
                        );

        return invoices.stream()
                .map(this::convertToResponseDTO)
                .toList();
    }

    /*
     * Yalnızca giriş yapan kullanıcıya ait
     * CANCELLED durumundaki faturaları getirir.
     */
    public List<InvoiceResponseDTO>
            getCancelledInvoicesByUsername(
                    String username
            ) {

        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Kullanıcı bulunamadı"
                        )
                );

        List<Invoice> cancelledInvoices =
                invoiceRepository
                        .findByUserAndStatus(
                                user,
                                STATUS_CANCELLED
                        );

        return cancelledInvoices.stream()
                .map(this::convertToResponseDTO)
                .toList();
    }

    public InvoiceResponseDTO getInvoiceById(
            Long id,
            String username
    ) {

        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Kullanıcı bulunamadı"
                        )
                );

        Invoice invoice = invoiceRepository
                .findByIdAndUserAndStatusNot(
                        id,
                        user,
                        STATUS_CANCELLED
                )
                .orElseThrow(() ->
                        new InvoiceNotFoundException(
                                "Fatura bulunamadı"
                        )
                );

        return convertToResponseDTO(invoice);
    }

    public InvoiceResponseDTO updateInvoice(
            Long id,
            InvoiceUpdateRequestDTO requestDTO,
            String username
    ) {

        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Kullanıcı bulunamadı"
                        )
                );

        Invoice invoice = invoiceRepository
                .findByIdAndUserAndStatus(
                        id,
                        user,
                        STATUS_DRAFT
                )
                .orElseThrow(() ->
                        new InvoiceNotFoundException(
                                "Güncellenebilecek taslak fatura bulunamadı"
                        )
                );

        Customer customer = customerRepository
                .findByIdAndUserAndStatusTrue(
                        requestDTO.getCustomerId(),
                        user
                )
                .orElseThrow(() ->
                        new CustomerNotFoundException(
                                "Müşteri bulunamadı"
                        )
                );

        invoice.setCustomer(customer);

        invoice.setScenarioType(
                requestDTO.getScenarioType()
        );

        invoice.setInvoiceType(
                requestDTO.getInvoiceType()
        );

        invoice.setIssueDate(
                requestDTO.getIssueDate()
        );

        invoice.setIssueTime(
                requestDTO.getIssueTime()
        );

        invoice.setCurrency(
                requestDTO.getCurrency()
        );

        invoice.setXsltFile(
                requestDTO.getXsltFile()
        );

        invoice.setIsDispatchReplacement(
                requestDTO.getIsDispatchReplacement()
        );

        invoice.setDescription(
                requestDTO.getDescription()
        );

        Invoice updatedInvoice =
                invoiceRepository.save(invoice);

        return convertToResponseDTO(
                updatedInvoice
        );
    }

    public MessageResponseDTO sendInvoice(
            Long id,
            String username
    ) {

        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Kullanıcı bulunamadı"
                        )
                );

        Invoice invoice = invoiceRepository
                .findByIdAndUserAndStatus(
                        id,
                        user,
                        STATUS_DRAFT
                )
                .orElseThrow(() ->
                        new InvoiceNotFoundException(
                                "Gönderilebilecek taslak fatura bulunamadı"
                        )
                );

        boolean hasInvoiceItem =
                invoiceItemRepository
                        .existsByInvoice(invoice);

        if (!hasInvoiceItem) {
            throw new InvalidInvoiceOperationException(
                    "Faturanın gönderilebilmesi için en az bir ürün veya hizmet satırı bulunmalıdır"
            );
        }

        invoice.setStatus(
                STATUS_SENT
        );

        invoiceRepository.save(invoice);

        return new MessageResponseDTO(
                "Fatura başarıyla gönderildi"
        );
    }

    public MessageResponseDTO cancelInvoice(
            Long id,
            String username
    ) {

        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Kullanıcı bulunamadı"
                        )
                );

        Invoice invoice = invoiceRepository
                .findByIdAndUserAndStatus(
                        id,
                        user,
                        STATUS_DRAFT
                )
                .orElseThrow(() ->
                        new InvoiceNotFoundException(
                                "Silinebilecek taslak fatura bulunamadı"
                        )
                );

        invoice.setStatus(
                STATUS_CANCELLED
        );

        invoiceRepository.save(invoice);

        return new MessageResponseDTO(
                "Taslak fatura başarıyla silindi"
        );
    }

    public MessageResponseDTO restoreInvoice(
            Long id,
            String username
    ) {

        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Kullanıcı bulunamadı"
                        )
                );

        Invoice invoice = invoiceRepository
                .findByIdAndUserAndStatus(
                        id,
                        user,
                        STATUS_CANCELLED
                )
                .orElseThrow(() ->
                        new InvoiceNotFoundException(
                                "İptal edilmiş fatura bulunamadı"
                        )
                );

        invoice.setStatus(
                STATUS_DRAFT
        );

        invoiceRepository.save(invoice);

        return new MessageResponseDTO(
                "Fatura başarıyla yeniden aktifleştirildi"
        );
    }

    private String generateInvoiceNumber() {

        long nextNumber =
                invoiceRepository.count() + 1;

        return String.format(
                "INV-%d-%06d",
                LocalDate.now().getYear(),
                nextNumber
        );
    }

    private InvoiceResponseDTO convertToResponseDTO(
            Invoice invoice
    ) {

        InvoiceResponseDTO responseDTO =
                new InvoiceResponseDTO();

        responseDTO.setId(
                invoice.getId()
        );

        responseDTO.setInvoiceNumber(
                invoice.getInvoiceNumber()
        );

        responseDTO.setCustomerId(
                invoice.getCustomer().getId()
        );

        responseDTO.setStatus(
                invoice.getStatus()
        );

        responseDTO.setCreatedAt(
                invoice.getCreatedAt()
        );

        responseDTO.setScenarioType(
                invoice.getScenarioType()
        );

        responseDTO.setInvoiceType(
                invoice.getInvoiceType()
        );

        responseDTO.setIssueDate(
                invoice.getIssueDate()
        );

        responseDTO.setIssueTime(
                invoice.getIssueTime()
        );

        responseDTO.setCurrency(
                invoice.getCurrency()
        );

        responseDTO.setXsltFile(
                invoice.getXsltFile()
        );

        responseDTO.setIsDispatchReplacement(
                invoice.getIsDispatchReplacement()
        );

        responseDTO.setDescription(
                invoice.getDescription()
        );

        responseDTO.setProductServiceTotal(
                invoice.getProductServiceTotal()
        );

        responseDTO.setDiscountTotal(
                invoice.getDiscountTotal()
        );

        responseDTO.setVatTotal(
                invoice.getVatTotal()
        );

        responseDTO.setAmountWithoutTax(
                invoice.getAmountWithoutTax()
        );

        responseDTO.setAmountWithTax(
                invoice.getAmountWithTax()
        );

        responseDTO.setGrandTotal(
                invoice.getGrandTotal()
        );

        return responseDTO;
    }
}