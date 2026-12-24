package pl.restaurant.orderservice.business.service.payment;

import lombok.experimental.UtilityClass;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.UUID;

@UtilityClass
public class PaymentKeys {
    public static String generate() {
        return UUID.randomUUID().toString();
    }

    public static boolean matches(String stored, String given) {
        return stored != null && given != null && MessageDigest.isEqual(stored.getBytes(StandardCharsets.UTF_8),
                given.getBytes(StandardCharsets.UTF_8));
    }
}
