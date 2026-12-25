# Backend (restaurantservice)

Nine Spring Boot services behind a Spring Cloud Gateway, registered in Eureka, secured by Keycloak. `README.md` explains the modules, configuration and the local infrastructure. `../ROADMAP.md` lists the changes still needed, for the backend and together with the frontend; read it before planning work and do not ask again what it already decides.

## Build

- Java comes from `.sdkmanrc`. Build from this directory with `./mvnw -B clean verify`, always `clean`: an incremental build once kept stale classes.
- Every module builds green with no new compiler warnings before a step is reported.
- The build fails on an unused import; `./mvnw spotless:apply` removes them.

## Way of working

- One step at a time: implement, run the checks, report what changed, what the checks printed, anything surprising, `git diff --shortstat` and a proposed commit message, then wait for review. "I approve" means: commit it with that message.
- Conventional Commits: `type(scope): summary`, imperative, lower case, no trailing period; the scope is the module (`order`, `menu`, …).
- Stage files by path and check `git diff --cached --name-status` before every commit. Never commit to `master`.
- No behaviour change inside a `build` or `refactor` commit. A bug found on the way gets its own `fix:` commit.
- Tests are never deleted, skipped or weakened to get a change through. A fix comes with a test that fails without it; say whether the test or the code was wrong.
- Where a version, an API or a vendor's behaviour matters, check the current documentation or Maven Central instead of memory, and record what was verified and what was not.
- Secrets exist only as environment variables. Committed files refer to them as `${NAME}` without a default; never print them.

## Code

- **Settings belong in configuration, behind a policy.** URLs, hosts, paths, ports, credentials and other values that differ per environment or may change are never constants in code. They live in a validated `@ConfigurationProperties` record, which implements a small policy interface; business code depends only on the interface. URLs built from parts, such as callback URLs, come from a policy method that takes the parts as parameters; the path templates sit in the properties.
- **One level of abstraction per class.** Communication with an external service (HTTP, tokens, the provider's JSON, its status values) lives in a client behind an interface, in its own package per provider; services work with our domain and call the interface. Use the `external-service-integration` skill when adding or changing such an integration.
- Braces on every `if`, `else`, `for` and `while`, also around a single statement.
- Comments only where unavoidable, at most one short line. Reasons go into the commit message and the report, not the source.
- Validation and refusal messages are translation keys `errors.<subject>.<rule>`, one key per meaning across the services, sent as a map of field path to key; the texts live in the frontend's language files, so a new key needs its Polish and English text there in the same release.
- Test names in plain English; Polish only inside the UI strings a test asserts on.
- Configuration files are YAML in the module that reads them.

## Tests

- Unit tests depend on interfaces: give a service test implementations of its policies and mocked clients.
- An HTTP client is tested against `MockRestServiceServer` with the exact requests; a properties record with `ApplicationContextRunner`, including the failing start when a value is missing.
