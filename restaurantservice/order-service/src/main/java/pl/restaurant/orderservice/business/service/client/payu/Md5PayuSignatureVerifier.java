package pl.restaurant.orderservice.business.service.client.payu;

import org.springframework.stereotype.Component;
import org.springframework.util.DigestUtils;
import pl.restaurant.orderservice.business.exception.InvalidPayuSignatureException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

@Component
public class Md5PayuSignatureVerifier implements PayuSignatureVerifier {
    private final PayuPolicy policy;

    public Md5PayuSignatureVerifier(PayuPolicy policy) {
        this.policy = policy;
    }

    @Override
    public void verify(byte[] body, String signatureHeader) {
        if (signatureHeader == null) {
            throw new InvalidPayuSignatureException();
        }
        Map<String, String> parts = new HashMap<>();
        for (String part : signatureHeader.split(";")) {
            String[] keyValue = part.split("=", 2);
            if (keyValue.length == 2) {
                parts.put(keyValue[0].trim(), keyValue[1].trim());
            }
        }
        String signature = parts.get("signature");
        if (signature == null || !"MD5".equalsIgnoreCase(parts.get("algorithm"))) {
            throw new InvalidPayuSignatureException();
        }
        byte[] key = policy.secondKey().getBytes(StandardCharsets.UTF_8);
        byte[] signed = Arrays.copyOf(body, body.length + key.length);
        System.arraycopy(key, 0, signed, body.length, key.length);
        String expected = DigestUtils.md5DigestAsHex(signed);
        if (!MessageDigest.isEqual(expected.getBytes(StandardCharsets.US_ASCII),
                signature.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.US_ASCII))) {
            throw new InvalidPayuSignatureException();
        }
    }
}
