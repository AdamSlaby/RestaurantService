package pl.restaurant.mailservice.business.service;

import java.util.List;

public interface MessagingPolicy {
    List<String> queues();

    String failedQueuePrefix();

    default String failedQueue(String queue) {
        return failedQueuePrefix() + queue;
    }
}
