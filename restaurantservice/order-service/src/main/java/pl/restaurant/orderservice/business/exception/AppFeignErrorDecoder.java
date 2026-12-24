package pl.restaurant.orderservice.business.exception;

import tools.jackson.databind.json.JsonMapper;
import feign.Response;
import feign.codec.DefaultErrorDecoder;
import feign.codec.ErrorDecoder;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;

import java.io.IOException;
import java.io.InputStream;
import java.util.Map;
import java.util.stream.Collectors;

@Component
public class AppFeignErrorDecoder implements ErrorDecoder {
    private static final JsonMapper MAPPER = JsonMapper.builderWithJackson2Defaults().build();
    private final ErrorDecoder defaultErrorDecoder = new DefaultErrorDecoder();

    @Override
    public Exception decode(String s, Response response) {
        Map<String, String> refusal;
        try (InputStream stream = response.body().asInputStream()) {
            refusal = dishRefusal(MAPPER.readValue(stream, new TypeReference<Map<String, Object>>() { }));
        } catch (IOException | JacksonException e) {
            return new Exception(e.getMessage());
        }
        if (!refusal.isEmpty() && HttpStatus.valueOf(response.status()).is4xxClientError()) {
            throw new SupplyErrorException(refusal);
        }
        return defaultErrorDecoder.decode(s, response);
    }

    private static Map<String, String> dishRefusal(Map<String, Object> body) {
        return body.entrySet().stream()
                .filter(entry -> entry.getKey().equals("message") || entry.getKey().startsWith("orders"))
                .filter(entry -> entry.getValue() instanceof String)
                .collect(Collectors.toMap(Map.Entry::getKey, entry -> entry.getValue().toString()));
    }
}
