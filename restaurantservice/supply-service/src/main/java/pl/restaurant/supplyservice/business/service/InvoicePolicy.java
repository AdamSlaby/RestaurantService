package pl.restaurant.supplyservice.business.service;

import java.math.BigDecimal;

public interface InvoicePolicy {
    BigDecimal taxTolerance();
}
