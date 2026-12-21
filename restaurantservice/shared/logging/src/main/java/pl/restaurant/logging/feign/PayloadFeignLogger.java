package pl.restaurant.logging.feign;

import feign.Logger;
import feign.Request;
import feign.Response;
import feign.Util;
import org.slf4j.LoggerFactory;
import pl.restaurant.logging.BoundaryLog;
import pl.restaurant.logging.PayloadLoggingPolicy;
import pl.restaurant.logging.ThrowSite;
import pl.restaurant.logging.masking.PayloadMasker;

import java.io.IOException;
import java.net.URI;
import java.util.Collection;

public class PayloadFeignLogger extends Logger {
    private static final org.slf4j.Logger log = LoggerFactory.getLogger("pl.restaurant.logging.feign");

    private final PayloadMasker masker;
    private final PayloadLoggingPolicy policy;
    private final ThrowSite throwSite;

    public PayloadFeignLogger(PayloadMasker masker, PayloadLoggingPolicy policy, ThrowSite throwSite) {
        this.masker = masker;
        this.policy = policy;
        this.throwSite = throwSite;
    }

    @Override
    protected void log(String configKey, String format, Object... args) {
    }

    @Override
    protected void logRequest(String configKey, Level logLevel, Request request) {
    }

    @Override
    protected void logRetry(String configKey, Level logLevel) {
    }

    @Override
    protected Response logAndRebufferResponse(String configKey, Level logLevel, Response response, long elapsedTime)
            throws IOException {
        Request request = response.request();
        String responsePayload = null;
        Response result = response;
        if (policy.responsePayloads() && response.body() != null) {
            byte[] body = Util.toByteArray(response.body().asInputStream());
            responsePayload = masker.maskBody(body, contentType(response.headers().get("Content-Type")));
            result = response.toBuilder().body(body).build();
        }
        entry(configKey, request, String.valueOf(response.status()), elapsedTime)
                .field("status", response.status())
                .payload("request", requestPayload(request))
                .payload("response", responsePayload)
                .info(log);
        return result;
    }

    @Override
    protected IOException logIOException(String configKey, Level logLevel, IOException ioe, long elapsedTime) {
        BoundaryLog.of("Feign " + configKey + " -> failed in " + elapsedTime + " ms (" + throwSite.describe(ioe) + ")")
                .field("boundary", "feign")
                .field("client", configKey)
                .field("durationMs", elapsedTime)
                .field("exception", ioe.getClass().getName())
                .field("exceptionAt", throwSite.of(ioe))
                .warn(log);
        return ioe;
    }

    private BoundaryLog entry(String configKey, Request request, String outcome, long durationMs) {
        String target = withoutQuery(request.url());
        return BoundaryLog.of("Feign " + request.httpMethod() + " " + target + " -> " + outcome + " in " + durationMs + " ms")
                .field("boundary", "feign")
                .field("client", configKey)
                .field("method", request.httpMethod().name())
                .field("target", target)
                .field("durationMs", durationMs);
    }

    private String requestPayload(Request request) {
        if (request.body() == null) {
            return null;
        }
        return masker.maskBody(request.body(), contentType(request.headers().get("Content-Type")));
    }

    private static String contentType(Collection<String> values) {
        return values == null || values.isEmpty() ? null : values.iterator().next();
    }

    private static String withoutQuery(String url) {
        URI uri = URI.create(url);
        return uri.getScheme() + "://" + uri.getAuthority() + (uri.getRawPath() == null ? "" : uri.getRawPath());
    }
}
