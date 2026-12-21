package pl.restaurant.logging;

import java.util.Set;

public interface PayloadLoggingPolicy {
    Set<String> fieldsToMask();

    int payloadMaxLength();

    boolean responsePayloads();
}
