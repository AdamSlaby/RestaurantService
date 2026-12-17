package pl.restaurant.orderservice.business.exception;

import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;
import feign.Response;
import feign.codec.ErrorDecoder;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import pl.restaurant.orderservice.api.request.ExceptionMessage;
import tools.jackson.core.JacksonException;

import java.io.InputStream;

@Component
public class AppFeignErrorDecoder implements ErrorDecoder {
    private final ErrorDecoder defaultErrorDecoder = new Default();

    @Override
    public Exception decode(String s, Response response) {
        ExceptionMessage message = null;
        try (InputStream stream = response.body().asInputStream()) {
            ObjectMapper mapper = new JsonMapper();
            message = mapper.readValue(stream, ExceptionMessage.class);
        } catch (JacksonException e) {
            return new Exception(e.getMessage());
        }
        if (HttpStatus.valueOf(response.status()).is4xxClientError()) {
            throw new SupplyErrorException(message.getMessage());
        }
        return defaultErrorDecoder.decode(s, response);
    }
}
