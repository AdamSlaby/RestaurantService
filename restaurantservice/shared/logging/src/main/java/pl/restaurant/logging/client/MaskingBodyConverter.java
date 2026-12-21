package pl.restaurant.logging.client;

import org.springframework.core.ResolvableType;
import org.springframework.http.HttpInputMessage;
import org.springframework.http.HttpOutputMessage;
import org.springframework.http.HttpRequest;
import org.springframework.http.MediaType;
import org.springframework.http.converter.SmartHttpMessageConverter;
import pl.restaurant.logging.masking.PayloadMasker;

import java.io.IOException;
import java.util.List;
import java.util.Map;

final class MaskingBodyConverter implements SmartHttpMessageConverter<Object> {
    static final String MASKED_BODY = MaskingBodyConverter.class.getName() + ".maskedBody";

    private final SmartHttpMessageConverter<Object> delegate;
    private final PayloadMasker masker;

    MaskingBodyConverter(SmartHttpMessageConverter<Object> delegate, PayloadMasker masker) {
        this.delegate = delegate;
        this.masker = masker;
    }

    @Override
    public List<MediaType> getSupportedMediaTypes() {
        return delegate.getSupportedMediaTypes();
    }

    @Override
    public List<MediaType> getSupportedMediaTypes(Class<?> type) {
        return delegate.getSupportedMediaTypes(type);
    }

    @Override
    public boolean canRead(Class<?> type, MediaType mediaType) {
        return delegate.canRead(type, mediaType);
    }

    @Override
    public boolean canRead(ResolvableType type, MediaType mediaType) {
        return delegate.canRead(type, mediaType);
    }

    @Override
    public Object read(Class<?> type, HttpInputMessage inputMessage) throws IOException {
        return delegate.read(ResolvableType.forClass(type), inputMessage, null);
    }

    @Override
    public Object read(ResolvableType type, HttpInputMessage inputMessage, Map<String, Object> hints) throws IOException {
        return delegate.read(type, inputMessage, hints);
    }

    @Override
    public boolean canWrite(Class<?> type, MediaType mediaType) {
        return delegate.canWrite(type, mediaType);
    }

    @Override
    public boolean canWrite(ResolvableType targetType, Class<?> valueClass, MediaType mediaType) {
        return delegate.canWrite(targetType, valueClass, mediaType);
    }

    @Override
    public void write(Object body, MediaType contentType, HttpOutputMessage outputMessage) throws IOException {
        delegate.write(body, contentType, outputMessage);
        remember(body, outputMessage);
    }

    @Override
    public void write(Object body, ResolvableType type, MediaType contentType, HttpOutputMessage outputMessage,
            Map<String, Object> hints) throws IOException {
        delegate.write(body, type, contentType, outputMessage, hints);
        remember(body, outputMessage);
    }

    private void remember(Object body, HttpOutputMessage outputMessage) {
        if (outputMessage instanceof HttpRequest request) {
            request.getAttributes().put(MASKED_BODY, masker.mask(body));
        }
    }
}
