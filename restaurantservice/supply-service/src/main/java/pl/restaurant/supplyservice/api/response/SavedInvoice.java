package pl.restaurant.supplyservice.api.response;

import java.util.List;

public record SavedInvoice(List<Integer> goodsWithDifferentTax) {
}
