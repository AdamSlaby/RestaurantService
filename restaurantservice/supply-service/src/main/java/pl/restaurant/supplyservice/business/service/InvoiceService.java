package pl.restaurant.supplyservice.business.service;

import pl.restaurant.supplyservice.api.request.Invoice;
import pl.restaurant.supplyservice.api.request.InvoiceFilters;
import pl.restaurant.supplyservice.api.response.InvoiceListView;
import pl.restaurant.supplyservice.api.response.InvoiceView;
import pl.restaurant.supplyservice.api.response.SavedInvoice;
import pl.restaurant.supplyservice.api.response.TaxRate;

import java.util.List;

public interface InvoiceService {
    Long getRestaurantId(String invoiceNr);

    InvoiceView getInvoice(String invoiceNr);

    InvoiceListView getInvoiceList(InvoiceFilters filters);

    List<TaxRate> getTaxRates();

    SavedInvoice addInvoice(Invoice invoice, String authorizationHeader);

    SavedInvoice updateInvoice(String invoiceNr, Invoice invoice, String authorizationHeader);
}
