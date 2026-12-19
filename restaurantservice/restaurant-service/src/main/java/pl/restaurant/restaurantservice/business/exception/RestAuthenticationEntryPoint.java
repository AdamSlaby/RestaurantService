package pl.restaurant.restaurantservice.business.exception;

import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;
import pl.restaurant.time.BusinessTime;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;

@Component
public class RestAuthenticationEntryPoint implements AuthenticationEntryPoint {
    private final BusinessTime businessTime;

    public RestAuthenticationEntryPoint(BusinessTime businessTime) {
        this.businessTime = businessTime;
    }

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response, AuthenticationException exception)
            throws IOException {
        response.setContentType("application/json");
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.getOutputStream().println("{ \"timestamp\": \"" + businessTime.now() + "\", \"error\": \"" +
                "Unauthorized" + "\", \"status\": 401 , \"message\": \"" +
                "invalid token" + "\", \"path\": \"" + request.getServletPath() + "\" }");
    }
}
