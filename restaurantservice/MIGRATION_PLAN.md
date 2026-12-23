# Migration plan: Java 11 → 25, Spring Boot 2.6/2.7 → 4.2, Spring Cloud 2021.0 → 2026.0, MySQL → PostgreSQL with Flyway

This plan is written for the model implementing the migration. The owner reviews and commits after every step.
Version facts were checked against Maven Central, the Spring Boot 4.0 migration guide, the 4.1 and 4.2 release notes and the 4.2 system requirements on 2026-12-12. Re-check anything marked **verify** before relying on it.

Scope: the upgrade, what it forces, and three changes the owner decided on 2026-12-12: the configuration moves from the separate config repository into this one, as YAML, and the config server is removed; PostgreSQL replaces MySQL; Flyway migrations replace Hibernate's `ddl-auto`. The application is not in production and has no data to keep, so no data is migrated and development databases may be dropped at any time. Design improvements the owner wants to make afterwards are collected in section 9 and are not done here.

## 1. Working agreement

1. Do exactly one step at a time. A step is one row of a table in section 5 and becomes one commit (two where the row says "tool output, then fixes").
2. For each step: implement it, run the checks in section 4, report what changed, what the checks printed, anything surprising and the proposed commit message, then **stop and wait** for the owner's review.
3. Commit messages follow Conventional Commits: `type(scope): summary`, imperative, lower case, no trailing period. The scope is the module (`news`, `order`, `gateway`, …) or omitted for repository-wide changes. Types: `build`, `chore`, `refactor`, `test`, `fix`, `feat`, `docs`, `ci`.
4. Keep tool output and hand-written changes in separate commits. An OpenRewrite run is one commit containing nothing but its output, with the exact command in the message body; fixing what it missed is the next commit. The tool-output commit may leave a module red only if its fix commit follows directly and both are reviewed together.
5. Aim for about 1000 changed lines or fewer per hand-written commit. If a step will clearly exceed that, propose a split first. Include `git diff --shortstat` in every report.
6. Do not change behaviour inside a `build` or `refactor` step. A bug found on the way is reported and fixed in its own `fix:` step.
7. Tests are the safety net. Never delete, skip or weaken a test to get a step through; say in the report whether the test or the code was wrong.
8. Code comments: none unless unavoidable, at most one short line. Reasons go into the progress file.
9. Work on the branch `migration/spring-boot-4`, created from `master`. Never commit to `master`. The frontend migration is running on `migration/angular-22` in the same repository: use a separate git worktree for this branch so the two do not disturb each other, and do not touch `restaurant-app/`.
10. Progress is tracked in `MIGRATION_PROGRESS.md` next to this file: one line per step with step id, date, commit subject and anything decided or verified (a resolved **verify**, a version chosen, a bug left for later). Read this plan and the progress file at the start of every session and continue from the first step not marked done.
11. Never print, log or commit secrets. From step 0.4 on, secrets exist only as environment variables: a git-ignored `.env` file locally, filled in by the owner. A committed file refers to a secret as `${NAME}` without a default value.
12. Configuration files are YAML (`application.yaml`, `application-<profile>.yaml`), in the module that reads them. Until step 0.4 the old config repository (a separate git repository with a local clone outside this one; ask the owner where it is) is the read-only source of the current values; nothing is committed to it.

## 2. Starting point

| Area | Current state |
|---|---|
| Modules | 10 independent Maven projects: `eureka`, `config-server`, `gateway`, `mail-service`, `news-service`, `restaurant-service`, `employee-service`, `menu-service`, `supply-service`, `order-service`. 467 Java files, 50 of them tests, about 19 000 lines |
| Build | Each module has its own `spring-boot-starter-parent` and its own Maven wrapper (Maven 3.8.4). The root `pom.xml` (`org.example:restaurantservice`, JUnit 4) is neither parent nor aggregator and does nothing |
| Versions | Boot 2.6.7 in 8 modules, 2.7.0 in `order-service` and `supply-service`. Spring Cloud 2021.0.1, 2021.0.2 and **2021.0.3-SNAPSHOT** (those two modules, with the Spring snapshot and milestone repositories). Java 11 |
| Security | `keycloak-spring-boot-starter` 18.0.0 in 6 services, each with a `KeycloakSecurityConf extends KeycloakWebSecurityConfigurerAdapter` (86–105 lines, 108 `antMatchers` rules in total, every list ending in `anyRequest().permitAll()`). `employee-service` also uses `keycloak-admin-client` 18.0.0. Login is a password-grant call to Keycloak through `RestTemplate` |
| Persistence | Spring Data JPA on MySQL (`mysql:mysql-connector-java`), Hibernate 5.6, 22 entities with `GenerationType.IDENTITY`, 68 `@Query`, one `@Formula`, no native queries. Six databases on one local MySQL (`employeedb`, `menudb`, `newsdb`, `orderdb`, `restaurantdb`, `supplydb`). The schema is whatever `spring.jpa.hibernate.ddl-auto=update` has produced over time; there are no SQL files and no migration tool, and no code that seeds reference data |
| Messaging | RabbitMQ: `restaurant-service` and `order-service` publish, `mail-service` listens (`reservation`, `order` queues), all with `Jackson2JsonMessageConverter` |
| Service calls | 8 `@FeignClient` (two with a hard-coded `url = "http://localhost:9998"`), `RestTemplate` in 17 files |
| API docs | springdoc 1.6.8 (`webmvc-core` in services, `webflux-ui` in the gateway) |
| Configuration | Services read `bootstrap.properties` and fetch the rest from the config server, which serves a separate git repository (label `master`): one `<service>-dev.properties` per service with port, datasource, JPA, Keycloak, RabbitMQ, mail and payment settings. All 14 secrets in it are `{cipher}` values. Keys the upgrade touches: `keycloak.*` (server `http://localhost:8080/`, no `/auth` prefix, `use-resource-role-mappings=true`), `spring.jpa.generate-ddl`, `spring.jpa.hibernate.ddl-auto=update`, `hibernate.dialect=…MySQL8Dialect` (not a Spring key, so it has no effect today), `spring.jackson.serialization.WRITE_DATES_AS_TIMESTAMPS` in `restaurant`, and `app.file.path` pointing at an absolute folder on an older machine |
| Brokers and mail | RabbitMQ is a hosted CloudAMQP instance (`amqps`), not local; mail goes through Gmail SMTP |
| Other libraries | `com.paypal.sdk:rest-api-sdk` 1.14.0 (released 2017), `jersey-media-json-jackson` 3.0.4 (no import uses it), `passay` 1.6.1, `easy-random-core` 5.0.0 (last release 2020, 104 uses in tests), Lombok (pinned to 1.18.24 in two modules), H2 pinned to 2.1.214, Testcontainers BOM 1.17.2 |
| `javax.*` | 125 files import `javax.validation`, `javax.persistence`, `javax.servlet`, `javax.transaction`, `javax.mail` or `javax.ws.rs` |
| Tests | 23 `@SpringBootTest`, 7 `@DataJpaTest`, `TestRestTemplate` in 7 files, 17 `@MockBean`. They run with the `test` profile, where `SecurityTestConfig` switches security off, and `KeycloakSecurityConf` is `@Profile("dev")`. **No test exercises an authorization rule.** `order-service` uses Testcontainers MySQL through a JUnit 4 `@ClassRule` |
| Deploy | 4 Dockerfiles (`eureka`, `config-server`, `gateway`, `restaurant-service`), all `FROM openjdk:11`, an image that is no longer published. No compose file, no CI |
| Environment | **No JDK and no Docker inside WSL.** Nothing can be built or tested until step 0.1 |

## 3. Target versions

| Component | Now | Stop 1 (phase A/B) | Stop 2 (phase C) | Target (phase D/E) | Notes |
|---|---|---|---|---|---|
| Java | 11 | 17 | 17 | 25 | Boot 4.2 supports Java 17 to 27 |
| Spring Boot | 2.6.7 / 2.7.0 | 2.7.18 | 3.5.16 | 4.2.1 (patch release taken in G3; 4.2.0 released 2026-11-19) | The 4.0 guide requires going through the latest 3.5.x |
| Spring Cloud | 2021.0.x | 2021.0.9 | 2025.0.3 | 2026.0.1 (patch release taken in G3) | 2026.0.0 is built against Boot 4.2.0 |
| Spring Framework / Security | 5.3 / 5.6 | 5.3 / 5.8.x override | 6.2 / 6.5 | 7.1 / 7.2 | |
| Hibernate | 5.6 | 5.6 | 6.6 | 7.4 | |
| Jackson | 2.13 | 2.13 | 2.19 | 3.1 (`tools.jackson`) | Annotations stay in `com.fasterxml.jackson.annotation` |
| Servlet / Tomcat | 4.0 / 9 | | 6.0 / 10.1 | 6.1 / 11.0 | |
| JUnit / Mockito | 5.8 / 4 | | 5.12 / 5 | 6.1 / 5.24 | |
| Testcontainers | 1.17.2 | Boot-managed | 1.21 | 2.0.5 | 2.0 renames artifacts (`testcontainers-mysql`, `testcontainers-postgresql`, `testcontainers-junit-jupiter`) |
| Lombok | 1.18.24 pin | Boot-managed | | 1.18.48 | Remove the pins |
| Database driver | `mysql:mysql-connector-java` 8.0 | `com.mysql:mysql-connector-j` | Boot-managed | `org.postgresql:postgresql` 42.7 (Boot-managed) | MySQL stays until phase S so the framework upgrade and the database switch never overlap |
| Flyway | none | | | 12.11 (Boot-managed): `spring-boot-starter-flyway` with `flyway-database-postgresql` | Added in phase S |
| PostgreSQL server | | | | 18 or 19 | Use the newest major that Flyway 12.11 lists as supported (**verify**) |
| springdoc | 1.6.8 | 1.8.0 | 2.8.x (**verify** the line for Boot 3.5) | 3.2.1 (built against Boot 4.2.0) | Artifacts become `springdoc-openapi-starter-webmvc-api` / `-webflux-ui` |
| Keycloak adapter | 18.0.0 | removed | | | Discontinued (last release 25.0.3, never ported to Jakarta). Replaced by Spring Security's resource server |
| `keycloak-admin-client` | 18.0.0 | 18.0.0 | 26.0.x | 26.0.x | Jakarta from 22 on. Must suit the Keycloak **server** version (decision 3) |
| Maven wrapper | 3.8.4 ×10 | 3.9.16, one at the root | | | Maven 4 is still a release candidate |
| Docker base image | `openjdk:11` | `eclipse-temurin:17-jre` | | `eclipse-temurin:25-jre` | |

OpenRewrite (`rewrite-maven-plugin` 6.46.1, `rewrite-spring` 6.37.1) has recipes `UpgradeSpringBoot_2_7`, `UpgradeSpringBoot_3_5`, `UpgradeSpringBoot_4_0`, `UpgradeSpringCloud_2025` and `UpgradeSpringCloud_2025_1`. There is no 4.1 or 4.2 recipe in that release (**verify** for a newer one); the last hop is done by hand from the release notes. Run it from the command line so no plugin is added to the poms:

```
./mvnw -pl <module> org.openrewrite.maven:rewrite-maven-plugin:6.46.1:run \
  -Drewrite.recipeArtifactCoordinates=org.openrewrite.recipe:rewrite-spring:6.37.1 \
  -Drewrite.activeRecipes=org.openrewrite.java.spring.boot3.UpgradeSpringBoot_3_5
```

## 4. Definition of done for every step

1. `./mvnw -B verify` from `restaurantservice/` is green for every module (from 0.3 on; before that, per module).
2. No new compiler warnings; from phase C on, compile with `-Xlint:deprecation` and list what is new.
3. Each touched service starts against the local infrastructure and registers in Eureka (from 0.5 on).
4. `git status` contains only files that belong to the step.
5. CI is green on the pushed commit (from 0.8 on).
6. List what the owner should smoke-test through the gateway. Default: login and logout, one public read (`/menu/dishes`), one role-protected write, image upload (news or meal), a reservation and an online order (both send mail through RabbitMQ), PayU notification, Swagger UI on the gateway.

## 5. Steps

### Phase 0: prerequisites and safety net

| Step | Work | Commit |
|---|---|---|
| 0.1 | Create a worktree with the branch `migration/spring-boot-4` from `master`. Commit this plan and an empty progress file. Install SDKMAN in WSL with Temurin 11, 17 and 25; the owner enables Docker for WSL (needed by the Testcontainers tests and by 0.5). On Java 11 run `./mvnw verify` in every module and record the baseline: which modules build, which tests pass, how long it takes. Expect `order-service` and `supply-service` to fail resolving `2021.0.3-SNAPSHOT`; if so, record it and let 0.2 fix it | `docs: add spring boot 4 migration plan` |
| 0.2 | Make the baseline reproducible: replace `2021.0.3-SNAPSHOT` with `2021.0.3` and delete the snapshot and milestone repositories; remove machine-specific values from test properties (`app.file.path` points at a Windows folder); fix tests that fail for reasons unrelated to the upgrade. Every module green on Java 11 | `build: make every module build and test reproducibly` |
| 0.3 | Turn the root `pom.xml` into an aggregator (`packaging` `pom`, the 10 modules (9 after step 0.4), groupId `pl.restaurant`, no dependencies). Modules keep their own Boot parent for now, so each can be upgraded alone. One Maven wrapper (3.9.16) at the root; delete the 10 module wrappers. Add `.sdkmanrc` | `build: aggregate the modules under one maven build` |
| 0.4 | Configuration into this repository, as YAML; the config server goes away. **Reference step** `news-service`, then one commit per remaining service (`mail`, `restaurant`, `employee`, `menu`, `supply`, `order`), then the removal. Per service: create `src/main/resources/application.yaml` from the service's `bootstrap.properties` and its `<service>-dev.properties` in the config repository, keeping every key and value, in the order application name, server, datasource and JPA, security, messaging, application-specific keys; delete `bootstrap.properties`, `spring-cloud-starter-config` and `spring-cloud-starter-bootstrap`. Secrets (every `{cipher}` value: datasource, Keycloak client, RabbitMQ, mail, PayPal, PayU) become `${ENV_NAME}` placeholders with no default; values that differ per machine or environment (hosts, URLs, `app.file.path`) become `${ENV_NAME:local-default}`, the way `EUREKA_URL` already works; the `dev` profile stays active as today because the security configuration is bound to it. Convert the remaining `.properties` files too (`eureka`, the `application-test.properties` of each service; the gateway's `application.yml` is renamed for consistency). Add a committed `.env.example` listing every variable without values, and git-ignore `.env`; the owner fills in `.env` (decision 10 says which values still exist), the implementer never sees or prints them. Finally delete the `config-server` module and its entry in the root pom. Check per service: the tests pass and the service starts with the same effective configuration as before (compare the non-secret keys of `/actuator/env` or the start-up log before and after where possible) | `refactor(news): keep configuration in the service as yaml` etc., then `build: remove the config server` |
| 0.5 | Local infrastructure as `compose.yaml`: MySQL with the six databases and Keycloak with an exported `restaurant` realm, at the versions the owner runs today (decision 1); RabbitMQ stays on the hosted instance unless the owner wants a local broker (decision 7).  `compose.yaml` reads the same `.env` file as the services. Document start-up order in a backend README | `build: add local infrastructure` |
| 0.6 | **Reference step.** Authorization tests, the guard for phase B. For each of the 6 secured services write one table-driven test from the current `KeycloakSecurityConf`: for every rule, anonymous → 401, a wrong role → 403, each allowed role → not 401/403, plus the public paths. Run them with the real security configuration active (not the `test` profile) through MockMvc and `@WithMockUser` (**verify** that the Keycloak filter chain honours a pre-populated security context; if not, report before going further). Note every rule that looks wrong (shadowed duplicates such as `/meal/meals/{id}` listed as both public and `COMPUTER`) with a `// BUG?` line, without fixing it. `news-service` first; after the owner approves it, one commit per remaining service | `test(news): cover the authorization rules` etc. |
| 0.7 | Path inventory, reported in the progress file: every controller mapping that ends in `/` (15 today) and every frontend URL that ends in `/`, paired. Spring 6 stops treating `/x` and `/x/` as the same path, so each pair must match exactly; add a controller test for any pair that has none | `test: pin the trailing-slash paths the frontend calls` |
| 0.8 | CI: `.github/workflows/backend.yml` at the git root, on pushes and pull requests touching `restaurantservice/**`: `actions/checkout`, `actions/setup-java` (Temurin, version from `.sdkmanrc` or a `java-version` file, Maven cache), `./mvnw -B verify`. Only GitHub-published actions, pinned to a major, `permissions: contents: read`. Whenever a later step changes the Java version, update the workflow in that commit | `ci: build and test the backend on github actions` |

### Phase A: last 2.x line, Java 17

| Step | Work | Commit |
|---|---|---|
| A1 | All modules to Boot 2.7.18 and Spring Cloud 2021.0.9 (recipe `UpgradeSpringBoot_2_7`, then by hand). Remove versions the BOMs already manage: Lombok 1.18.24, H2, the Testcontainers BOM, `spring-cloud-starter-netflix-eureka-client` 3.1.2 in the gateway | `build: align all modules on spring boot 2.7.18` |
| A2 | Java 17: `java.version`, `.sdkmanrc`, CI, Dockerfiles to `eclipse-temurin:17-jre` | `build: move to java 17` |
| A3 | Dependency hygiene, no behaviour change: `com.mysql:mysql-connector-j`; drop the explicit `javax.validation:validation-api` (the validation starter brings it); drop the three explicit Jackson modules in `restaurant-service` and `jersey-media-json-jackson` in `order-service` after confirming nothing needs them; declare what is used but only transitive (`commons-lang3`; replace `commons-fileupload`/`commons-io` in `MealControllerTest` with Spring's `MockMultipartFile`); replace the import of `org.hibernate.validator.internal.util.Contracts`; springdoc 1.8.0. Check with `mvn dependency:analyze` | `build: clean up declared dependencies` |
| A4 | Deprecations that have a replacement on 2.7: delete `@EnableEurekaClient`/`@EnableDiscoveryClient` (9 files), `getById` → `getReferenceById`, `new URL(String)` → `URI.create(...).toURL()` | `refactor: replace apis removed in later versions` |

### Phase B: replace the Keycloak adapter while still on 2.7

The adapter is the one dependency with no Jakarta version, so it has to go before Boot 3. Doing it on 2.7 keeps this security rewrite separate from the framework jump. The tests from 0.6 must pass unchanged, apart from how they set up the user.

| Step | Work | Commit |
|---|---|---|
| B1 | Set `spring-security.version` to the latest 5.8.x in all secured modules (5.8 is the release meant for preparing 6.0: it has `requestMatchers` and `authorizeHttpRequests`). **Verify** the exact version | `build: use spring security 5.8` |
| B2 | **Reference step**, `news-service`. Replace `keycloak-spring-boot-starter` with `spring-boot-starter-oauth2-resource-server`. A `SecurityFilterChain` bean in lambda style replaces `KeycloakSecurityConf` and `KeycloakConfiguration`: the same rules in the same order as `requestMatchers`, stateless sessions, CORS and CSRF as today, Swagger paths as `permitAll` instead of `web.ignoring()`. A `JwtAuthenticationConverter` maps Keycloak roles to `ROLE_…` authorities from the claim the adapter used: `resource_access.<client>.roles`, because the config repository sets `keycloak.use-resource-role-mappings=true` (the client is the value of `keycloak.resource`). An `AuthenticationEntryPoint` returns the same 401 JSON body `CustomKeycloakAuthenticationHandler` writes today (the frontend's interceptor depends on the 401). In `application.yaml`: `keycloak.*` → `spring.security.oauth2.resourceserver.jwt.issuer-uri: ${KEYCLOAK_ISSUER:http://localhost:8080/realms/restaurant}` (the server has no `/auth` prefix). `SecurityTestConfig` becomes a `SecurityFilterChain` bean too. Smoke-test with a real token | `refactor(news): authenticate with spring security's resource server` |
| B3 | The other five services, one commit each, simplest first: `restaurant`, `supply`, `menu`, `employee` (its `KeycloakService` reads `keycloak.auth-server-url` and `keycloak.realm`: move those to `app.keycloak.*` keys), `order` (decide with a test whether `BasicAuthRemoveFilter` for `/pay/payu/notify` is still needed; the resource server ignores Basic credentials) | `refactor(order): authenticate with spring security's resource server` etc. |
| B3b | Fix the authorization findings of 0.6 that phase B ported unchanged (owner's decision, 2026-12-14), one `fix(<service>):` commit per service, each guarded by its authorization test (only the rows of the fixed rules change): `"/{id}"` restricted to the HTTP methods mapped there, so it no longer catches every one-segment path (news, restaurant, menu, employee); duplicate rules removed (news, restaurant; the merged `/meal/meals/{id}` loses its `// BUG?` line); `"/invoice/{nr}"`, which matches no endpoint, removed (supply); endpoints public only through the catch-all (`/fee/{id}`, `/exist/table/{id}`, `/unit/`, `/best`, `/pay/payu/{id}`, `/pay/payu/notify`) either get an explicit `permitAll` or a role (**owner decides per endpoint**); `/ingredient/exists` protected for manager and admin after `supply-service` forwards the caller's token to it; finally `anyRequest().permitAll()` replaced in all six services (**owner decides**: `denyAll()`, so every endpoint needs a rule, or `authenticated()`) | `fix(menu): …` etc. |
| B4 | Whole system on Java 17 and Boot 2.7.18; owner smoke-tests everything in section 4 | none |

### Phase C: Spring Boot 3.5, Spring Cloud 2025.0, Jakarta EE

One module at a time, in this order: `eureka`, `gateway`, `mail-service`, `news-service` (**reference step** for the JPA services), `restaurant-service`, `employee-service`, `menu-service`, `supply-service`, `order-service`. Services talk only over HTTP and AMQP, so a mixed system runs; still, start the whole stack after each module. Two commits per module: the `UpgradeSpringBoot_3_5` recipe output, then the fixes.

| Step | Work | Commit |
|---|---|---|
| C1–C2 | Infrastructure modules. Gateway: the starter is now `spring-cloud-starter-gateway-server-webflux`, route and CORS keys move under `spring.cloud.gateway.server.webflux.*`, springdoc becomes `springdoc-openapi-starter-webflux-ui`; drop the `server.tomcat.*` keys (the gateway runs on Netty) | `build(gateway): upgrade to spring boot 3.5` etc. |
| C3–C9 | Services. Checklist per module below | `build(news): upgrade to spring boot 3.5` etc. |
| C10 | Databases are disposable: drop the six development databases and let Hibernate 6 recreate them with the current `ddl-auto: update`. Remove the ineffective `hibernate.dialect` key (Hibernate 6 detects the dialect, and the class it names is gone). A service that fails to start on a mapping or query problem is fixed here | none, or `fix:` per finding |
| C11 | Add `spring-boot-properties-migrator` (runtime) temporarily, start every service, fix every reported key, remove it again. Clear all remaining deprecation warnings: anything deprecated in 3.5 is gone in 4.0 | `chore: clear deprecations before spring boot 4` |

Checklist per service on the way to 3.5:

- `javax.*` → `jakarta.*` (the recipe does it); `keycloak-admin-client` to a Jakarta release in `employee-service`.
- Hibernate 6: every `@Query` is parsed more strictly, so a query that was tolerated can fail at start-up; composite-id classes (`RestaurantTableId`) need `Serializable`, `equals` and `hashCode`; `java.util.Date` parameter in `NewsRepo`; the `@Formula` in `OnlineOrderEntity`; `javax.transaction.Transactional` → Spring's `@Transactional`.
- Spring MVC 6: trailing slashes (inventory from 0.7); `ResponseEntity.getStatusCode()` returns `HttpStatusCode`, which touches test assertions; `LocalServerPort` moves to `org.springframework.boot.test.web.server`.
- Security 6: `requestMatchers` everywhere (prepared in phase B), `@EnableMethodSecurity` not needed (no method security today).
- springdoc 2.x artifact and property names.
- Feign and Eureka clients need no code change.
- Jackson stays 2.x here.

### Phase D: Spring Boot 4.2, Spring Cloud 2026.0

Same module order, same two-commit shape: `UpgradeSpringBoot_4_0` (and `UpgradeSpringCloud_2025_1`) output first, then the hand-written hop to Boot 4.2.0 and Spring Cloud 2026.0.0 with the fixes. Read the 4.0 migration guide and the "Upgrading from" sections of the 4.1 and 4.2 release notes before D1; do not write Boot 4 APIs from memory.

| Step | Work | Commit |
|---|---|---|
| D1–D2 | `eureka`, `gateway` | `build(gateway): upgrade to spring boot 4.2` etc. |
| D3 | `mail-service`: first service with RabbitMQ and Jackson 3, review as a reference | `build(mail): upgrade to spring boot 4.2` |
| D4 | `news-service`: **reference step** for the JPA services and for the test changes | `build(news): upgrade to spring boot 4.2` |
| D5–D9 | `restaurant`, `employee`, `menu`, `supply`, `order` | as above |
| D10 | Whole stack on 4.2 with freshly created databases (Hibernate 7.4), owner smoke test | none |

What changes in 4.0 to 4.2 for this code:

- **Starters are split by technology.** `spring-boot-starter-web` → `spring-boot-starter-webmvc`; `spring-boot-starter-oauth2-resource-server` → `spring-boot-starter-security-oauth2-resource-server`; tests need the matching `spring-boot-starter-<tech>-test` (`webmvc-test`, `data-jpa-test`, `security-test`, …). The `classic` starters are a bridge only; do not leave them in.
- **RabbitMQ (4.2):** `spring-boot-starter-amqp` now means generic AMQP 1.0. This system needs `spring-boot-starter-rabbitmq` (AMQP 0.9.1, `spring.rabbitmq.*` unchanged). The recipe stops at 4.0 and will not do this.
- **Jackson 3:** `com.fasterxml.jackson.databind` → `tools.jackson.databind` (40 imports), `new ObjectMapper()` → `JsonMapper.builder().build()` (the Feign error decoders, `MealServiceImpl`), checked `JsonProcessingException` → unchecked `JacksonException`. An `ObjectMapper` bean no longer replaces the auto-configured one. `Jackson2JsonMessageConverter` → the Jackson 3 converter of Spring AMQP 4 (**verify** the class name); all three services that share queues must end up producing and reading the same JSON, so check the `reservation` and `order` messages across a mixed pair while only some services are upgraded. If a default changed visibly (date formats in API responses), `spring.jackson.use-jackson2-defaults=true` restores the old defaults; decide per finding, with the frontend in mind.
- **Tests:** `@MockBean`/`@SpyBean` are removed → `@MockitoBean`/`@MockitoSpyBean` (17). `TestRestTemplate` is no longer provided by `@SpringBootTest`: add `spring-boot-resttestclient` and `@AutoConfigureTestRestTemplate` (7 classes). It is deprecated in 4.2; keep it for this phase so the tests change as little as possible, and replace it in F2. JUnit 6: remove the JUnit 4 `@ClassRule` in `MysqlTest`. Testcontainers 2: new artifact names and `MySQLContainer` package (**verify**); replace the hand-written initializer with `@ServiceConnection` from `spring-boot-testcontainers`. Keep these tests on MySQL for now; phase S moves them.
- **RestTemplate** is deprecated in 4.2 together with `RestTemplateBuilder`, which moves to the `spring-boot-restclient` module. Keep it working here; F2 replaces it.
- **Security 7.2:** lambda configuration only (done in phase B); path matching through `PathPatternRequestMatcher`. Rerun the authorization tests and compare with the 0.6 tables.
- **Jackson property:** `spring.jackson.serialization.WRITE_DATES_AS_TIMESTAMPS` in `restaurant-service` belongs to Jackson 2; find its Jackson 3 key with the properties migrator or drop it if the new default already gives ISO dates (**verify**).
- **Hibernate 7.4, Tomcat 11, Servlet 6.1:** rerun the query checks on recreated databases. `server.tomcat.threads.max` and `max-connections` keep their names.
- **Spring Cloud 2026.0:** check the gateway keys again; Feign and Eureka keep their starters. **Verify** that OpenFeign's default encoder/decoder works with Jackson 3 in this release.
- **springdoc 3.2.1.**
- Third-party libraries that bring their own JSON stack (`keycloak-admin-client`, PayPal SDK) keep Jackson 2 or Gson on the classpath; that is fine as long as application code does not mix the two.

### Phase E: Java 25

Kept apart from the framework hops so a failure has one possible cause.

| Step | Work | Commit |
|---|---|---|
| E1 | `java.version` 25, `.sdkmanrc`, CI, Dockerfiles to `eclipse-temurin:25-jre`. Since JDK 23 `javac` no longer runs annotation processors found on the classpath by default: declare Lombok in `annotationProcessorPaths` of `maven-compiler-plugin` (**verify** whether Boot's parent already does this). Mockito attaches itself as an agent at run time, which newer JDKs warn about and will forbid: configure it as a `-javaagent` in Surefire as the Boot documentation describes (**verify**). Check `easy-random` on Java 25; if it breaks, stop and report (decision 5) | `build: move to java 25` |
| E2 | Fix new warnings (`-Xlint:all`), re-run everything, owner smoke test. Language features (records, pattern matching, virtual threads) are improvements for later, not part of this step | `refactor: fix java 25 compiler warnings` |

### Phase S: PostgreSQL and Flyway

Runs on the finished stack (Boot 4.2, Hibernate 7.4, Java 25), so the schema is written once, for the final Hibernate version and with the current Flyway, and the framework upgrade never overlaps with a database change. Since there is no data to keep, there is no baseline of an existing database and no data migration: each service gets its first migration and its own empty schema.

Rules for the schema and for migrations:

- One PostgreSQL database, `restaurant`, with one schema per service: `employee`, `menu`, `news`, `orders` (`order` is a reserved word), `restaurant`, `supply`. Each service connects with its own database role, which owns its schema and has no rights on the others, so the services stay as separated as they are with six databases. A service never reads another service's schema.
- Each service keeps its own Flyway history table inside its schema (`spring.flyway.default-schema` and `spring.flyway.schemas`), and Hibernate uses the same schema (`hibernate.default_schema`, or `currentSchema` in the JDBC URL; **verify** which is the cleaner setup). Scripts live in `src/main/resources/db/migration` of the service, named `V<n>__<what>.sql`, plain PostgreSQL SQL, without schema prefixes.
- Keep connections few: each service gets a small pool (`spring.datasource.hikari.maximum-pool-size` of 3 to 5 instead of the default 10), so six services stay well under PostgreSQL's connection limit on a small server.
- Names are lower-case `snake_case` and never quoted. Spring Boot's naming strategy already turns `@Table(name = "Online_Order")` into `online_order`; check each table and column name against PostgreSQL's reserved words (**verify**: `Type`, `Unit`, `Menu` and columns such as `date` or `type`) and rename in the mapping where needed.
- Hibernate runs with `ddl-auto=validate`. It never creates or alters anything.
- Once this branch is merged to `master`, a migration script is never edited; a correction is a new script. An entity change and its migration go in the same commit. Until then, while nothing is deployed, `V1` may still be corrected in place.
- Write migrations as if the tables held data, even though they do not yet: a new `NOT NULL` column gets a default or a backfill, nothing is dropped and recreated.

| Step | Work | Commit |
|---|---|---|
| S1 | PostgreSQL 18 in `compose.yaml` (decision 2), next to MySQL for the moment, with an init script that creates the `restaurant` database, the six schemas and the six roles, and a separate `keycloak` database with its own role for Keycloak (moved in S6). Role passwords are new variables in `.env.example`; each service's datasource keys (URL, role, schema, pool size) are switched in the following steps | `build: add postgresql to the local infrastructure` |
| S2 | **Reference step**, `news-service` (one table). Replace `mysql-connector-j` with `org.postgresql:postgresql`; add `spring-boot-starter-flyway` and `flyway-database-postgresql`. Let Hibernate print the DDL it would create for PostgreSQL (schema-generation script target), then write `V1__create_schema.sql` from it by hand: explicit and named primary keys, foreign keys and unique constraints, identity columns for the `IDENTITY` ids, `numeric` with precision for money, `text` versus `varchar(n)` chosen on purpose, and an index on every foreign-key column (MySQL created those implicitly, PostgreSQL does not). In `application.yaml`: PostgreSQL URL and driver, `ddl-auto: validate`, remove `spring.jpa.generate-ddl`. Add one test that starts PostgreSQL in Testcontainers (`@ServiceConnection`), runs the migrations and loads the context with `validate`; it fails whenever entities and migrations disagree | `feat(news): move to postgresql with flyway migrations` |
| S3 | The other five services, one commit each: `restaurant`, `employee`, `menu`, `supply`, `order`. No MySQL-only SQL is left (checked 2026-12-19: no `function(...)`, `TIMEDIFF`, `TIME_TO_SEC`, `@Formula` or native query; the statistics already use HQL's `(deliveryDate - orderDate) by second` since `fix(order): count dishes per order in a subquery for the charts`). Column types follow G2 and G4: image keys `varchar(64)`, `Instant` as `timestamptz(6)`, wall-clock `LocalDateTime` as `timestamp(6)`, `LocalTime` as `time`, `LocalDate` as `date`; `hibernate.jdbc.time_zone: UTC` only in `order-service` | `feat(order): move to postgresql with flyway migrations` etc. |
| S4 | Seed data, as migrations (`V<n>__seed_…`), one commit per service. Known so far: **workstations** in `employee` (the frontend offers ten: `Szef kuchni`, `Menedżer`, `Administrator`, `Zastępca szefa kuchni`, `Kucharz`, `Asystent kucharzy`, `Zespół sprzątający`, `Kelner`, `Recepcjonista`, `Kierownik kuchni`; the backend treats `Administrator`, `Menedżer` and `Kelner` as the ones that get a login); **units** in both `menu` and `supply`, which must hold the same names and include every unit the calculators in `supply-service` convert (`g`, `l`, `ml` and the rest of `MassUnitCalculator`/`VolumeUnitCalculator`); **meal types** in `menu`. Go through every service for more (anything looked up by name or id that no endpoint can create) and list it for the owner before writing the scripts. A seed migration contains only rows the application cannot work without; sample restaurants, meals or news for trying the app out do not belong in migrations (decision 9). The first administrator is not a table row but a Keycloak user: it comes from the realm export in `compose.yaml`, together with the roles `admin`, `manager`, `waiter` and the clients, and the plan for creating it on a real server is part of the deployment work (section 10) | `feat(employee): seed workstations` etc. |
| S4b | Sample data for development (decisions 9 and 9a): converted once, then kept as PostgreSQL backups. The conversion runs once and is not committed: the owner's 2022 MySQL dump is read by a throwaway MySQL (not compose's), its rows go into the Flyway-created schemas with the original ids (employees log in as Keycloak users named `<name>-<id>`), the seed rows are checked to be equal and skipped, old tables and columns are mapped to the current ones (`news_entity` → `news`, `image_url` → `image_key` with the URL prefix stripped), order times are read as Polish local time and stored as UTC, the identity sequences move past the loaded ids, and the used image files (the repository's `images/`, the same files as the owner's copy) go into the per-service folders; the procedure is recorded in the progress file. The result is the first backup: a folder outside the repository with `pg_dump` of the six schemas including Flyway's history, and the image folders `menu/` and `news/`. Committed: `dev/backup-sample-data.sh <folder>` writes such a backup, `dev/restore-sample-data.sh <folder>` restores it into empty schemas with each schema's objects owned by the service's role from `.env` and copies the images into `$IMAGES_PATH`; Flyway then applies any later migration to the restored data. `images/menu/` and `images/news/` go into `.gitignore`. No row of a backup is ever committed | `build: back up and restore sample data` |
| S5 | Tests on the real database (decision 8): move the `@DataJpaTest` and `@SpringBootTest` classes that use H2, and the MySQL Testcontainers tests in `order-service`, to one shared PostgreSQL container per module with Flyway switched on; remove H2 and `testcontainers-mysql`. One commit per service | `test(menu): run database tests on postgresql` etc. |
| S6 | Remove MySQL from `compose.yaml`, `.env.example` and the README. Add the migration rules above to the backend README. Owner smoke test on a database created only by Flyway: empty except for the seed data. Keycloak moves to the `keycloak` database on PostgreSQL (decision of 2026-12-19): its realm is exported once with `kc.sh export` from a throwaway MySQL-backed Keycloak restored from the owner's backup and imported into the PostgreSQL-backed Keycloak; from then on the `keycloak` database is part of the sample-data backup of S4b (decision 9a), so one backup holds data, users and images, and `dev/restore-keycloak.sh` is folded into `dev/restore-sample-data.sh`. The export and the backups stay outside the repository (they hold password hashes and client secrets) | `build: remove mysql` |

### Phase G: hardening (owner, 2026-12-17)

Design work the owner wants done before the merge to `master` (decision 6: merge only when all changes are finished). Each area starts with a short analysis and proposal for the owner, then one step per service or concern. Areas that shape the database (G2, G4) are decided before S2, so the Flyway migrations reflect the final design; G1, G3 and G5 can follow phase S.

| Step | Work | Starting points found on 2026-12-17 |
|---|---|---|
| G1 | Logging without sensitive data. Decided (owner, 2026-12-18): payloads are logged, masked, at INFO also in production; one shared logging module in the reactor (not a copy per service) with a masking JSON mapper (exact field names from a global list plus a `@Sensitive` annotation, value `***`, kept out of Boot's mapper), payload logging at a few boundaries (incoming request bodies, RabbitMQ listeners, Feign and payment clients) with status, duration and a character limit, response payloads off by default and on in dev; a test per service fails when a logged type has a field whose name suggests personal data and is neither masked nor explicitly allowed; objects never logged through `toString()`, exceptions by type and property paths; structured ECS output by default, a readable pattern in dev; settings in a validated record behind a policy. Still to verify and propose: Micrometer Tracing for a `traceId` across gateway, Feign and RabbitMQ, plus the user's Keycloak id in the MDC | `mail-service` logs every RabbitMQ message whole (`log.log(Level.INFO, info)`: customer name, email, phone, address); `restaurant-service` logs whole request objects and `hours.toString()`; 19 log calls in all, most `@Log4j2` loggers unused; two `LoginServiceImpl`s call `printStackTrace()`; `show-sql: true` in the dev profile of the six JPA services |
| G2 | Saving files with a proper architecture. Decided (owner, 2026-12-18): first `fix(news)` and `fix(menu)` commits so that files are deleted only after the commit and a file written in a rolled-back transaction is removed; then one shared file-storage module in the reactor: a storage interface (store, open, delete by key) with a local-disk implementation (path-traversal guard, write to a temporary file and move), a transaction-aware layer that deletes new files on rollback and old files after commit and fails fast without an active transaction, settings in a validated record behind a policy (base folder with a subfolder per service, size limit as `DataSize`, allowed types, public URL template); content detected from the bytes (Tika, version to check on Maven Central), JPEG, PNG and WebP accepted, file named by a UUID with the extension of the detected type, multipart limit to match; the database stores a storage key (`image_key` in `meal` and `news`), the API still returns an absolute `imageUrl` built by the policy, so the frontend does not change; existing URLs convert to keys by stripping the prefix. No file-metadata table now; it comes with the first files that need ownership or more than one reference (invoice files, employee documents). Object storage later is another implementation of the interface | `FileUtility` copied in `news-service` and `menu-service`, writing to one shared local folder by default; `ImageValidator` checks extension and size only; `removeNews` deletes the file before the commit, `updateNews` and `updateMealImage` delete the old file before the commit, `createNews` and `addMeal` leave the new file behind on rollback (`deleteMeal` is correct, `afterCommit`); `http://localhost:9000/.../image/` stored in the database |
| G3 | Security vulnerabilities: dependency scan (with F3), code review of the attack surface, then fixes | option B (payment start for someone else's order, recorded after the PayPal fixes); upload checks; the OAuth password grant to Keycloak (removed in OAuth 2.1) |
| G4 | Date and time. Decided (owner, 2026-12-18): every service runs in UTC (JVM, Hibernate's JDBC time zone, one `Clock` in UTC); moments the server stamps (order `orderDate`, `deliveryDate`, `timeToPaid`) become `Instant` and go out in the API as UTC with `Z`; restaurant wall-clock times (opening hours `LocalTime`, reservation slots, shifts) stay zone-less and are never converted, so 12:00–22:00 stays 12:00–22:00 across the clock changes; calendar dates (`LocalDate`: news, invoices, employment) stay dates; every "now" and "today" comes from one clock and one configured business zone, `Europe/Warsaw`, behind a policy in a shared module `shared/time` (a zone per restaurant later needs only a `zone_id` and a policy change, no data migration); wall-clock input keeps accepting the frontend's "fake UTC" `Z` (digits unchanged) and also accepts times without it; how the frontend shows moments is the frontend's choice. Tests on a fixed clock around midnight and both clock changes; live before-and-after comparison. To verify when the step starts: Hibernate 7's default storage of `Instant` on PostgreSQL, Jackson 3 parsing a `LocalDateTime` with a trailing `Z` | 18 × `LocalDateTime.now()`, 5 × `LocalDate.now()` without a `Clock` (order has a `Clock` bean, used 7 times); no time zone configured for JDBC or JVM; statistics periods parsed as RFC 1123 strings; frontend: `migration/angular-22` already reads zone-less moments as UTC (`zonedTime` pipe), so it shows orders one or two hours late until the backend stamps them in UTC |
| G5 | Remaining hard-coded URLs and settings into configuration behind policies (CLAUDE.md rule) | `IMAGE_URL = "http://localhost:9000/news/image/"` and the same in menu, **stored in the database** with every image; the gateway's CORS origin; the Keycloak `@Value` settings move in F2 (order's moved in G3); images are served with `Cache-Control: no-cache, no-store` although their UUID names never change: long caching for `/image/**` in news and menu (owner, 2026-12-22, found in G3) |

### Phase F: close out

| Step | Work | Commit |
|---|---|---|
| F1 | Make the root pom the real parent: it inherits `spring-boot-starter-parent` 4.2.1, imports the Spring Cloud BOM and holds every version; the modules inherit from it and lose their duplicated blocks. Unify the groupId (`pl.restaurantEntity` in `eureka` and `gateway` is a typo for `pl.restaurant`) and the version (`0.0.1` for every module) | `build: manage versions in one parent pom` |
| F1b | Shared security module (owner's decision, 2026-12-14): a module `security-common` in the root build, as a small Spring Boot auto-configuration holding what phase B copied into six services: `KeycloakClientRolesConverter`, `RestAuthenticationEntryPoint`, `RestAccessDeniedHandler` and the resource-server setup driven by `app.keycloak.client-id`; each service keeps only its own rules, contributed as a bean; one `Role` enum with all realm roles instead of six partial ones; a test jar with the shared test security configuration and the shared test helpers. Not before phase D is done: during C and D the modules are upgraded one at a time (`javax` → `jakarta`, Security 5.8 → 6 → 7), which a shared library cannot follow. The authorization tests from 0.6 guard the extraction | `refactor: share the security configuration between services` |
| F2 | Replace deprecated clients: `RestTemplate` → `RestClient` (the bean definitions in employee and order, both `LoginServiceImpl`; menu has none since `71a75ab`, PayU already uses `RestClient`), `TestRestTemplate` → `RestTestClient`, then remove the `@SuppressWarnings("removal")` markers added in phase D. Narrowed (owner, 2026-12-23): order's Keycloak calls were rebuilt in G3; employee's Keycloak admin client (`KeycloakService`) gets the integration structure of PayU and PayPal (a client behind an interface, a validated `@ConfigurationProperties` record implementing a policy instead of the `@Value` fields, tests against `MockRestServiceServer`); employee's login and logout calls (`LoginServiceImpl`) only move to `RestClient` with the least change, because the cookie login (section 8) replaces them. One commit per service; tests first | `refactor(order): use restclient` etc. |
| F3 | Audit: `versions:display-dependency-updates`, `dependency:analyze`, a vulnerability scan of the dependency tree; fix or document each finding. Add Dockerfiles for the six modules that have none, all building for `linux/arm64` as well (section 10) | `build: resolve audit findings` |
| F4 | Backend README (Java version, how to build and run, the environment variables). Delete this plan and the progress file. Merge with a merge commit, not a squash. Afterwards the owner archives the old config repository | `docs: update readme after the backend migration` |

## 6. Known risks

| Risk | Where | Mitigation |
|---|---|---|
| Authorization rules fail open: every list ends in `anyRequest().permitAll()`, so a rule that stops matching makes an endpoint public without any error | B2–B3, C, D | The tests from 0.6 are written before anything changes and rerun after every security-related step |
| Role mapping differs between the adapter and a hand-written JWT converter (claim, prefix, case) | B2 | One real token decoded and compared in the reference step; converter covered by a unit test |
| Trailing-slash matching ends with Spring 6 | C | Inventory and tests from 0.7 |
| Hibernate 6 and 7 reject queries or map types differently | C, D | Queries are validated at start-up, so a context test per service catches them; databases are recreated at C10 and D10, and the final schema is written only in phase S |
| The hand-written schema differs from what the entities expect | S2–S3 | `ddl-auto=validate` plus the migration test on PostgreSQL in every service |
| SQL or behaviour that only worked on MySQL: case-insensitive string comparison and `LIKE` (filters and searches behave differently on PostgreSQL, which compares case-sensitively), the two `TIMEDIFF` queries, reserved words | S2–S5 | Tests for every filter that searches text run on PostgreSQL (S5); where the old behaviour is wanted, make it explicit in the query (`lower(...)`), and report each case |
| Moving the configuration changes or loses a value | 0.4 | One service first as the reference; effective configuration compared before and after; tests and a start of each service |
| A secret ends up in git | 0.4, later | Placeholders without defaults, `.env` git-ignored, `.env.example` without values; check `git diff` for values before every report |
| Mixed versions while modules are upgraded one by one, especially JSON over RabbitMQ | C, D | Start the whole stack after each module; explicit message check in D4 |
| Jackson 3 changes a default the frontend relies on | D | Compare a sample of real responses before and after; `spring.jackson.use-jackson2-defaults` as fallback |
| `easy-random` (unmaintained) or the PayPal SDK (2017) breaks on Java 25 or next to Jackson 3 | D9, E1 | Stop and report; replacements are in section 9 |
| The Keycloak server is much older than the client libraries | B, C6 | Decision 3 before B2 |
| The recipes know nothing after Boot 4.0 | D | The 4.1 and 4.2 changes are listed in phase D and re-read from the release notes |
| Nothing can run locally today | 0.1, 0.5 | JDK, Docker and compose file come first |

## 7. Decisions the owner still has to make

| # | Decision | Needed at | Default |
|---|---|---|---|
| 1 | Versions of MySQL and Keycloak in use, and where a realm export comes from | 0.5 | Whatever the owner runs today |
| 10 | What still exists of the 2022 environment: the config server's encryption key (the `KEY` environment variable; without it none of the 14 `{cipher}` values can be read, and every secret is issued again when `.env` is filled in), a Keycloak realm export or a running Keycloak to export from (otherwise the realm, clients, roles and client secrets are rebuilt by hand from the code and the configuration keys), the hosted RabbitMQ instance, the Gmail app password, the PayPal sandbox and PayU test credentials | 0.4 | Assume nothing survives until the owner confirms; rebuild Keycloak from the code, run RabbitMQ locally, and leave mail and payments unverified until credentials exist |
| 2 | PostgreSQL major version | S1 | Decided (owner, 2026-12-19): PostgreSQL 18, the newest major Flyway 12.11 supports (19.0 came out on 2026-11-19 and is not on Flyway's list yet) |
| 3 | Upgrade the Keycloak server (currently 18-era) to a supported release | before B2 | Yes, as its own step before B2, since the resource server and admin client are tested against current servers |
| 5 | If `easy-random` fails on Java 25: replace it with Instancio now, or pin and postpone | E1 | Replace in the affected tests only |
| 6 | Merge to `master` after phase E (upgrade done, still on MySQL), or only at the end | E2 | Only at the end |
| 7 | Local RabbitMQ in the compose file instead of the hosted instance | 0.5 | Keep the hosted instance |
| 8 | Run all database tests on PostgreSQL in Testcontainers and remove H2 | S5 | Yes. Slower, and Docker is needed to run the tests, but H2 does not behave like PostgreSQL and would not exercise the migrations |
| 9 | Sample data for development (restaurants, meals, news), kept out of the migrations: wanted, and in what form | S4 | Decided (owner, 2026-12-19): no hand-written data; the sample data comes from the owner's 2022 backup, which holds sample data for every service; no data in the repository. Changed by 9a |
| 9a | How the sample data is kept | S4b, S6 | Decided (owner, 2026-12-20): the 2022 MySQL dump is converted once; from then on the sample data lives in PostgreSQL backups (full dumps with Flyway's history, plus the image folders) that committed scripts write and restore, and Flyway brings a restored backup forward; from S6 the `keycloak` database is part of the same backup |

## 8. What this plan does not cover

- The deployment itself; section 10 only lists what the target demands of this migration.
- The frontend (`restaurant-app/`), which has its own plan. No API contract changes here; anything the frontend would notice is reported, not decided, by the implementer.
- Infrastructure upgrades beyond decision 3, production deployment, Kubernetes.
- New tests beyond the authorization and path tests that guard the upgrade.
- The HttpOnly-cookie login (owner, 2026-12-14: tokens in `localStorage` are not acceptable for production; timing decided 2026-12-23): its own piece of work after both migrations are finished (this branch and `migration/angular-22`), before production, changing the frontend, the gateway and the Keycloak client together. Expected shape, to be proposed then: the gateway as a backend for frontend (OAuth2 login with the authorization code flow against Keycloak, tokens kept on the server, an `HttpOnly`, `Secure`, `SameSite` session cookie for the browser, CSRF protection switched on in the same change, the token relayed to the services as today's `Authorization: Bearer`), so the services stay resource servers; employees then sign in on Keycloak's login page (themed), and employee's `/login` and `/logout` with the password grant go away.

## 9. Improvements noticed, for the follow-up work

Not part of the upgrade. Collected so they are not lost; extend this list in the progress file as steps turn things up.

| Area | Finding |
|---|---|
| Payments | `rest-api-sdk` 1.14.0 is PayPal's retired v1 SDK; the current one is `paypal-server-sdk` (2.4.0) |
| Service calls | Spring Cloud OpenFeign is feature-complete; Spring's HTTP interface clients on `RestClient` are the current way. Two Feign clients hard-code `http://localhost:9998` |
| Security | The same security configuration, role enum and handlers are copied into six services; the login endpoints proxy the password grant, which current OAuth guidance discourages; uploaded images were checked by extension only (resolved by G2) |
| Tests | Security switched off in almost every test; `easy-random` unmaintained; H2 for some repositories and MySQL for others (resolved by S5 if decision 8 stands) |
| Configuration | Uploaded images are stored on the local disk of whichever instance received them (G2 put storage behind `FileStorage`; object storage is a second implementation) |
| Code | JSON and HTML mails built by string concatenation; DTOs as Lombok classes where records fit; `new ObjectMapper()` and `new RestTemplate()` created inline |
| Runtime | Virtual threads (`spring.threads.virtual.enabled`) instead of the capped Tomcat pool; Actuator, metrics and tracing; every JVM in UTC (G4) |
| Architecture | Whether Eureka and nine separately deployed services still earn their cost for an application of this size |
| Delivery | Dockerfiles for only four modules, images built from a prebuilt jar; buildpacks or multi-stage builds |
| Order times | Day, month and year bounds are 00:00:00 exclusive (`> :from`) to 23:59:59 inclusive in the order queries, so an order at exactly midnight or in the last second of a day is counted on neither day; half-open bounds (`>= start of day`, `< start of next day`) would close both gaps (kept as they were in G4) |
| Orders per hour | The chart pre-fills 8:00–20:00 and appends any other hour after 20:00 (an order at 00:30 shows as a last "0:00" bar); fill all 24 hours or the restaurant's opening hours, in order |
| Reservations | The available hours are fixed slots 10:00–20:00 every two hours, whatever the restaurant's opening hours; booking accepts any future `fromHour` and does not check that it is one of the offered slots or within the opening hours |
| From the frontend migration | Backend findings recorded on `migration/angular-22` (`restaurant-app/MIGRATION_PLAN.md`, backend recommendations): the public news list returns pages of 5 without a total; month statistics take no year (in January "Grudzień" means the coming December); the `@JsonCreator` of `PeriodType` and `ChartName` returns `OrderType` constants; nothing checks that a manager asks only for their own restaurant's statistics (`placeId`); charts are requested by their Polish titles instead of enum constants; invoice VAT is stored as sent and `TaxType` has no rates; editing an invoice does not update the stock; images are loaded by the browser directly, so `PUBLIC_URL` must be an address the browser reaches (or the frontend's `/api` prefix) |

## 10. Deployment target: Oracle Cloud Always Free

The owner plans to run the application on an Always Free virtual machine. Limits as documented by Oracle on 2026-12-12 (**verify** again before deploying; they have changed before):

| Resource | Limit |
|---|---|
| Arm VM (`VM.Standard.A1.Flex`) | 2 OCPUs and 12 GB memory in total, as one instance or split over two |
| AMD VMs (`VM.Standard.E2.1.Micro`) | two instances, each 1/8 OCPU and 1 GB memory: too small for this system |
| Storage | 200 GB boot and block volumes combined |
| Managed databases | Oracle Autonomous Database and MySQL HeatWave only; no managed PostgreSQL, so PostgreSQL runs on the VM |
| Reclaiming | An instance may be taken back when, over 7 days, CPU, network and (on Arm) memory all stay under 20 % |
| Capacity | Always Free Arm capacity can be unavailable in a region for a while |

What this means for the plan:

- **The database is not the constraint.** Six schemas instead of six databases save a few megabytes of disk and one thing to back up, not memory; what PostgreSQL costs is one server process plus memory per connection, hence the small pools in phase S.
- **The JVMs are the constraint.** Nine Spring Boot processes plus Keycloak (also a JVM) and PostgreSQL have to share 12 GB and two cores. Give every service an explicit heap limit and measure real memory use on the finished stack (step S6 report); expect slow start-up on two cores when everything starts at once. Whether nine separately deployed services are worth that on one small machine is the first question of the follow-up work (section 9, architecture).
- **Arm images.** Every image must exist for `linux/arm64`. `eclipse-temurin`, `postgres` and Keycloak do; check anything added later.
- **Dockerfiles for all nine modules** are needed (F3); three exist once the config server is gone.
- **No local paths and no `localhost`.** `app.file.path`, the hard-coded `http://localhost:9998` Feign URLs, `FRONT_SITE`/`MAIN_SITE` in `OrderServiceApplication` and the gateway's CORS origin `http://localhost:4200` all have to become configuration before the first deployment. They are follow-up work, listed here so they are not found on the server.
- Uploaded images are written to the local disk; on the VM that needs a mounted volume and a backup.

