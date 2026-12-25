package pl.restaurant.security.chain;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "app.keycloak.client-id=own-service")
@AutoConfigureMockMvc
class ResourceServerChainTest {
    @Autowired
    private MockMvc mvc;

    @Test
    void aRoleOfTheOwnClientPasses() throws Exception {
        mvc.perform(withToken("/admin", "own-admin")).andExpect(status().isOk()).andExpect(content().string("ok"));
    }

    @Test
    void theSameRoleOfAnotherClientIsForbidden() throws Exception {
        mvc.perform(withToken("/admin", "other-admin")).andExpect(status().isForbidden());
    }

    @Test
    void aRequestWithoutATokenIsRejectedAsABearerChallenge() throws Exception {
        mvc.perform(get("/admin")).andExpect(status().isUnauthorized())
                .andExpect(header().string("WWW-Authenticate", "Bearer"));
    }

    @Test
    void anInvalidTokenIsRejected() throws Exception {
        mvc.perform(withToken("/admin", "forged")).andExpect(status().isUnauthorized())
                .andExpect(header().string("WWW-Authenticate", "Bearer"));
    }

    @Test
    void theServicesPublicRuleIsOpen() throws Exception {
        mvc.perform(get("/open")).andExpect(status().isOk());
    }

    @Test
    void theCommonPathsAreOpen() throws Exception {
        mvc.perform(get("/v3/api-docs")).andExpect(status().isNotFound());
    }

    @Test
    void theHealthEndpointsAreReadableWithoutATokenButNotWritable() throws Exception {
        mvc.perform(get("/actuator/health")).andExpect(status().isNotFound());
        mvc.perform(post("/actuator/health")).andExpect(status().isUnauthorized());
    }

    @Test
    void aPathWithoutARuleIsDeniedEvenWithAValidToken() throws Exception {
        mvc.perform(withToken("/unlisted", "own-admin")).andExpect(status().isForbidden());
    }

    @Test
    void sessionsAreNotCreated() throws Exception {
        mvc.perform(withToken("/admin", "own-admin"))
                .andExpect(result -> org.assertj.core.api.Assertions.assertThat(result.getRequest().getSession(false)).isNull());
    }

    private static MockHttpServletRequestBuilder withToken(String path, String token) {
        return get(path).header("Authorization", "Bearer " + token);
    }
}
