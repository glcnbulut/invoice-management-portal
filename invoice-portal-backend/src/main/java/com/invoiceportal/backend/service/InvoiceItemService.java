package com.invoiceportal.backend.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;

import com.invoiceportal.backend.dto.InvoiceItemCreateRequestDTO;
import com.invoiceportal.backend.dto.InvoiceItemResponseDTO;
import com.invoiceportal.backend.dto.InvoiceItemUpdateRequestDTO;
import com.invoiceportal.backend.entity.Invoice;
import com.invoiceportal.backend.entity.InvoiceItem;
import com.invoiceportal.backend.entity.User;
import com.invoiceportal.backend.exception.InvoiceItemNotFoundException;
import com.invoiceportal.backend.exception.InvoiceNotFoundException;
import com.invoiceportal.backend.repository.InvoiceItemRepository;
import com.invoiceportal.backend.repository.InvoiceRepository;
import com.invoiceportal.backend.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class InvoiceItemService {

    private static final String DRAFT_STATUS =
            "DRAFT";

    private static final String CANCELLED_STATUS =
            "CANCELLED";

    private final InvoiceItemRepository
            invoiceItemRepository;

    private final InvoiceRepository
            invoiceRepository;

    private final UserRepository
            userRepository;

    public InvoiceItemResponseDTO createInvoiceItem(
            InvoiceItemCreateRequestDTO requestDTO,
            String username
    ) {

        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Kullanıcı bulunamadı."
                        )
                );

        /*
         * Yeni ürün veya hizmet satırı yalnızca
         * DRAFT durumundaki faturaya eklenebilir.
         */
        Invoice invoice = invoiceRepository
                .findByIdAndUserAndStatus(
                        requestDTO.getInvoiceId(),
                        user,
                        DRAFT_STATUS
                )
                .orElseThrow(() ->
                        new InvoiceNotFoundException(
                                "Ürün veya hizmet satırı eklenebilecek taslak fatura bulunamadı."
                        )
                );

        InvoiceItem invoiceItem =
                new InvoiceItem();

        invoiceItem.setInvoice(invoice);

        invoiceItem.setProductCode(
                requestDTO.getProductCode()
        );

        invoiceItem.setProductService(
                requestDTO.getProductService()
        );

        invoiceItem.setQuantity(
                requestDTO.getQuantity()
        );

        invoiceItem.setUnit(
                requestDTO.getUnit()
        );

        invoiceItem.setUnitPrice(
                requestDTO.getUnitPrice()
        );

        invoiceItem.setDiscountRate(
                getValueOrZero(
                        requestDTO.getDiscountRate()
                )
        );

        invoiceItem.setVatRate(
                getValueOrZero(
                        requestDTO.getVatRate()
                )
        );

        calculateInvoiceItemAmounts(
                invoiceItem
        );

        InvoiceItem savedInvoiceItem =
                invoiceItemRepository.save(
                        invoiceItem
                );

        updateInvoiceTotals(invoice);

        return convertToResponseDTO(
                savedInvoiceItem
        );
    }

    public List<InvoiceItemResponseDTO>
            getInvoiceItemsByInvoiceId(
                    Long invoiceId,
                    String username
            ) {

        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Kullanıcı bulunamadı."
                        )
                );

        /*
         * DRAFT ve SENT faturaların ürün
         * satırları görüntülenebilir.
         * Yalnızca CANCELLED faturalar gizlenir.
         */
        Invoice invoice = invoiceRepository
                .findByIdAndUserAndStatusNot(
                        invoiceId,
                        user,
                        CANCELLED_STATUS
                )
                .orElseThrow(() ->
                        new InvoiceNotFoundException(
                                "Fatura bulunamadı."
                        )
                );

        List<InvoiceItem> invoiceItems =
                invoiceItemRepository
                        .findByInvoice(invoice);

        List<InvoiceItemResponseDTO>
                responseList =
                new ArrayList<>();

        for (
                InvoiceItem invoiceItem
                : invoiceItems
        ) {
            responseList.add(
                    convertToResponseDTO(
                            invoiceItem
                    )
            );
        }

        return responseList;
    }

    public InvoiceItemResponseDTO
            getInvoiceItemById(
                    Long invoiceId,
                    Long invoiceItemId,
                    String username
            ) {

        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Kullanıcı bulunamadı."
                        )
                );

        /*
         * Gönderilmiş faturanın kalemleri
         * görüntülenebilir.
         */
        Invoice invoice = invoiceRepository
                .findByIdAndUserAndStatusNot(
                        invoiceId,
                        user,
                        CANCELLED_STATUS
                )
                .orElseThrow(() ->
                        new InvoiceNotFoundException(
                                "Fatura bulunamadı."
                        )
                );

        InvoiceItem invoiceItem =
                invoiceItemRepository
                        .findByIdAndInvoice(
                                invoiceItemId,
                                invoice
                        )
                        .orElseThrow(() ->
                                new InvoiceItemNotFoundException(
                                        "Fatura kalemi bulunamadı."
                                )
                        );

        return convertToResponseDTO(
                invoiceItem
        );
    }

    public InvoiceItemResponseDTO
            updateInvoiceItem(
                    Long invoiceId,
                    Long invoiceItemId,
                    InvoiceItemUpdateRequestDTO
                            requestDTO,
                    String username
            ) {

        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Kullanıcı bulunamadı."
                        )
                );

        /*
         * Ürün veya hizmet satırları yalnızca
         * DRAFT durumundaki faturada
         * güncellenebilir.
         */
        Invoice invoice = invoiceRepository
                .findByIdAndUserAndStatus(
                        invoiceId,
                        user,
                        DRAFT_STATUS
                )
                .orElseThrow(() ->
                        new InvoiceNotFoundException(
                                "Ürün veya hizmet satırı güncellenebilecek taslak fatura bulunamadı."
                        )
                );

        InvoiceItem invoiceItem =
                invoiceItemRepository
                        .findByIdAndInvoice(
                                invoiceItemId,
                                invoice
                        )
                        .orElseThrow(() ->
                                new InvoiceItemNotFoundException(
                                        "Fatura kalemi bulunamadı."
                                )
                        );

        invoiceItem.setProductCode(
                requestDTO.getProductCode()
        );

        invoiceItem.setProductService(
                requestDTO.getProductService()
        );

        invoiceItem.setQuantity(
                requestDTO.getQuantity()
        );

        invoiceItem.setUnit(
                requestDTO.getUnit()
        );

        invoiceItem.setUnitPrice(
                requestDTO.getUnitPrice()
        );

        invoiceItem.setDiscountRate(
                getValueOrZero(
                        requestDTO.getDiscountRate()
                )
        );

        invoiceItem.setVatRate(
                getValueOrZero(
                        requestDTO.getVatRate()
                )
        );

        calculateInvoiceItemAmounts(
                invoiceItem
        );

        InvoiceItem updatedInvoiceItem =
                invoiceItemRepository.save(
                        invoiceItem
                );

        updateInvoiceTotals(invoice);

        return convertToResponseDTO(
                updatedInvoiceItem
        );
    }

    public void deleteInvoiceItem(
            Long invoiceId,
            Long invoiceItemId,
            String username
    ) {

        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Kullanıcı bulunamadı."
                        )
                );

        /*
         * Ürün veya hizmet satırları yalnızca
         * DRAFT durumundaki faturadan
         * silinebilir.
         */
        Invoice invoice = invoiceRepository
                .findByIdAndUserAndStatus(
                        invoiceId,
                        user,
                        DRAFT_STATUS
                )
                .orElseThrow(() ->
                        new InvoiceNotFoundException(
                                "Ürün veya hizmet satırı silinebilecek taslak fatura bulunamadı."
                        )
                );

        InvoiceItem invoiceItem =
                invoiceItemRepository
                        .findByIdAndInvoice(
                                invoiceItemId,
                                invoice
                        )
                        .orElseThrow(() ->
                                new InvoiceItemNotFoundException(
                                        "Fatura kalemi bulunamadı."
                                )
                        );

        invoiceItemRepository.delete(
                invoiceItem
        );

        updateInvoiceTotals(invoice);
    }

    private void calculateInvoiceItemAmounts(
            InvoiceItem invoiceItem
    ) {

        BigDecimal grossAmount =
                invoiceItem.getQuantity()
                        .multiply(
                                invoiceItem
                                        .getUnitPrice()
                        );

        BigDecimal discountAmount =
                grossAmount
                        .multiply(
                                invoiceItem
                                        .getDiscountRate()
                        )
                        .divide(
                                BigDecimal.valueOf(100),
                                2,
                                RoundingMode.HALF_UP
                        );

        BigDecimal amountAfterDiscount =
                grossAmount.subtract(
                        discountAmount
                );

        BigDecimal vatAmount =
                amountAfterDiscount
                        .multiply(
                                invoiceItem
                                        .getVatRate()
                        )
                        .divide(
                                BigDecimal.valueOf(100),
                                2,
                                RoundingMode.HALF_UP
                        );

        BigDecimal lineTotal =
                amountAfterDiscount.add(
                        vatAmount
                );

        invoiceItem.setDiscountAmount(
                discountAmount.setScale(
                        2,
                        RoundingMode.HALF_UP
                )
        );

        invoiceItem.setVatAmount(
                vatAmount.setScale(
                        2,
                        RoundingMode.HALF_UP
                )
        );

        invoiceItem.setLineTotal(
                lineTotal.setScale(
                        2,
                        RoundingMode.HALF_UP
                )
        );
    }

    private void updateInvoiceTotals(
            Invoice invoice
    ) {

        List<InvoiceItem> invoiceItems =
                invoiceItemRepository
                        .findByInvoice(invoice);

        BigDecimal productServiceTotal =
                BigDecimal.ZERO;

        BigDecimal discountTotal =
                BigDecimal.ZERO;

        BigDecimal vatTotal =
                BigDecimal.ZERO;

        for (
                InvoiceItem invoiceItem
                : invoiceItems
        ) {

            BigDecimal grossAmount =
                    invoiceItem.getQuantity()
                            .multiply(
                                    invoiceItem
                                            .getUnitPrice()
                            );

            productServiceTotal =
                    productServiceTotal.add(
                            grossAmount
                    );

            discountTotal =
                    discountTotal.add(
                            getValueOrZero(
                                    invoiceItem
                                            .getDiscountAmount()
                            )
                    );

            vatTotal =
                    vatTotal.add(
                            getValueOrZero(
                                    invoiceItem
                                            .getVatAmount()
                            )
                    );
        }

        BigDecimal amountWithoutTax =
                productServiceTotal.subtract(
                        discountTotal
                );

        BigDecimal amountWithTax =
                amountWithoutTax.add(
                        vatTotal
                );

        invoice.setProductServiceTotal(
                productServiceTotal.setScale(
                        2,
                        RoundingMode.HALF_UP
                )
        );

        invoice.setDiscountTotal(
                discountTotal.setScale(
                        2,
                        RoundingMode.HALF_UP
                )
        );

        invoice.setVatTotal(
                vatTotal.setScale(
                        2,
                        RoundingMode.HALF_UP
                )
        );

        invoice.setAmountWithoutTax(
                amountWithoutTax.setScale(
                        2,
                        RoundingMode.HALF_UP
                )
        );

        invoice.setAmountWithTax(
                amountWithTax.setScale(
                        2,
                        RoundingMode.HALF_UP
                )
        );

        invoice.setGrandTotal(
                amountWithTax.setScale(
                        2,
                        RoundingMode.HALF_UP
                )
        );

        invoiceRepository.save(invoice);
    }

    private BigDecimal getValueOrZero(
            BigDecimal value
    ) {

        return value == null
                ? BigDecimal.ZERO
                : value;
    }

    private InvoiceItemResponseDTO
            convertToResponseDTO(
                    InvoiceItem invoiceItem
            ) {

        InvoiceItemResponseDTO responseDTO =
                new InvoiceItemResponseDTO();

        responseDTO.setId(
                invoiceItem.getId()
        );

        responseDTO.setInvoiceId(
                invoiceItem
                        .getInvoice()
                        .getId()
        );

        responseDTO.setProductCode(
                invoiceItem.getProductCode()
        );

        responseDTO.setProductService(
                invoiceItem.getProductService()
        );

        responseDTO.setQuantity(
                invoiceItem.getQuantity()
        );

        responseDTO.setUnit(
                invoiceItem.getUnit()
        );

        responseDTO.setUnitPrice(
                invoiceItem.getUnitPrice()
        );

        responseDTO.setDiscountRate(
                invoiceItem.getDiscountRate()
        );

        responseDTO.setDiscountAmount(
                invoiceItem.getDiscountAmount()
        );

        responseDTO.setVatRate(
                invoiceItem.getVatRate()
        );

        responseDTO.setVatAmount(
                invoiceItem.getVatAmount()
        );

        responseDTO.setLineTotal(
                invoiceItem.getLineTotal()
        );

        return responseDTO;
    }
}