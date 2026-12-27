package pl.restaurant.supplyservice.business.service;

import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pl.restaurant.supplyservice.api.mapper.GoodMapper;
import pl.restaurant.supplyservice.api.request.Good;
import pl.restaurant.supplyservice.business.model.Delivery;
import pl.restaurant.supplyservice.data.entity.InvoiceEntity;
import pl.restaurant.supplyservice.data.entity.UnitEntity;
import pl.restaurant.supplyservice.data.repository.GoodRepo;

import java.util.ArrayList;
import java.util.List;

@Service
@AllArgsConstructor
public class GoodServiceImpl implements GoodService {
    private GoodRepo goodRepo;
    private UnitService unitService;
    private SupplyService supplyService;

    @Override
    public void addGood(Good good, InvoiceEntity invoice, String fieldName, boolean updateSupply) {
        UnitEntity unit = unitService.getUnit(good.getUnitId(), fieldName + "unitId");
        goodRepo.save(GoodMapper.mapObjectToData(good, invoice, unit));
        if (updateSupply)
            supplyService.addSupplyValue(invoice.getRestaurantId(), good, unit, fieldName + "unitId");
    }

    @Override
    @Transactional
    public void replaceGoods(InvoiceEntity invoice, Long previousRestaurantId, List<Good> goods) {
        List<Delivery> previous = new ArrayList<>(goodRepo.getDeliveries(invoice.getInvoiceId()));
        boolean sameRestaurant = previousRestaurantId.equals(invoice.getRestaurantId());
        goodRepo.deleteAllByInvoice(invoice.getInvoiceId());
        for (int i = 0; i < goods.size(); i++) {
            boolean alreadyInStock = sameRestaurant && previous.remove(deliveryOf(goods.get(i)));
            addGood(goods.get(i), invoice, "goods[" + i + "].", !alreadyInStock);
        }
        previous.forEach(delivery -> supplyService.takeBack(previousRestaurantId, delivery));
    }

    private static Delivery deliveryOf(Good good) {
        return new Delivery(good.getIngredientId(), good.getQuantity(), good.getUnitId());
    }
}
