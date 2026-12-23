package pl.restaurant.gateway.ratelimit;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

public class TokenBuckets {
	private final Cache<String, Bucket> buckets;
	private final Clock clock;

	public TokenBuckets(int maxClients, Duration idleAfter, Clock clock) {
		this.clock = clock;
		this.buckets = Caffeine.newBuilder().maximumSize(maxClients).expireAfterAccess(idleAfter).build();
	}

	public Optional<Duration> take(String key, RateLimitRule rule) {
		Bucket bucket = buckets.get(key, ignored -> new Bucket(rule.requests(), clock.instant()));
		return bucket.take(rule, clock.instant());
	}

	private static final class Bucket {
		private double tokens;
		private Instant updated;

		private Bucket(double tokens, Instant updated) {
			this.tokens = tokens;
			this.updated = updated;
		}

		private synchronized Optional<Duration> take(RateLimitRule rule, Instant now) {
			double perNano = rule.requests() / (double) rule.window().toNanos();
			long elapsed = Math.max(0, Duration.between(updated, now).toNanos());
			tokens = Math.min(rule.requests(), tokens + elapsed * perNano);
			updated = now;
			if (tokens >= 1) {
				tokens -= 1;
				return Optional.empty();
			}
			return Optional.of(Duration.ofNanos((long) Math.ceil((1 - tokens) / perNano)));
		}
	}
}
