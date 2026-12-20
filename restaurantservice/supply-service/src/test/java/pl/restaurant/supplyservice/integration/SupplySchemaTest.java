package pl.restaurant.supplyservice.integration;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.testcontainers.postgresql.PostgreSQLContainer;
import pl.restaurant.supplyservice.api.request.TaxType;
import pl.restaurant.supplyservice.data.entity.AddressEntity;
import pl.restaurant.supplyservice.data.entity.GoodEntity;
import pl.restaurant.supplyservice.data.entity.InvoiceEntity;
import pl.restaurant.supplyservice.data.entity.UnitEntity;
import pl.restaurant.supplyservice.data.repository.GoodRepo;
import pl.restaurant.supplyservice.data.repository.InvoiceRepo;
import pl.restaurant.supplyservice.data.repository.UnitRepo;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest(properties = {
        "spring.flyway.enabled=true",
        "spring.jpa.hibernate.ddl-auto=validate",
        "spring.jpa.properties.hibernate.hbm2ddl.create_namespaces=false"})
@ActiveProfiles("test")
class SupplySchemaTest {
    @ServiceConnection
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:18");

    static {
        POSTGRES.start();
    }

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private UnitRepo unitRepo;

    @Autowired
    private InvoiceRepo invoiceRepo;

    @Autowired
    private GoodRepo goodRepo;

    @Test
    void theMigrationsCreateTheSupplySchemaThatTheEntitiesExpect() {
        assertThat(jdbcTemplate.queryForList(
                "select table_name from information_schema.tables where table_schema = 'supply' order by table_name",
                String.class)).containsExactly("address", "flyway_schema_history", "good", "invoice", "supply", "unit");
        assertThat(jdbcTemplate.queryForList(
                "select version from supply.flyway_schema_history where success and version is not null order by installed_rank",
                String.class)).containsExactly("1");
    }

    @Test
    void anInvoiceWithAGoodIsStoredAndOnlyKnownTaxTypesAreAccepted() {
        UnitEntity unit = unitRepo.save(UnitEntity.builder().name("kg").build());
        InvoiceEntity invoice = invoiceRepo.save(InvoiceEntity.builder()
                .restaurantId(1L).invoiceNr("FV/1/2026").date(LocalDate.parse("2026-12-18"))
                .completionDate(LocalDate.parse("2026-12-19")).price(new BigDecimal("123.00"))
                .sellerName("Hurtownia").sellerNip("1234567890").sellerAddress(address())
                .buyerName("Restauracja").buyerNip("0987654321").buyerAddress(address())
                .build());
        GoodEntity good = goodRepo.save(GoodEntity.builder().invoice(invoice).ingredientId(1).unit(unit)
                .quantity(new BigDecimal("10.00")).unitNetPrice(new BigDecimal("10.00")).discount(BigDecimal.ZERO)
                .netPrice(new BigDecimal("100.00")).taxType(TaxType.A).taxPrice(new BigDecimal("23.00")).build());

        assertThat(goodRepo.findById(good.getGoodId()).orElseThrow().getTaxType()).isEqualTo(TaxType.A);
        assertThat(jdbcTemplate.queryForObject("select date::text from supply.invoice where invoice_id = ?",
                String.class, invoice.getInvoiceId())).isEqualTo("2026-12-18");
        assertThatThrownBy(() -> jdbcTemplate.update("update supply.good set tax_type = 'X' where good_id = ?",
                good.getGoodId())).isInstanceOf(DataIntegrityViolationException.class)
                .hasMessageContaining("good_tax_type_ck");
        goodRepo.deleteAll();
        invoiceRepo.deleteAll();
        unitRepo.deleteAll();
    }

    private static AddressEntity address() {
        return AddressEntity.builder().city("Kraków").street("Długa").houseNr("2").flatNr("3").postcode("30-001").build();
    }
}
