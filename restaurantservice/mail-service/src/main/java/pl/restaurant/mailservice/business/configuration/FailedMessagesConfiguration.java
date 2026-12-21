package pl.restaurant.mailservice.business.configuration;

import org.springframework.amqp.core.Declarables;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.rabbit.retry.MessageRecoverer;
import org.springframework.amqp.rabbit.retry.RepublishMessageRecoverer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import pl.restaurant.mailservice.business.service.MessagingPolicy;

@Configuration(proxyBeanMethods = false)
public class FailedMessagesConfiguration {
    @Bean
    Declarables failedQueues(MessagingPolicy policy) {
        return new Declarables(policy.queues().stream().map(queue -> new Queue(policy.failedQueue(queue))).toList());
    }

    @Bean
    MessageRecoverer failedMessageRecoverer(RabbitTemplate rabbitTemplate, MessagingPolicy policy) {
        return new RepublishMessageRecoverer(rabbitTemplate, "")
                .errorRoutingKeyPrefix(policy.failedQueuePrefix())
                .includeStackTrace(false);
    }
}
