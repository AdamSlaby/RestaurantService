package pl.restaurant.orderservice.business.exception;

import tools.jackson.databind.json.JsonMapper;
import feign.Response;
import feign.codec.DefaultErrorDecoder;
import feign.codec.ErrorDecoder;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import pl.restaurant.orderservice.api.request.ExceptionMessage;
import tools.jackson.core.JacksonException;

import java.io.IOException;
import java.io.InputStream;

@Component
public class AppFeignErrorDecoder implements ErrorDecoder {
    private static final JsonMapper MAPPER = JsonMapper.builderWithJackson2Defaults().build();
    private final ErrorDecoder defaultErrorDecoder = new DefaultErrorDecoder();

    @Override
    public Exception decode(String s, Response response) {
        ExceptionMessage message = null;
        try (InputStream stream = response.body().asInputStream()) {
            message = MAPPER.readValue(stream, ExceptionMessage.class);
        } catch (IOException | JacksonException e) {
            return new Exception(e.getMessage());
        }
        if (HttpStatus.valueOf(response.status()).is4xxClientError()) {
            throw new SupplyErrorException(message.getMessage());
        }
        return defaultErrorDecoder.decode(s, response);
    }
}
