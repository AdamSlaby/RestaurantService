# RestaurantService

[![backend](https://github.com/AdamSlaby/RestaurantService/actions/workflows/backend.yml/badge.svg)](https://github.com/AdamSlaby/RestaurantService/actions/workflows/backend.yml)
[![frontend](https://github.com/AdamSlaby/RestaurantService/actions/workflows/frontend.yml/badge.svg)](https://github.com/AdamSlaby/RestaurantService/actions/workflows/frontend.yml)

A web system for a chain of restaurants. Guests browse the menu, order food online and book tables; the staff run orders, reservations, employees, supplies, invoices and statistics from one panel. It consists of an Angular application and Spring Boot microservices, in Polish and English.

![Home page](docs/screenshots/home.jpg)

## Features

**For guests**

- Choose a restaurant and see its menu for the current season, with recommended dishes, news, opening hours and contact details.
- Order online with delivery and pay by cash, card, PayU or PayPal. An order that is not paid in time is cancelled and its ingredients return to the stock.
- Book a table: the app offers only the hours with enough free tables for the number of guests.
- Get order and reservation confirmations by e-mail, and write to the restaurant through a contact form.

**For the staff**

- **Dashboard** with today's income, served and active orders, and orders by hour.
- **Orders** made online and in the restaurant. Each one is checked against the stock and reduces it.
- **Menu**: dishes with ingredients and pictures, dish types, and a separate menu for each season.
- **Employees**: personal and employment data, work schedules, and login accounts created in Keycloak.
- **Supplies and invoices**: the goods on an invoice update the restaurant's stock.
- **Statistics**: eight charts, among them income, best-selling dishes, payment methods and delivery time, by day, month or year.
- **Restaurants, reservations and news** of the whole chain.

What an employee sees depends on their role:

| Role | Access |
|---|---|
| Waiter | Dashboard and orders |
| Manager | Also reservations, employees, supplies, invoices and statistics |
| Administrator | Everything, for every restaurant, including the menu, news and restaurant settings |

## Screenshots

The screenshots show made-up demo data.

| Menu | Online order |
|---|---|
| ![Menu](docs/screenshots/menu.jpg) | ![Online order](docs/screenshots/order.jpg) |
| **Table reservation** | **News** |
| ![Table reservation](docs/screenshots/reservation.jpg) | ![News](docs/screenshots/news.jpg) |
| **Dashboard** | **Statistics** |
| ![Dashboard](docs/screenshots/dashboard.jpg) | ![Statistics](docs/screenshots/statistics.jpg) |
| **Employees** | **Menu editor** |
| ![Employees](docs/screenshots/employees.jpg) | ![Menu editor](docs/screenshots/menu-editor.jpg) |

## Architecture

```mermaid
flowchart TB
    browser([Browser])
    app["Angular app"]
    gateway["API gateway<br/>routing, login session, rate limits"]
    keycloak["Keycloak"]
    eureka["Eureka<br/>service registry"]

    subgraph services["Business services"]
        order["order"]
        menu["menu"]
        supply["supply"]
        restaurant["restaurant"]
        employee["employee"]
        news["news"]
    end

    mail["mail"]
    rabbit[["RabbitMQ"]]
    db[("PostgreSQL<br/>one schema per service")]
    payments["PayU, PayPal"]
    smtp["SMTP server"]

    browser --> app
    app -->|/api| gateway
    browser -->|login page| keycloak
    gateway --> services
    gateway -->|contact form| mail
    gateway -->|tokens| keycloak
    gateway -.->|finds services| eureka
    employee -->|staff accounts| keycloak
    services --> db
    order --> payments
    order --> rabbit
    restaurant --> rabbit
    rabbit --> mail
    mail --> smtp
```

| Service | Responsibility |
|---|---|
| `gateway` | The only entry point: routing, login and session, rate limits, Swagger UI |
| `eureka` | Service registry |
| `order-service` | Online and restaurant orders, payments, statistics |
| `menu-service` | Dishes, ingredients, dish types, season menus |
| `supply-service` | Stock and invoices |
| `restaurant-service` | Restaurants, opening hours, tables, reservations |
| `employee-service` | Employees, schedules, Keycloak accounts |
| `news-service` | News with pictures |
| `mail-service` | Contact form and confirmation e-mails |

How the parts work together:

- **Login without tokens in the browser.** The gateway signs employees in through Keycloak and keeps the tokens in its session. The browser holds only an `HttpOnly` cookie, and every service checks the token and the role itself.
- **Separate data.** Each service with data owns one PostgreSQL schema and a database role that can reach no other schema. Services read each other's data over HTTP.
- **Mails in the background.** Order and reservation confirmations go through RabbitMQ, so a guest does not wait for the mail server.
- **Traceable logs.** One trace id follows a request through the gateway, the services and RabbitMQ. Personal data is masked.

## Technologies

| Area | Used |
|---|---|
| Frontend | Angular 22 (standalone, zoneless, signals), TypeScript 6, NgRx SignalStore, RxJS, Bootstrap 5, ng-bootstrap, ngx-charts, FullCalendar, ngx-translate |
| Backend | Java 25, Spring Boot 4.2, Spring Cloud 2026 (Gateway, Eureka), Spring Security, Spring Data JPA, Flyway, Maven |
| Infrastructure | PostgreSQL 18, Keycloak 26, RabbitMQ, Docker Compose, nginx, Caddy |
| Tests | Vitest in headless Chromium, Testing Library, JUnit, Testcontainers |
| Code quality | ESLint, Stylelint, oxfmt, knip, Lefthook, Spotless, GitHub Actions |

## Repository

| Path | Contents |
|---|---|
| [`restaurant-app/`](restaurant-app/README.md) | The Angular application |
| [`restaurantservice/`](restaurantservice/README.md) | The services, their shared libraries, the local infrastructure and the server deployment |
| [`ROADMAP.md`](ROADMAP.md) | Planned changes |

## Running locally

You need Java 25, Node 24 with pnpm, Docker and a RabbitMQ broker.

> **Note:** the Keycloak realm and the sample data come from a backup that is not in this repository, because it holds accounts and secrets. Without the realm the gateway does not start.

1. In `restaurantservice/`, copy `.env.example` to `.env` and fill it in.
2. Start PostgreSQL, restore the backup, then start Keycloak:

   ```bash
   docker compose up -d postgres
   set -a; . ./.env; set +a
   dev/restore-sample-data.sh <backup folder>
   docker compose up -d
   ```

3. Copy the three Keycloak client secrets into `.env`, as the [backend README](restaurantservice/README.md#local-infrastructure) describes, and load the file again.
4. Start `eureka`, then `gateway`, then the other services, each in its own terminal with `.env` loaded:

   ```bash
   ./mvnw -pl eureka -am spring-boot:run
   ```

5. In `restaurant-app/`, start the application:

   ```bash
   corepack enable
   pnpm install
   pnpm start
   ```

The application runs at http://localhost:4200 and Swagger UI at http://localhost:9000/swagger-ui.html.

## Tests

```bash
cd restaurantservice && ./mvnw -B clean verify    # needs Docker
cd restaurant-app && pnpm run check               # needs CHROME_BIN: format, lint, build and tests
```

GitHub Actions runs the same checks for the part of the repository that changed.

## Deployment

The whole system runs on one server with Docker Compose. Caddy is the only public entry and handles HTTPS certificates; the images also build for `linux/arm64`. The steps, updates and backups are described in the [backend README](restaurantservice/README.md#server).
