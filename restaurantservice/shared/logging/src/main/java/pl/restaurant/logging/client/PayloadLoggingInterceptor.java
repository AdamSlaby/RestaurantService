package pl.restaurant.logging.client;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpRequest;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.client.ClientHttpRequestExecution;
import org.springframework.http.client.ClientHttpRequestInterceptor;
import org.springframework.http.client.ClientHttpResponse;
import org.springframework.http.server.PathContainer;
import org.springframework.web.util.pattern.PathPattern;
import org.springframework.web.util.pattern.PathPatternParser;
import pl.restaurant.logging.BoundaryLog;
import pl.restaurant.logging.ClientLoggingPolicy;
import pl.restaurant.logging.PayloadLoggingPolicy;
import pl.restaurant.logging.ThrowSite;
import pl.restaurant.logging.masking.PayloadMasker;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.util.List;

public class PayloadLoggingInterceptor implements ClientHttpRequestInterceptor {
    private static final Logger log = LoggerFactory.getLogger("pl.restaurant.logging.client");

    private final PayloadMasker masker;
    private final PayloadLoggingPolicy policy;
    private final ThrowSite throwSite;
    private final List<PathPattern> skippedPaths;

    public PayloadLoggingInterceptor(PayloadMasker masker, PayloadLoggingPolicy policy, ThrowSite throwSite,
                                     ClientLoggingPolicy clientPolicy) {
        this.masker = masker;
        this.policy = policy;
        this.throwSite = throwSite;
        this.skippedPaths = clientPolicy.skippedClientPaths().stream().map(PathPatternParser.defaultInstance::parse).toList();
    }

    @Override
    public ClientHttpResponse intercept(HttpRequest request, byte[] body, ClientHttpRequestExecution execution)
            throws IOException {
        if (skipped(request.getURI())) {
            return execution.execute(request, body);
        }
        long start = System.nanoTime();
        String target = withoutQuery(request.getURI());
        String requestPayload = request.getAttributes().get(MaskingBodyConverter.MASKED_BODY) instanceof String masked
                ? masked
                : masker.maskBody(body, contentType(request.getHeaders()));
        ClientHttpResponse response;
        try {
            response = execution.execute(request, body);
        } catch (IOException | RuntimeException ex) {
            entry(request, target, "failed (" + throwSite.describe(ex) + ")", elapsed(start))
                    .field("exception", ex.getClass().getName())
                    .field("exceptionAt", throwSite.of(ex))
                    .payload("request", requestPayload)
                    .warn(log);
            throw ex;
        }
        String responsePayload = null;
        if (policy.responsePayloads()) {
            byte[] responseBody = response.getBody().readAllBytes();
            responsePayload = masker.maskBody(responseBody, contentType(response.getHeaders()));
            response = new BufferedResponse(response, responseBody);
        }
        entry(request, target, String.valueOf(response.getStatusCode().value()), elapsed(start))
                .field("status", response.getStatusCode().value())
                .payload("request", requestPayload)
                .payload("response", responsePayload)
                .info(log);
        return response;
    }

    private static BoundaryLog entry(HttpRequest request, String target, String outcome, long durationMs) {
        return BoundaryLog.of("Call " + request.getMethod() + " " + target + " -> " + outcome + " in " + durationMs + " ms")
                .field("boundary", "client")
                .field("method", request.getMethod().name())
                .field("target", target)
                .field("durationMs", durationMs);
    }

    private boolean skipped(URI uri) {
        PathContainer path = PathContainer.parsePath(uri.getRawPath() == null ? "/" : uri.getRawPath());
        return skippedPaths.stream().anyMatch(pattern -> pattern.matches(path));
    }

    private static String withoutQuery(URI uri) {
        return uri.getScheme() + "://" + uri.getAuthority() + (uri.getRawPath() == null ? "" : uri.getRawPath());
    }

    private static String contentType(HttpHeaders headers) {
        MediaType type = headers.getContentType();
        return type == null ? null : type.toString();
    }

    private static long elapsed(long start) {
        return (System.nanoTime() - start) / 1_000_000;
    }

    private static final class BufferedResponse implements ClientHttpResponse {
        private final ClientHttpResponse delegate;
        private final byte[] body;

        private BufferedResponse(ClientHttpResponse delegate, byte[] body) {
            this.delegate = delegate;
            this.body = body;
        }

        @Override
        public HttpStatusCode getStatusCode() throws IOException {
            return delegate.getStatusCode();
        }

        @Override
        public String getStatusText() throws IOException {
            return delegate.getStatusText();
        }

        @Override
        public HttpHeaders getHeaders() {
            return delegate.getHeaders();
        }

        @Override
        public InputStream getBody() {
            return new ByteArrayInputStream(body);
        }

        @Override
        public void close() {
            delegate.close();
        }
    }
}
