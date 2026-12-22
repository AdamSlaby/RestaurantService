package pl.restaurant.gateway.ratelimit;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;

class TokenBucketsTest {
	private static final RateLimitRule TWO_PER_TEN_SECONDS = new RateLimitRule(HttpMethod.POST, "/mail/", 2, Duration.ofSeconds(10));

	private final MutableClock clock = new MutableClock();
	private final TokenBuckets buckets = new TokenBuckets(100, Duration.ofMinutes(1), clock);

	@Test
	void requestsWithinTheLimitPassAndTheNextOneIsToldHowLongToWait() {
		assertThat(buckets.take("a", TWO_PER_TEN_SECONDS)).isEmpty();
		assertThat(buckets.take("a", TWO_PER_TEN_SECONDS)).isEmpty();

		assertThat(buckets.take("a", TWO_PER_TEN_SECONDS)).contains(Duration.ofSeconds(5));
	}

	@Test
	void theBucketRefillsEvenlyOverTheWindow() {
		buckets.take("a", TWO_PER_TEN_SECONDS);
		buckets.take("a", TWO_PER_TEN_SECONDS);

		clock.advance(Duration.ofSeconds(5));

		assertThat(buckets.take("a", TWO_PER_TEN_SECONDS)).isEmpty();
		assertThat(buckets.take("a", TWO_PER_TEN_SECONDS)).isPresent();
	}

	@Test
	void everyKeyHasItsOwnBucket() {
		buckets.take("a", TWO_PER_TEN_SECONDS);
		buckets.take("a", TWO_PER_TEN_SECONDS);

		assertThat(buckets.take("b", TWO_PER_TEN_SECONDS)).isEmpty();
	}

	static final class MutableClock extends Clock {
		private Instant now = Instant.parse("2026-12-22T12:00:00Z");

		void advance(Duration duration) {
			now = now.plus(duration);
		}

		@Override
		public ZoneId getZone() {
			return ZoneOffset.UTC;
		}

		@Override
		public Clock withZone(ZoneId zone) {
			return this;
		}

		@Override
		public Instant instant() {
			return now;
		}
	}
}
