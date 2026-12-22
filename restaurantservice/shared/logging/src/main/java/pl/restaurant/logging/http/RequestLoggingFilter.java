package pl.restaurant.logging.http;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.servlet.filter.OrderedFilter;
import org.springframework.core.Ordered;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.DispatcherServlet;
import org.springframework.web.servlet.HandlerMapping;
import pl.restaurant.logging.BoundaryLog;
import pl.restaurant.logging.ThrowSite;

import java.io.IOException;

public class RequestLoggingFilter extends OncePerRequestFilter implements OrderedFilter {
    private static final Logger log = LoggerFactory.getLogger("pl.restaurant.logging.http");

    private final ThrowSite throwSite;

    public RequestLoggingFilter(ThrowSite throwSite) {
        this.throwSite = throwSite;
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE + 10;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return request.getRequestURI().startsWith("/actuator");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        long start = System.nanoTime();
        Throwable failure = null;
        try {
            chain.doFilter(request, response);
        } catch (ServletException | IOException | RuntimeException ex) {
            failure = ex instanceof ServletException servlet && servlet.getRootCause() != null ? servlet.getRootCause() : ex;
            throw ex;
        } finally {
            write(request, response, (System.nanoTime() - start) / 1_000_000, failure);
        }
    }

    private void write(HttpServletRequest request, HttpServletResponse response, long durationMs, Throwable failure) {
        Object pattern = request.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE);
        String path = pattern != null && !"/**".equals(pattern) ? pattern.toString() : request.getRequestURI();
        int status = failure != null ? HttpServletResponse.SC_INTERNAL_SERVER_ERROR : response.getStatus();
        Throwable exception = failure != null ? failure : resolvedException(request);
        boolean serverError = status >= HttpServletResponse.SC_INTERNAL_SERVER_ERROR;
        String type = exception != null ? exception.getClass().getName() : null;
        String site = exception != null && serverError ? throwSite.of(exception) : null;
        String summary = "HTTP " + request.getMethod() + " " + path + " -> " + status + " in " + durationMs + " ms"
                + (type == null ? "" : " (" + type + (site == null ? "" : " at " + site) + ")");
        BoundaryLog entry = BoundaryLog.of(summary)
                .field("boundary", "http")
                .field("method", request.getMethod())
                .field("path", path)
                .field("status", status)
                .field("durationMs", durationMs)
                .field("exception", type)
                .field("exceptionAt", site)
                .field("userId", request.getAttribute(UserIdInterceptor.USER_ID))
                .payload("request", (String) request.getAttribute(PayloadCapturingAdvice.REQUEST_PAYLOAD))
                .payload("response", (String) request.getAttribute(PayloadCapturingAdvice.RESPONSE_PAYLOAD));
        if (serverError) {
            entry.warn(log);
        } else {
            entry.info(log);
        }
    }

    private static Throwable resolvedException(HttpServletRequest request) {
        return request.getAttribute(DispatcherServlet.EXCEPTION_ATTRIBUTE) instanceof Throwable resolved ? resolved : null;
    }
}
