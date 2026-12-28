package pl.restaurant.supplyservice.integration;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.supplyservice.api.request.InvoiceFilters;
import pl.restaurant.supplyservice.api.request.SortDirection;
import pl.restaurant.supplyservice.api.request.SortEvent;
import pl.restaurant.supplyservice.api.response.InvoiceShortInfo;
import pl.restaurant.supplyservice.business.service.InvoiceService;
import pl.restaurant.supplyservice.data.entity.AddressEntity;
import pl.restaurant.supplyservice.data.entity.InvoiceEntity;
import pl.restaurant.supplyservice.data.repository.InvoiceRepo;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.IntStream;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class InvoiceListTest extends PostgresTest {
    private static final int INVOICES = 18;
    private static final LocalDate DAY = LocalDate.of(2026, 12, 24);

    @Autowired
    private InvoiceService invoiceService;

    @Autowired
    private InvoiceRepo invoiceRepo;

    @MockitoBean
    private RestaurantAccess restaurantAccess;

    private List<String> newestFirst;

    @BeforeEach
    void addInvoicesOfOneDayAtOnePrice() {
        newestFirst = IntStream.range(0, INVOICES).mapToObj(i -> savedInvoice("FV/" + i)).toList().reversed();
    }

    @AfterEach
    void clear() {
        invoiceRepo.deleteAll();
    }

    @Test
    void theNewestInvoicesComeFirst() {
        assertThat(numbersOnBothPages(null)).isEqualTo(newestFirst);
    }

    @Test
    void aSortTurnedOffGivesTheNewestInvoicesFirst() {
        assertThat(numbersOnBothPages(new SortEvent("price", SortDirection.EMPTY))).isEqualTo(newestFirst);
    }

    @Test
    void invoicesOfTheSameDayComeNewestFirst() {
        assertThat(numbersOnBothPages(new SortEvent("date", SortDirection.ASC))).isEqualTo(newestFirst);
    }

    @Test
    void invoicesAtTheSamePriceComeNewestFirst() {
        assertThat(numbersOnBothPages(new SortEvent("price", SortDirection.DESC))).isEqualTo(newestFirst);
    }

    private List<String> numbersOnBothPages(SortEvent sort) {
        return Stream.of(0, 1)
                .flatMap(page -> invoiceService.getInvoiceList(new InvoiceFilters(1L, null, null, null, sort, page))
                        .getInvoices().stream())
                .map(InvoiceShortInfo::getNr)
                .toList();
    }

    private String savedInvoice(String number) {
        return invoiceRepo.save(InvoiceEntity.builder().invoiceNr(number).restaurantId(1L).date(DAY).completionDate(DAY)
                .sellerName("Młyn").buyerName("Restauracja").sellerNip("1234563218").buyerNip("1234563218")
                .price(BigDecimal.TEN).sellerAddress(address()).buyerAddress(address()).build()).getInvoiceNr();
    }

    private static AddressEntity address() {
        return AddressEntity.builder().city("Kraków").street("Długa").houseNr("2").flatNr("3").postcode("30-001").build();
    }
}
