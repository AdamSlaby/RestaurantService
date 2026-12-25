package pl.restaurant.orderservice.business.exception;

import org.springframework.http.HttpRequest;
import org.springframework.http.client.ClientHttpResponse;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.stream.Collectors;

public class DishRefusalHandler implements RestClient.ResponseSpec.ErrorHandler {
    private static final JsonMapper MAPPER = JsonMapper.builderWithJackson2Defaults().build();

    @Override
    public void handle(HttpRequest request, ClientHttpResponse response) throws IOException {
        byte[] body = response.getBody().readAllBytes();
        Map<String, String> refusal = dishRefusal(read(body));
        if (!refusal.isEmpty()) {
            throw new SupplyErrorException(refusal);
        }
        throw HttpClientErrorException.create(response.getStatusCode(), response.getStatusText(), response.getHeaders(),
                body, StandardCharsets.UTF_8);
    }

    private static Map<String, Object> read(byte[] body) {
        try {
            return MAPPER.readValue(body, new TypeReference<>() { });
        } catch (JacksonException e) {
            return Map.of();
        }
    }

    private static Map<String, String> dishRefusal(Map<String, Object> body) {
        return body.entrySet().stream()
                .filter(entry -> entry.getKey().equals("message") || entry.getKey().startsWith("orders"))
                .filter(entry -> entry.getValue() instanceof String)
                .collect(Collectors.toMap(Map.Entry::getKey, entry -> entry.getValue().toString()));
    }
}
