package pl.restaurant.logging.http;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.slf4j.MDC;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;

import static org.assertj.core.api.Assertions.assertThat;

class UserIdInterceptorTest {
    private final UserIdInterceptor interceptor = new UserIdInterceptor();
    private final MockHttpServletRequest request = new MockHttpServletRequest();
    private final MockHttpServletResponse response = new MockHttpServletResponse();

    @AfterEach
    void clear() {
        SecurityContextHolder.clearContext();
        MDC.clear();
    }

    @Test
    void anAuthenticatedUsersIdIsInTheMdcWhileTheRequestIsHandledAndRemovedAfterwards() {
        SecurityContextHolder.getContext().setAuthentication(
                new TestingAuthenticationToken("6f1c2a7e-6b0f-4d1e-9c3a-2f7d8e9a1b2c", null, "ROLE_admin"));

        interceptor.preHandle(request, response, new Object());
        String during = MDC.get("userId");
        interceptor.afterCompletion(request, response, new Object(), null);

        assertThat(during).isEqualTo("6f1c2a7e-6b0f-4d1e-9c3a-2f7d8e9a1b2c");
        assertThat(request.getAttribute(UserIdInterceptor.USER_ID)).isEqualTo("6f1c2a7e-6b0f-4d1e-9c3a-2f7d8e9a1b2c");
        assertThat(MDC.get("userId")).isNull();
    }

    @Test
    void anAnonymousRequestHasNoUserId() {
        SecurityContextHolder.getContext().setAuthentication(
                new AnonymousAuthenticationToken("key", "anonymousUser", AuthorityUtils.createAuthorityList("ROLE_ANONYMOUS")));

        interceptor.preHandle(request, response, new Object());

        assertThat(MDC.get("userId")).isNull();
        assertThat(request.getAttribute(UserIdInterceptor.USER_ID)).isNull();
    }
}
