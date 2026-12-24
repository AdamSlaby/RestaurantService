package pl.restaurant.supplyservice.business.service;

import pl.restaurant.supplyservice.api.request.Good;
import pl.restaurant.supplyservice.data.entity.InvoiceEntity;

import java.util.List;

public interface GoodService {
    void addGood(Good good, InvoiceEntity invoice, String fieldName, boolean updateSupply);

    void replaceGoods(InvoiceEntity invoice, Long previousRestaurantId, List<Good> goods);
}
