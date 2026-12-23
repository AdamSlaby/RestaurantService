---
name: external-service-integration
description: Integrates or changes a call to an external service (a payment provider, identity provider, mail or any third-party HTTP API) or a callback/webhook an external service sends us. Use when adding a new provider, replacing an SDK, moving to a new API version, or touching how we call or are called by such a service.
---

# External service integration

Follow these steps in order.

## 1. Check the vendor's documentation first

- Read the current official documentation for every request, response, status value and redirect the code relies on. Do not work from memory.
- Write down what is verified (with the page) and what is not. Design so the code does not depend on unverified behaviour, for example by storing an id we got back instead of trusting a parameter the vendor appends to a redirect.
- Check whether an SDK is current and official before using it; plain REST with Spring's `RestClient` is usually enough and avoids an unmaintained dependency.

## 2. Structure

| Level | What | Knows |
|---|---|---|
| Client (low level) | an interface for the provider, its `RestClient` implementation, request and response records, a policy interface for the provider's settings | tokens, the provider's JSON, links, status values |
| Service (high level) | the business service that uses the client | our domain only: entities, amounts, ids, URLs from policies |
| Configuration | a properties record implementing the policy; beans that build special HTTP clients | configuration binding |

- The service depends on the client interface and on policy interfaces, never on properties classes or HTTP types.
- A rule that belongs to the provider's protocol (a signature check, "only status X counts as paid") belongs to the client level, behind an interface if the service needs it.
- Each provider gets its own client package; the client level does not depend on business services.

## 3. Configuration

- Base URL, every path (templates like `/orders/{id}/capture`), ids and credentials go into a validated `@ConfigurationProperties` record; a missing value must stop the start.
- Non-secret values get an environment variable with today's value as default (`${PROVIDER_API_URL:https://sandbox...}`); secrets get `${NAME}` without a default and a line in `.env.example`.
- URLs the provider calls back or sends the customer to come from a policy method that takes the public base URL and the entity id; the path templates sit in the properties. They are never concatenated in a service.

## 4. Outgoing calls

- Use `RestClient`. Check the redirect behaviour: a `RestClient` built by Spring Boot follows redirects, so when the vendor answers a meaningful 3xx (for example 302 with a JSON body), build the client with `ClientHttpRequestFactorySettings.defaults().withRedirects(DONT_FOLLOW)` as a named bean.
- Turn `RestClientException` and missing answers into one exception per provider, which the global exception handler answers with 400 and the provider's name as key.
- Send an idempotency key where the vendor supports one, so a retried call cannot act twice.

## 5. Incoming callbacks and webhooks

- Authenticate every call: a signature the vendor documents, or a random key we put into the callback URL ourselves and store with the entity. A query parameter alone (`?id=5`) proves nothing.
- Bind the call to our entity: the signed data, or our stored id or key, must name the same entity as the URL; otherwise 400 and change nothing.
- Expect repeats: a second "paid" or "cancelled" changes nothing and answers 200, so the vendor stops retrying.
- CORS is not protection: browser redirects and server-to-server calls ignore it. Do not add `@CrossOrigin` for a vendor.
- Redirect the browser with a `ResponseEntity` 302 whose `Location` comes from the policy with the public site URLs, never from a hard-coded string.

## 6. Tests

- Client: `MockRestServiceServer` with the exact token, request bodies and headers, the success answer, the vendor's error and a missing field.
- Special HTTP behaviour (redirects, timeouts): the real bean against a local `com.sun.net.httpserver.HttpServer`.
- Service: mocked client plus small test implementations of the policies.
- Properties: `ApplicationContextRunner`, binding and the failing start.
- Callbacks: valid, missing and wrong signature or key, another entity, a malformed body, repeats.
- Prove each new test fails without the change it covers, then restore.

## 7. Live check

- Start the service with dummy vendor credentials: the call must reach the vendor's sandbox and be refused for the credentials (for example `invalid_client`), not with 404. That proves base URL and paths.
- Check callbacks against our running service, and override each setting once through its environment variable to see it used.
- A real end-to-end payment or login needs the owner's sandbox account: list it for the owner's smoke test.

## 8. Report

State what the documentation confirmed and what it did not, every behaviour change (status codes, error answers, configuration keys), and what is left for the owner to test.
