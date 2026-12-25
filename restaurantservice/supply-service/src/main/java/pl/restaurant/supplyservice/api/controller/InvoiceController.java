package pl.restaurant.supplyservice.api.controller;

import lombok.AllArgsConstructor;
import org.springframework.web.bind.annotation.*;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.supplyservice.api.request.Invoice;
import pl.restaurant.supplyservice.api.request.InvoiceFilters;
import pl.restaurant.supplyservice.api.response.InvoiceListView;
import pl.restaurant.supplyservice.api.response.InvoiceView;
import pl.restaurant.supplyservice.api.response.SavedInvoice;
import pl.restaurant.supplyservice.api.response.TaxRate;
import pl.restaurant.supplyservice.business.service.InvoiceService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import java.util.List;

@RestController
@RequestMapping("/invoice")
@AllArgsConstructor
public class InvoiceController {
    private InvoiceService invoiceService;
    private RestaurantAccess restaurantAccess;

    @GetMapping("/")
    public InvoiceView getInvoice(@RequestParam("nr") String invoiceNr) {
        restaurantAccess.check(invoiceService.getRestaurantId(invoiceNr));
        return invoiceService.getInvoice(invoiceNr);
    }

    @PostMapping("/list")
    public InvoiceListView getInvoiceList(@RequestBody @Valid InvoiceFilters filters) {
        restaurantAccess.check(filters.getRestaurantId());
        return invoiceService.getInvoiceList(filters);
    }

    @GetMapping("/tax-types")
    public List<TaxRate> getTaxRates() {
        return invoiceService.getTaxRates();
    }

    @PostMapping("/")
    public SavedInvoice addInvoice(@RequestBody @Valid Invoice invoice, HttpServletRequest request) {
        restaurantAccess.check(invoice.getRestaurantId());
        return invoiceService.addInvoice(invoice, request.getHeader("Authorization"));
    }

    @PutMapping("/")
    public SavedInvoice updateInvoice(@RequestBody @Valid Invoice invoice, @RequestParam("nr") String invoiceNr,
                              HttpServletRequest request) {
        restaurantAccess.check(invoiceService.getRestaurantId(invoiceNr));
        restaurantAccess.check(invoice.getRestaurantId());
        return invoiceService.updateInvoice(invoiceNr, invoice, request.getHeader("Authorization"));
    }
}
