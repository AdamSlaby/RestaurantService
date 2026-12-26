package pl.restaurant.supplyservice.integration;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import pl.restaurant.supplyservice.api.request.Address;
import pl.restaurant.supplyservice.api.request.Good;
import pl.restaurant.supplyservice.api.request.Invoice;
import pl.restaurant.supplyservice.api.request.TaxType;
import pl.restaurant.supplyservice.api.response.GoodView;
import pl.restaurant.supplyservice.business.exception.UnitNotFoundException;
import pl.restaurant.supplyservice.business.service.InvoiceService;
import pl.restaurant.supplyservice.business.service.MenuServiceClient;
import pl.restaurant.supplyservice.business.service.RestaurantServiceClient;
import pl.restaurant.supplyservice.data.entity.RestaurantIngredientId;
import pl.restaurant.supplyservice.data.entity.SupplyEntity;
import pl.restaurant.supplyservice.data.entity.UnitEntity;
import pl.restaurant.supplyservice.data.repository.GoodRepo;
import pl.restaurant.supplyservice.data.repository.InvoiceRepo;
import pl.restaurant.supplyservice.data.repository.SupplyRepo;
import pl.restaurant.supplyservice.data.repository.UnitRepo;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.testdatabase.PostgresTest;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@SpringBootTest
@ActiveProfiles("test")
class InvoiceStockTest extends PostgresTest {
    private static final int FLOUR = 1;
    private static final int SUGAR = 2;

    @Autowired
    private InvoiceService invoiceService;

    @Autowired
    private InvoiceRepo invoiceRepo;

    @Autowired
    private GoodRepo goodRepo;

    @Autowired
    private SupplyRepo supplyRepo;

    @Autowired
    private UnitRepo unitRepo;

    @MockitoBean
    private RestaurantServiceClient restaurantClient;

    @MockitoBean
    private MenuServiceClient menuClient;

    @MockitoBean
    private RestaurantAccess restaurantAccess;

    @BeforeEach
    void anInvoiceForTwoKilogramsOfFlourAddedToTenOfEach() {
        when(restaurantClient.isRestaurantExist(any())).thenReturn(true);
        when(menuClient.isIngredientsExists(any(), any())).thenReturn(true);
        stock(1L, FLOUR, "10");
        stock(1L, SUGAR, "10");
        stock(2L, FLOUR, "10");
        invoiceService.addInvoice(invoice(1L, good(FLOUR, "2", "KG")), "");
    }

    @AfterEach
    void clear() {
        goodRepo.deleteAll();
        invoiceRepo.deleteAll();
        supplyRepo.deleteAll();
    }

    @Test
    void aCorrectedQuantityMovesTheStockByTheDifference() {
        edit(invoice(1L, good(FLOUR, "5", "KG")));
        assertThat(kilograms(1L, FLOUR)).isEqualByComparingTo("15");

        edit(invoice(1L, good(FLOUR, "50", "DAG")));
        assertThat(kilograms(1L, FLOUR)).isEqualByComparingTo("10.5");
    }

    @Test
    void anEditThatLeavesTheGoodsLeavesTheStock() {
        Invoice edited = invoice(1L, good(FLOUR, "2.00", "KG"));
        edited.setSellerName("Nowy sprzedawca");

        edit(edited);

        assertThat(kilograms(1L, FLOUR)).isEqualByComparingTo("12");
    }

    @Test
    void addedAndRemovedGoodsAreAddedToAndTakenFromTheStock() {
        edit(invoice(1L, good(SUGAR, "3", "KG")));

        assertThat(kilograms(1L, FLOUR)).isEqualByComparingTo("10");
        assertThat(kilograms(1L, SUGAR)).isEqualByComparingTo("13");
    }

    @Test
    void anInvoiceMovedToAnotherRestaurantMovesItsGoods() {
        edit(invoice(2L, good(FLOUR, "2", "KG")));

        assertThat(kilograms(1L, FLOUR)).isEqualByComparingTo("10");
        assertThat(kilograms(2L, FLOUR)).isEqualByComparingTo("12");
    }

    @Test
    void goodsAlreadyUsedUpLeaveAnEmptyStockNotANegativeOne() {
        stock(1L, FLOUR, "1");

        edit(invoice(1L, good(SUGAR, "3", "KG")));

        assertThat(kilograms(1L, FLOUR)).isZero();
    }

    @Test
    void aRefusedEditChangesNeitherTheInvoiceNorTheStock() {
        Good unknownUnit = good(SUGAR, "3", "KG");
        unknownUnit.setUnitId(999);

        assertThatThrownBy(() -> edit(invoice(1L, good(FLOUR, "5", "KG"), unknownUnit)))
                .isInstanceOf(UnitNotFoundException.class);

        assertThat(kilograms(1L, FLOUR)).isEqualByComparingTo("12");
        assertThat(goodRepo.findAll()).singleElement()
                .satisfies(good -> assertThat(good.getQuantity()).isEqualByComparingTo("2"));
    }

    @Test
    void goodsWithAnotherVatThanTheirRateGivesAreKeptAndReported() {
        Good otherTax = good(SUGAR, "3", "KG");
        otherTax.setTaxPrice(new BigDecimal("0.80"));
        Invoice edited = invoice(1L, good(FLOUR, "2", "KG"), otherTax);

        assertThat(invoiceService.updateInvoice("FV/1", edited, "").goodsWithDifferentTax()).containsExactly(1);
        assertThat(invoiceService.getInvoice("FV/1").getGoods())
                .extracting(GoodView::getTaxPrice, GoodView::isTaxDifferent)
                .containsExactly(tuple(new BigDecimal("0.50"), false), tuple(new BigDecimal("0.80"), true));
    }

    private void edit(Invoice invoice) {
        invoiceService.updateInvoice("FV/1", invoice, "");
    }

    private void stock(Long restaurantId, int ingredientId, String kilograms) {
        supplyRepo.save(SupplyEntity.builder()
                .restaurantIngredientId(new RestaurantIngredientId(restaurantId, ingredientId))
                .quantity(new BigDecimal(kilograms)).unit(unit("KG")).build());
    }

    private BigDecimal kilograms(Long restaurantId, int ingredientId) {
        SupplyEntity supply = supplyRepo.findById(new RestaurantIngredientId(restaurantId, ingredientId)).orElseThrow();
        assertThat(supply.getUnit().getUnitId()).isEqualTo(unit("KG").getUnitId());
        return supply.getQuantity();
    }

    private UnitEntity unit(String name) {
        return unitRepo.findByCode(name).orElseThrow();
    }

    private Good good(int ingredientId, String quantity, String unit) {
        return new Good(ingredientId, new BigDecimal(quantity), unit(unit).getUnitId(), BigDecimal.TEN, BigDecimal.ZERO,
                BigDecimal.TEN, TaxType.C, new BigDecimal("0.50"));
    }

    private static Invoice invoice(Long restaurantId, Good... goods) {
        Address address = new Address("Kielce", "Warszawska", "10", "102", "25-300");
        return new Invoice("FV/1", restaurantId, LocalDate.of(2026, 12, 14), "Hurtownia", "Restauracja", address,
                address, "5357883081", "5357883081", LocalDate.of(2026, 12, 15), BigDecimal.TEN, List.of(goods));
    }
}
