package pl.restaurant.logging;

import java.util.List;

public interface ClientLoggingPolicy {
    List<String> skippedClientPaths();
}
