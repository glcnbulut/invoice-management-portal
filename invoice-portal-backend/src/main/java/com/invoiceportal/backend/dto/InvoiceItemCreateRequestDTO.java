package com.invoiceportal.backend.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

@Data
public class InvoiceItemCreateRequestDTO {

    private Long invoiceId;

    @NotBlank(message = "Ürün kodu zorunludur")
    private String productCode;

    @NotBlank(message = "Ürün veya hizmet bilgisi zorunludur")
    private String productService;

    @NotNull(message = "Miktar zorunludur")
    @Positive(message = "Miktar sıfırdan büyük olmalıdır")
    private BigDecimal quantity;

    @NotBlank(message = "Birim seçimi zorunludur")
    private String unit;

    @NotNull(message = "Birim fiyat zorunludur")
    @DecimalMin(
            value = "0.00",
            inclusive = true,
            message = "Birim fiyat negatif olamaz"
    )
    private BigDecimal unitPrice;

    @DecimalMin(
            value = "0.00",
            message = "İskonto oranı negatif olamaz"
    )
    @DecimalMax(
            value = "100.00",
            message = "İskonto oranı 100'den büyük olamaz"
    )
    private BigDecimal discountRate;

    @DecimalMin(
            value = "0.00",
            message = "KDV oranı negatif olamaz"
    )
    @DecimalMax(
            value = "100.00",
            message = "KDV oranı 100'den büyük olamaz"
    )
    private BigDecimal vatRate;
}