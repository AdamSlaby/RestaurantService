package pl.restaurant.supplyservice.unit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.function.Executable;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.mock.web.MockHttpServletRequest;
import pl.restaurant.supplyservice.api.controller.InvoiceController;
import pl.restaurant.supplyservice.api.controller.SupplyController;
import pl.restaurant.supplyservice.api.request.Invoice;
import pl.restaurant.supplyservice.api.request.InvoiceFilters;
import pl.restaurant.supplyservice.api.request.NewSupply;
import pl.restaurant.supplyservice.api.request.SupplyInfo;
import pl.restaurant.supplyservice.business.service.InvoiceService;
import pl.restaurant.supplyservice.business.service.SupplyService;
import pl.restaurant.security.RestaurantAccess;

import jakarta.servlet.http.HttpServletRequest;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Named.named;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class SupplyControllersAccessTest {
    private static final Long OWN = 3L;
    private static final Long OTHER = 4L;
    private static final RestaurantAccess ACCESS = mock(RestaurantAccess.class);
    private static final InvoiceService INVOICES = mock(InvoiceService.class);
    private static final InvoiceController INVOICE_CONTROLLER = new InvoiceController(INVOICES, ACCESS);
    private static final SupplyController SUPPLY_CONTROLLER = new SupplyController(mock(SupplyService.class), ACCESS);
    private static final HttpServletRequest REQUEST = new MockHttpServletRequest();

    @BeforeEach
    void theCallerMaySeeOnlyTheirOwnRestaurant() {
        doThrow(new AccessDeniedException("other")).when(ACCESS).check(OTHER);
        doThrow(new AccessDeniedException("all")).when(ACCESS).check(null);
        when(INVOICES.getRestaurantId("FV 1")).thenReturn(OTHER);
        when(INVOICES.getRestaurantId("FV 2")).thenReturn(OWN);
    }

    static Stream<Arguments> callsForAnotherRestaurant() {
        return Stream.of(
                refused("an invoice", () -> INVOICE_CONTROLLER.getInvoice("FV 1")),
                refused("the invoices of another restaurant", () -> INVOICE_CONTROLLER.getInvoiceList(filtersOf(OTHER))),
                refused("the invoices of all restaurants", () -> INVOICE_CONTROLLER.getInvoiceList(filtersOf(null))),
                refused("a new invoice", () -> INVOICE_CONTROLLER.addInvoice(invoiceOf(OTHER), REQUEST)),
                refused("a change of another restaurant's invoice", () -> INVOICE_CONTROLLER.updateInvoice(invoiceOf(OWN), "FV 1", REQUEST)),
                refused("a change that names another restaurant", () -> INVOICE_CONTROLLER.updateInvoice(invoiceOf(OTHER), "FV 2", REQUEST)),
                refused("the stock", () -> SUPPLY_CONTROLLER.getAllSupplies(OTHER)),
                refused("a new ingredient in stock", () -> SUPPLY_CONTROLLER.addSupply(newSupplyOf(OTHER), REQUEST)),
                refused("a change of the stock", () -> SUPPLY_CONTROLLER.updateSupplyList(supplyOf(OTHER)))
        );
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("callsForAnotherRestaurant")
    void aCallForAnotherRestaurantIsRefusedBeforeAnythingIsDone(Executable call) {
        assertThrows(AccessDeniedException.class, call);
    }

    private static Arguments refused(String name, Executable call) {
        return Arguments.of(named(name, call));
    }

    private static InvoiceFilters filtersOf(Long restaurantId) {
        InvoiceFilters invoiceFilters = new InvoiceFilters();
        invoiceFilters.setRestaurantId(restaurantId);
        return invoiceFilters;
    }

    private static Invoice invoiceOf(Long restaurantId) {
        Invoice invoice = new Invoice();
        invoice.setRestaurantId(restaurantId);
        return invoice;
    }

    private static NewSupply newSupplyOf(Long restaurantId) {
        NewSupply newSupply = new NewSupply();
        newSupply.setRestaurantId(restaurantId);
        return newSupply;
    }

    private static SupplyInfo supplyOf(Long restaurantId) {
        SupplyInfo supplyInfo = new SupplyInfo();
        supplyInfo.setRestaurantId(restaurantId);
        return supplyInfo;
    }
}
