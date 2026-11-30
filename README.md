# StockFlow — Inventory Management System

StockFlow is a full-stack inventory management application built to help businesses manage products, categories, suppliers, customer orders, purchasing, and stock movements in one place. It includes a dashboard for monitoring inventory and sales, plus an AI assistant that can answer questions about the current inventory.

## Technology Stack

<p align="left">
  <img src="https://img.shields.io/badge/C%23-239120?style=for-the-badge&logo=c-sharp&logoColor=white" alt="C sharp" />
  <img src="https://img.shields.io/badge/.NET%2010-512BD4?style=for-the-badge&logo=dotnet&logoColor=white" alt=".NET 10" />
  <img src="https://img.shields.io/badge/ASP.NET%20Core-512BD4?style=for-the-badge&logo=dotnet&logoColor=white" alt="ASP.NET Core" />
  <img src="https://img.shields.io/badge/Entity%20Framework%20Core-68217A?style=for-the-badge&logo=dotnet&logoColor=white" alt="Entity Framework Core" />
  <img src="https://img.shields.io/badge/Angular-DD0031?style=for-the-badge&logo=angular&logoColor=white" alt="Angular" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Angular%20Material-757575?style=for-the-badge&logo=materialdesign&logoColor=white" alt="Angular Material" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/Docker%20Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker Compose" />
  <img src="https://img.shields.io/badge/Groq%20API-F55036?style=for-the-badge&logo=groq&logoColor=white" alt="Groq API" />
  <img src="https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white" alt="JWT" />
</p>

## Features

### Inventory Management
- Create, view, update, and delete products.
- Store product details such as SKU, description, price, quantity, minimum stock level, and category.
- Organize products into categories.
- Prevent duplicate category names.
- Restock products and monitor low-stock and out-of-stock items.

### Supplier Management
- Maintain supplier information, including contact person, email, phone number, and address.
- Update and remove supplier records.
- View purchase-order history for each supplier.

### Purchase Orders
- Create purchase orders and assign them to suppliers.
- Add products, quantities, and unit costs to each purchase order.
- Receive all or part of an order when goods arrive.
- Track `Pending`, `PartiallyReceived`, `Received`, and `Cancelled` statuses.
- Automatically increase product stock when received quantities are confirmed.

### Customer Orders
- Create customer orders using available inventory.
- Automatically decrease stock when an order is placed.
- Track completed and cancelled orders.
- Restore stock when an order is cancelled.

### Stock Movement History
- Keep a record of inventory changes.
- Track movement types such as initial stock, sales, restocking, purchases, and cancellations.
- Filter movement history by product, movement type, and date range.

### Dashboard & Reporting
- View key inventory indicators, including product count, units in stock, stock value, and low-stock totals.
- Monitor sales revenue and order activity over time.
- Review top-selling products and stock alerts.
- Export supported dashboard data to CSV.

### AI Inventory Assistant
- Ask questions about the current inventory using natural language.
- Get an inventory overview and identify products that need restocking.
- Search for products and retrieve low-stock information through AI tool/function calling.
- Maintain conversation context for follow-up questions.
- Render formatted assistant responses, including lists and tables.

### Authentication & Authorization
- Authenticate users with JWT-based authentication.
- Protect application endpoints and restrict administrative actions by role.

## Application Architecture

StockFlow is organized into separate backend layers and an Angular frontend:

```text
StockFlow/
├── StockFlow.Api/             # ASP.NET Core Web API, controllers and application services
├── StockFlow.Domain/          # Domain entities and business rules
├── StockFlow.Infrastructure/  # Database access and infrastructure
├── StockFlow.Tests/           # Backend tests
├── stockflow-web/             # Angular frontend
├── Dockerfile                 # Multi-stage API image
├── docker-compose.yml         # API and PostgreSQL services
└── .dockerignore
```

### High-level request flow

```text
Angular Frontend
      │
      │ HTTP / REST API
      ▼
ASP.NET Core Web API
      │
      ├── Domain layer
      │
      ├── Infrastructure layer
      │       │
      │       ▼
      │    PostgreSQL
      │
      └── Groq API
           (AI assistant)
```

## Getting Started

You can run the application locally or start the backend and database with Docker Compose.

### Prerequisites

For local development:
- .NET 10 SDK
- Node.js and npm
- PostgreSQL
- Git

For the Docker setup:
- Docker Desktop or Docker Engine with the Docker Compose plugin

## Local Development Setup

### 1. Clone the repository

```bash
git clone https://github.com/dionasadiiku/StockFlow.git
cd StockFlow
```

### 2. Configure the backend

Set the PostgreSQL connection string and JWT configuration using your local development configuration or environment variables. Do not commit passwords, API keys, or other secrets to Git.

The backend uses the `DefaultConnection` connection string. A local PostgreSQL setup can use a connection string similar to this example (change the port, database, username, and password to match your installation):

```text
Host=localhost;Port=5433;Database=stockflow;Username=postgres;Password=YOUR_LOCAL_PASSWORD
```

Configure the JWT signing key using the application's expected `Jwt` settings. The key should be a long, randomly generated secret and must not be committed to the repository.

The AI assistant requires a Groq API key. Set it in your terminal before starting the API if you want to use the AI features. In PowerShell:

```powershell
$env:GROQ_API_KEY="YOUR_GROQ_API_KEY"
```

The AI assistant can be left unused when no Groq API key is configured.

### 3. Restore and run the backend

From the repository root:

```powershell
dotnet restore
dotnet run --project .\StockFlow.Api\StockFlow.Api.csproj --launch-profile https
```

The local API configuration used by the frontend should point to:

```text
https://localhost:7114/api
```

The API documentation is available through the Scalar API reference when the API is running:

```text
https://localhost:7114/scalar/v1
```

If your launch profile uses a different port, update the frontend API base URLs accordingly.

### 4. Install and run the Angular frontend

Open a second terminal from the repository root:

```powershell
cd .\stockflow-web
npm install
npx ng serve
```

Open the frontend at:

```text
http://localhost:4200
```

Make sure the API base URL configured in both `api.service.ts` and `auth.service.ts` matches the backend URL you are running.

### 5. Run backend tests

From the repository root:

```powershell
dotnet test
```

## Running with Docker Compose

The Docker Compose setup starts the ASP.NET Core API and a PostgreSQL database. The Angular frontend runs separately with the local development server unless you configure an additional frontend container.

### 1. Create the environment file

Create a file named `.env` in the repository root, next to `docker-compose.yml`:

```dotenv
POSTGRES_DB=stockflow
POSTGRES_USER=postgres
POSTGRES_PASSWORD=CHANGE_THIS_TO_A_STRONG_PASSWORD
JWT_KEY=REPLACE_WITH_A_LONG_RANDOM_SECRET
ADMIN_EMAIL=admin@stockflow.local
ADMIN_PASSWORD=CHANGE_THIS_ADMIN_PASSWORD
GROQ_API_KEY=YOUR_GROQ_API_KEY
```

Use your own strong values. Do not commit `.env` to GitHub. The `.env` file is excluded from the Docker build context and should also be ignored by Git.

### 2. Build and start the containers

```powershell
docker compose up -d --build
```

Check the container status:

```powershell
docker compose ps
```

View API logs:

```powershell
docker compose logs api --tail 50
```

With the provided port mapping, the API is available at:

```text
http://localhost:8080
```

The Scalar API reference is available at:

```text
http://localhost:8080/scalar/v1
```

### 3. Run the Angular frontend against Docker

In both `stockflow-web/src/app/api.service.ts` and `stockflow-web/src/app/auth.service.ts`, configure the API base URL as:

```text
http://localhost:8080/api
```

Then start Angular:

```powershell
cd .\stockflow-web
npm install
npx ng serve
```

Open `http://localhost:4200` in your browser.

### 4. Stop the containers

```powershell
docker compose down
```

To stop the containers and also delete the PostgreSQL volume and its stored data, use the following command carefully:

```powershell
docker compose down -v
```

## Environment Variables

| Variable | Purpose |
|---|---|
| `POSTGRES_DB` | PostgreSQL database name used by Docker Compose. |
| `POSTGRES_USER` | PostgreSQL username used by Docker Compose. |
| `POSTGRES_PASSWORD` | PostgreSQL password used by Docker Compose. |
| `JWT_KEY` | Secret used to sign JWT tokens in the Docker setup. |
| `ADMIN_EMAIL` | Email for the seeded administrator account in the Docker setup. |
| `ADMIN_PASSWORD` | Password for the seeded administrator account in the Docker setup. |
| `GROQ_API_KEY` | API key used by the AI assistant. |

The Docker Compose configuration provides default values for some database settings, but requires the sensitive values to be supplied in `.env`.

## API Overview

The backend exposes REST endpoints for the application's main modules. The exact routes and request/response schemas can be explored through the Scalar API reference while the API is running.

Main API areas include:

| Area | Responsibility |
|---|---|
| Authentication | User authentication and token handling. |
| Products | Product CRUD, stock levels, and restocking. |
| Categories | Category management. |
| Suppliers | Supplier information and supplier history. |
| Orders | Customer sales orders and cancellations. |
| Purchase Orders | Supplier purchasing and partial/full receiving. |
| Stock Movements | Inventory movement records and filters. |
| Dashboard | Inventory and sales summaries. |
| Assistant | AI-powered inventory questions. |

## Security Notes

- Never commit `.env`, database passwords, JWT signing keys, or API keys.
- Use strong, unique secrets for the JWT key and administrator password.
- The Docker Compose configuration is intended as a convenient development setup, not as a complete production deployment configuration.
- Before production use, configure HTTPS, persistent and protected key storage, secure secret management, production database backups, logging, monitoring, and appropriate deployment settings.

## Future Improvements

Potential areas for future development include:
- More detailed reporting and analytics.
- Additional inventory and purchasing workflows.
- Expanded AI assistant capabilities.
- Production deployment and monitoring configuration.

---

<p align="center">Built with C#, .NET, Angular, PostgreSQL, and Docker.</p>
