package pl.restaurant.orderservice.business.service.payment;

import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;

public interface PayuService {
    String createPayment(Long orderId);
}
