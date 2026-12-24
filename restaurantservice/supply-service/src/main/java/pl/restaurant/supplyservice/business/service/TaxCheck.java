package pl.restaurant.supplyservice.business.service;

import lombok.AllArgsConstructor;
import org.springframework.stereotype.Component;
import pl.restaurant.supplyservice.api.request.TaxType;

import java.math.BigDecimal;

@Component
@AllArgsConstructor
public class TaxCheck {
    private final InvoicePolicy invoicePolicy;

    public boolean differs(BigDecimal netPrice, TaxType taxType, BigDecimal taxPrice) {
        return taxType.taxOn(netPrice).subtract(taxPrice).abs().compareTo(invoicePolicy.taxTolerance()) > 0;
    }
}
