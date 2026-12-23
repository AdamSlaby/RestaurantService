package pl.restaurant.logging.client;

import org.springframework.boot.restclient.RestClientCustomizer;
import org.springframework.http.MediaType;
import org.springframework.http.converter.HttpMessageConverter;
import org.springframework.http.converter.SmartHttpMessageConverter;
import org.springframework.web.client.RestClient;
import pl.restaurant.logging.masking.PayloadMasker;

public class PayloadLoggingRestClientCustomizer implements RestClientCustomizer {
    private final PayloadLoggingInterceptor interceptor;
    private final PayloadMasker masker;

    public PayloadLoggingRestClientCustomizer(PayloadLoggingInterceptor interceptor, PayloadMasker masker) {
        this.interceptor = interceptor;
        this.masker = masker;
    }

    @Override
    public void customize(RestClient.Builder builder) {
        builder.requestInterceptor(interceptor).configureMessageConverters(converters -> converters.configureMessageConvertersList(
                list -> list.replaceAll(this::maskingJson)));
    }

    @SuppressWarnings("unchecked")
    private HttpMessageConverter<?> maskingJson(HttpMessageConverter<?> converter) {
        if (converter instanceof SmartHttpMessageConverter<?> smart && !(converter instanceof MaskingBodyConverter) && writesJson(converter)) {
            return new MaskingBodyConverter((SmartHttpMessageConverter<Object>) smart, masker);
        }
        return converter;
    }

    private static boolean writesJson(HttpMessageConverter<?> converter) {
        return converter.getSupportedMediaTypes().stream().anyMatch(MediaType.APPLICATION_JSON::isCompatibleWith);
    }
}
