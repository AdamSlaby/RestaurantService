package pl.restaurant.gateway.ratelimit;

import java.util.List;

public interface RateLimitPolicy {
	List<RateLimitRule> rules();

	int trustedProxies();

	int maxClients();
}
