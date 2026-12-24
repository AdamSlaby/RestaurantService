package pl.restaurant.gateway.login;

import java.net.URI;

public interface LoginPolicy {
	String issuer();

	String realmUrl();

	String clientId();

	String clientSecret();

	String callbackUrl();

	URI workerPage();

	URI loginPage();

	URI failedLoginPage();
}
