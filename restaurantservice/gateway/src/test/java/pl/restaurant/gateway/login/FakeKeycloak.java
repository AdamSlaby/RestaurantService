package pl.restaurant.gateway.login;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Arrays;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.stream.Collectors;

/** Keycloak's token and key endpoints: hands out `access-1`, `access-2` and so on, one per token request. */
final class FakeKeycloak {
	private final HttpServer server;
	private final RSAKey key;
	private final List<Map<String, String>> tokenRequests = new CopyOnWriteArrayList<>();
	private volatile String nonce;
	private volatile long tokenLifetime;
	private volatile boolean refusing;

	FakeKeycloak() throws IOException, JOSEException {
		key = new RSAKeyGenerator(2048).keyID("test").generate();
		server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
		server.createContext("/realms/restaurant/protocol/openid-connect/token", this::token);
		server.createContext("/realms/restaurant/protocol/openid-connect/certs",
				exchange -> answer(exchange, 200, new JWKSet(key.toPublicJWK()).toString()));
		server.start();
	}

	String realmUrl() {
		return "http://127.0.0.1:" + server.getAddress().getPort() + "/realms/restaurant";
	}

	void reset() {
		tokenRequests.clear();
		tokenLifetime = 300;
		refusing = false;
	}

	void expectNonce(String expected) {
		nonce = expected;
	}

	void giveTokensOf(long seconds) {
		tokenLifetime = seconds;
	}

	void refuseTokens() {
		refusing = true;
	}

	List<Map<String, String>> tokenRequests() {
		return tokenRequests;
	}

	void stop() {
		server.stop(0);
	}

	private void token(HttpExchange exchange) throws IOException {
		tokenRequests.add(form(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8)));
		if (refusing) {
			answer(exchange, 400, """
					{"error":"invalid_grant","error_description":"Session not active"}""");
			return;
		}
		answer(exchange, 200, """
				{"access_token":"access-%1$d","refresh_token":"refresh-%1$d","expires_in":%2$d,"token_type":"Bearer","id_token":"%3$s"}"""
				.formatted(tokenRequests.size(), tokenLifetime, idToken()));
	}

	private String idToken() {
		Instant now = Instant.now();
		SignedJWT token = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.RS256).keyID("test").build(),
				new JWTClaimsSet.Builder().issuer(realmUrl()).audience("gateway").subject("7").claim("nonce", nonce)
						.issueTime(Date.from(now)).expirationTime(Date.from(now.plusSeconds(300))).build());
		try {
			token.sign(new RSASSASigner(key));
		} catch (JOSEException ex) {
			throw new IllegalStateException(ex);
		}
		return token.serialize();
	}

	private static Map<String, String> form(String body) {
		return Arrays.stream(body.split("&")).map(pair -> pair.split("=", 2))
				.collect(Collectors.toMap(pair -> pair[0], pair -> URLDecoder.decode(pair[1], StandardCharsets.UTF_8)));
	}

	private static void answer(HttpExchange exchange, int status, String json) throws IOException {
		byte[] body = json.getBytes(StandardCharsets.UTF_8);
		exchange.getResponseHeaders().set("Content-Type", "application/json");
		exchange.sendResponseHeaders(status, body.length);
		exchange.getResponseBody().write(body);
		exchange.close();
	}
}
