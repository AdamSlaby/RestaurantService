package pl.restaurant.logging.http;

import org.springframework.core.MethodParameter;
import org.springframework.http.HttpInputMessage;
import org.springframework.http.MediaType;
import org.springframework.http.converter.HttpMessageConverter;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.servlet.mvc.method.annotation.RequestBodyAdviceAdapter;
import org.springframework.web.servlet.mvc.method.annotation.ResponseBodyAdvice;
import pl.restaurant.logging.PayloadLoggingPolicy;
import pl.restaurant.logging.masking.PayloadMasker;

import java.lang.reflect.Type;
import java.nio.charset.StandardCharsets;

@ControllerAdvice
public class PayloadCapturingAdvice extends RequestBodyAdviceAdapter implements ResponseBodyAdvice<Object> {
    static final String REQUEST_PAYLOAD = PayloadCapturingAdvice.class.getName() + ".request";
    static final String RESPONSE_PAYLOAD = PayloadCapturingAdvice.class.getName() + ".response";

    private final PayloadMasker masker;
    private final PayloadLoggingPolicy policy;

    public PayloadCapturingAdvice(PayloadMasker masker, PayloadLoggingPolicy policy) {
        this.masker = masker;
        this.policy = policy;
    }

    @Override
    public boolean supports(MethodParameter parameter, Type targetType,
                            Class<? extends HttpMessageConverter<?>> converterType) {
        return true;
    }

    @Override
    public Object afterBodyRead(Object body, HttpInputMessage inputMessage, MethodParameter parameter, Type targetType,
                                Class<? extends HttpMessageConverter<?>> converterType) {
        RequestAttributes attributes = RequestContextHolder.getRequestAttributes();
        if (attributes != null) {
            attributes.setAttribute(REQUEST_PAYLOAD, mask(body, inputMessage.getHeaders().getContentType()),
                    RequestAttributes.SCOPE_REQUEST);
        }
        return body;
    }

    @Override
    public boolean supports(MethodParameter returnType, Class<? extends HttpMessageConverter<?>> converterType) {
        return policy.responsePayloads();
    }

    @Override
    public Object beforeBodyWrite(Object body, MethodParameter returnType, MediaType contentType,
                                  Class<? extends HttpMessageConverter<?>> converterType,
                                  ServerHttpRequest request, ServerHttpResponse response) {
        if (body != null && request instanceof ServletServerHttpRequest servletRequest) {
            servletRequest.getServletRequest().setAttribute(RESPONSE_PAYLOAD, mask(body, contentType));
        }
        return body;
    }

    private String mask(Object body, MediaType contentType) {
        String type = contentType == null ? null : contentType.toString();
        if (body instanceof byte[] bytes) {
            return masker.maskBody(bytes, type);
        }
        if (body instanceof CharSequence text) {
            return masker.maskBody(text.toString().getBytes(StandardCharsets.UTF_8), type);
        }
        return masker.mask(body);
    }
}
