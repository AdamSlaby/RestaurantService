package pl.restaurant.supplyservice.data.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pl.restaurant.supplyservice.business.model.Delivery;
import pl.restaurant.supplyservice.data.entity.GoodEntity;

import java.util.List;

public interface GoodRepo extends JpaRepository<GoodEntity, Long> {
    @Query("""
            select new pl.restaurant.supplyservice.business.model.Delivery(g.ingredientId, g.quantity, g.unit.unitId)
            from GoodEntity g where g.invoice.invoiceId = :iId""")
    List<Delivery> getDeliveries(@Param("iId") Long invoiceId);

    @Modifying
    @Query("delete from GoodEntity g where g.invoice.invoiceId = :iId")
    void deleteAllByInvoice(@Param("iId") Long invoiceId);
}
