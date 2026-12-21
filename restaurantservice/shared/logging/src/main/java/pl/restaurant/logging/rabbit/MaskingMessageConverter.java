package pl.restaurant.logging.rabbit;

import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessageProperties;
import org.springframework.amqp.support.converter.MessageConversionException;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.amqp.support.converter.SmartMessageConverter;
import pl.restaurant.logging.masking.PayloadMasker;

import java.lang.reflect.Type;

public final class MaskingMessageConverter implements SmartMessageConverter {
    private final MessageConverter delegate;
    private final PayloadMasker masker;

    public MaskingMessageConverter(MessageConverter delegate, PayloadMasker masker) {
        this.delegate = delegate;
        this.masker = masker;
    }

    @Override
    public Message toMessage(Object object, MessageProperties properties) throws MessageConversionException {
        return delegate.toMessage(object, properties);
    }

    @Override
    public Message toMessage(Object object, MessageProperties properties, Type genericType) throws MessageConversionException {
        return delegate.toMessage(object, properties, genericType);
    }

    @Override
    public Object fromMessage(Message message) throws MessageConversionException {
        return remember(message, delegate.fromMessage(message));
    }

    @Override
    public Object fromMessage(Message message, Object conversionHint) throws MessageConversionException {
        Object converted = delegate instanceof SmartMessageConverter smart
                ? smart.fromMessage(message, conversionHint)
                : delegate.fromMessage(message);
        return remember(message, converted);
    }

    private Object remember(Message message, Object converted) {
        if (converted != null && !(converted instanceof byte[]) && !(converted instanceof CharSequence)) {
            ConvertedPayloads.remember(message, masker.mask(converted));
        }
        return converted;
    }
}
