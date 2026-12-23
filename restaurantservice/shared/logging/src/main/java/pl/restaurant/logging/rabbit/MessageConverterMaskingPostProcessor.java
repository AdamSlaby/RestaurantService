package pl.restaurant.logging.rabbit;

import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.config.BeanPostProcessor;
import pl.restaurant.logging.masking.PayloadMasker;

public class MessageConverterMaskingPostProcessor implements BeanPostProcessor {
    private final ObjectProvider<PayloadMasker> masker;

    public MessageConverterMaskingPostProcessor(ObjectProvider<PayloadMasker> masker) {
        this.masker = masker;
    }

    @Override
    public Object postProcessAfterInitialization(Object bean, String beanName) {
        if (bean instanceof MessageConverter converter && !(bean instanceof MaskingMessageConverter)) {
            return new MaskingMessageConverter(converter, masker.getObject());
        }
        return bean;
    }
}
