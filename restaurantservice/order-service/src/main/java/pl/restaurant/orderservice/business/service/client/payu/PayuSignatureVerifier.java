package pl.restaurant.orderservice.business.service.client.payu;

public interface PayuSignatureVerifier {
    void verify(byte[] body, String signatureHeader);
}
