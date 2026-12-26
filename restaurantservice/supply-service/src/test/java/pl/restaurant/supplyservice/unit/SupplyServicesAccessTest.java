package pl.restaurant.supplyservice.unit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.function.Executable;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.security.access.AccessDeniedException;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.supplyservice.api.request.Invoice;
import pl.restaurant.supplyservice.api.request.InvoiceFilters;
import pl.restaurant.supplyservice.api.request.NewSupply;
import pl.restaurant.supplyservice.api.request.SupplyInfo;
import pl.restaurant.supplyservice.business.service.GoodService;
import pl.restaurant.supplyservice.business.service.InvoiceServiceImpl;
import pl.restaurant.supplyservice.business.service.MenuServiceClient;
import pl.restaurant.supplyservice.business.service.RestaurantServiceClient;
import pl.restaurant.supplyservice.business.service.SupplyServiceImpl;
import pl.restaurant.supplyservice.business.service.TaxCheck;
import pl.restaurant.supplyservice.business.service.UnitService;
import pl.restaurant.supplyservice.data.entity.InvoiceEntity;
import pl.restaurant.supplyservice.data.repository.AddressRepo;
import pl.restaurant.supplyservice.data.repository.InvoiceRepo;
import pl.restaurant.supplyservice.data.repository.SupplyRepo;

import java.util.Optional;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Named.named;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class SupplyServicesAccessTest {
    private static final Long OWN = 3L;
    private static final Long OTHER = 4L;
    private static final RestaurantAccess ACCESS = mock(RestaurantAccess.class);
    private static final InvoiceRepo INVOICES = mock(InvoiceRepo.class);
    private static final SupplyRepo SUPPLIES = mock(SupplyRepo.class);
    private static final InvoiceServiceImpl INVOICE_SERVICE = new InvoiceServiceImpl(mock(RestaurantServiceClient.class),
            mock(MenuServiceClient.class), INVOICES, mock(AddressRepo.class), mock(GoodService.class),
            mock(TaxCheck.class), ACCESS);
    private static final SupplyServiceImpl SUPPLY_SERVICE = new SupplyServiceImpl(SUPPLIES, mock(UnitService.class),
            mock(MenuServiceClient.class), mock(RestaurantServiceClient.class), ACCESS);
    private static final String AUTHORIZATION = "Bearer token";

    @BeforeEach
    void theCallerMaySeeOnlyTheirOwnRestaurant() {
        doThrow(new AccessDeniedException("other")).when(ACCESS).check(OTHER);
        doThrow(new AccessDeniedException("all")).when(ACCESS).check(null);
        when(INVOICES.getByInvoiceNr("FV 1")).thenReturn(Optional.of(InvoiceEntity.builder().restaurantId(OTHER).build()));
        when(INVOICES.getByInvoiceNr("FV 2")).thenReturn(Optional.of(InvoiceEntity.builder().restaurantId(OWN).build()));
    }

    static Stream<Arguments> callsForAnotherRestaurant() {
        return Stream.of(
                refused("an invoice", () -> INVOICE_SERVICE.getInvoice("FV 1")),
                refused("the invoices of another restaurant", () -> INVOICE_SERVICE.getInvoiceList(filtersOf(OTHER))),
                refused("the invoices of all restaurants", () -> INVOICE_SERVICE.getInvoiceList(filtersOf(null))),
                refused("a new invoice", () -> INVOICE_SERVICE.addInvoice(invoiceOf(OTHER), AUTHORIZATION)),
                refused("a change of another restaurant's invoice", () -> INVOICE_SERVICE.updateInvoice("FV 1", invoiceOf(OWN), AUTHORIZATION)),
                refused("a change that names another restaurant", () -> INVOICE_SERVICE.updateInvoice("FV 2", invoiceOf(OTHER), AUTHORIZATION)),
                refused("the stock", () -> SUPPLY_SERVICE.getAllSupplies(OTHER)),
                refused("a new ingredient in stock", () -> SUPPLY_SERVICE.addSupply(newSupplyOf(OTHER), AUTHORIZATION)),
                refused("a change of the stock", () -> SUPPLY_SERVICE.updateSupply(supplyOf(OTHER)))
        );
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("callsForAnotherRestaurant")
    void aCallForAnotherRestaurantIsRefusedBeforeAnythingIsDone(Executable call) {
        assertThrows(AccessDeniedException.class, call);

        verify(INVOICES, never()).save(any());
        verify(SUPPLIES, never()).save(any());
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
