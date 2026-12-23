package pl.restaurant.employeeservice.business.exception;

import feign.Response;
import feign.codec.DefaultErrorDecoder;
import feign.codec.ErrorDecoder;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

@Component
public class AppFeignErrorDecoder implements ErrorDecoder {
    private final ErrorDecoder defaultErrorDecoder = new DefaultErrorDecoder();

    @Override
    public Exception decode(String s, Response response) {
        if (HttpStatus.valueOf(response.status()).is4xxClientError()) {
            throw new RestaurantNotFoundException();
        }
        return defaultErrorDecoder.decode(s, response);
    }
}
