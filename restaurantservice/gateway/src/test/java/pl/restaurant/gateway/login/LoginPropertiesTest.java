package pl.restaurant.gateway.login;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.annotation.Configuration;

import static org.assertj.core.api.Assertions.assertThat;

class LoginPropertiesTest {
	private final ApplicationContextRunner runner = new ApplicationContextRunner()
			.withUserConfiguration(TestConfiguration.class)
			.withPropertyValues("app.login.issuer=https://keycloak.example/realms/restaurant",
					"app.login.realm-url=http://keycloak:8080/realms/restaurant",
					"app.login.client-id=gateway",
					"app.login.client-secret=secret",
					"app.login.frontend-url=https://restaurant.example",
					"app.login.callback-path=/backend/code/{registration}",
					"app.login.worker-page-path=/staff",
					"app.login.login-page-path=/sign-in",
					"app.login.failed-login-page-path=/sign-in?refused");

	@Test
	void theAddressesAreTheConfiguredPathsOnTheFrontend() {
		runner.run(context -> {
			LoginPolicy policy = context.getBean(LoginPolicy.class);

			assertThat(policy.callbackUrl()).isEqualTo("https://restaurant.example/backend/code/keycloak");
			assertThat(policy.workerPage()).hasToString("https://restaurant.example/staff");
			assertThat(policy.loginPage()).hasToString("https://restaurant.example/sign-in");
			assertThat(policy.failedLoginPage()).hasToString("https://restaurant.example/sign-in?refused");
		});
	}

	@ParameterizedTest
	@CsvSource({
			"callback-path, '', callbackPath",
			"callback-path, /backend/code, callbackPath",
			"worker-page-path, '', workerPagePath",
			"login-page-path, sign-in, loginPagePath",
			"failed-login-page-path, '', failedLoginPagePath"})
	void aMissingOrWrongPathStopsTheStart(String property, String value, String field) {
		runner.withPropertyValues("app.login.%s=%s".formatted(property, value))
				.run(context -> assertThat(context).getFailure().rootCause().hasMessageContaining(field));
	}

	@Configuration(proxyBeanMethods = false)
	@EnableConfigurationProperties(LoginProperties.class)
	static class TestConfiguration {
	}
}
