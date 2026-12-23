package pl.restaurant.gateway.ratelimit;

import org.springframework.cloud.gateway.support.ipresolver.RemoteAddressResolver;
import org.springframework.cloud.gateway.support.ipresolver.XForwardedRemoteAddressResolver;
import org.springframework.core.Ordered;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import org.springframework.web.util.pattern.PathPattern;
import org.springframework.web.util.pattern.PathPatternParser;
import reactor.core.publisher.Mono;
import tools.jackson.databind.json.JsonMapper;

import java.net.InetSocketAddress;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public class RateLimitFilter implements WebFilter, Ordered {
	private static final String MESSAGE = "Zbyt wiele prób. Spróbuj ponownie za kilka minut.";

	private final RateLimitPolicy policy;
	private final TokenBuckets buckets;
	private final RemoteAddressResolver addressResolver;
	private final List<PathPattern> patterns;
	private final byte[] body;

	public RateLimitFilter(RateLimitPolicy policy, TokenBuckets buckets) {
		this.policy = policy;
		this.buckets = buckets;
		this.addressResolver = policy.trustedProxies() > 0
				? XForwardedRemoteAddressResolver.maxTrustedIndex(policy.trustedProxies())
				: new RemoteAddressResolver() { };
		this.patterns = policy.rules().stream().map(rule -> PathPatternParser.defaultInstance.parse(rule.path())).toList();
		this.body = JsonMapper.builderWithJackson2Defaults().build().writeValueAsBytes(Map.of("error", MESSAGE));
	}

	@Override
	public int getOrder() {
		return Ordered.HIGHEST_PRECEDENCE + 100;
	}

	@Override
	public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
		for (int i = 0; i < patterns.size(); i++) {
			RateLimitRule rule = policy.rules().get(i);
			if (rule.method().equals(exchange.getRequest().getMethod())
					&& patterns.get(i).matches(exchange.getRequest().getPath().pathWithinApplication())) {
				Optional<Duration> wait = buckets.take(i + "|" + client(exchange), rule);
				if (wait.isPresent()) {
					return refuse(exchange.getResponse(), wait.get());
				}
				break;
			}
		}
		return chain.filter(exchange);
	}

	private String client(ServerWebExchange exchange) {
		InetSocketAddress address = addressResolver.resolve(exchange);
		return address == null ? "unknown" : address.getHostString();
	}

	private Mono<Void> refuse(ServerHttpResponse response, Duration wait) {
		response.setStatusCode(HttpStatus.TOO_MANY_REQUESTS);
		response.getHeaders().set(HttpHeaders.RETRY_AFTER, String.valueOf(Math.max(1, (wait.toMillis() + 999) / 1000)));
		response.getHeaders().setContentType(MediaType.APPLICATION_JSON);
		DataBuffer buffer = response.bufferFactory().wrap(body);
		return response.writeWith(Mono.just(buffer));
	}
}
