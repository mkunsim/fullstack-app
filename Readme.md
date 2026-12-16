# Msitupath Safari Booking
Msitupath lets travelers browse safari tours and vehicles, make bookings, and pay online.

# Tech Stack
Frontend: React/Vite user interface for browsing tours, vehicles, bookings, payments, and reviews. It runs on port 5173 and proxies /api requests to the backend.

Backend: Java/Spring Boot REST API that handles authentication, bookings, payments, notifications, and business logic. It runs on port 8080.

Database: PostgreSQL stores application data in production, with persistent Docker storage. End-to-end tests use an in-memory H2 database.

# Strucure diagram
```text
fullstack-app/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── App.tsx
│   │   └── api.ts
│   ├── test/
│   ├── e2e/
│   └── server.js
├── src/
│   ├── main/
│   │   ├── java/com/example/safari/
│   │   │   ├── admin/
│   │   │   ├── booking/
│   │   │   ├── car/
│   │   │   ├── config/
│   │   │   ├── notification/
│   │   │   ├── operator/
│   │   │   ├── payment/
│   │   │   ├── review/
│   │   │   ├── security/
│   │   │   ├── tour/
│   │   │   ├── tracker/
│   │   │   └── SafariBookingApplication.java
│   │   └── resources/
│   └── test/
├── Dockerfile
├── docker-compose.yml
└── pom.xml
```

# Running the application

With Docker, configure the required environment variables and run:
Docker: From the project root, run `docker compose up --build`. It starts PostgreSQL, Spring Boot on port 8080, and the frontend on 5173.
`docker-compose down -v` deletes named volumes
`docker-compose down`
`docker-compose up --build -d`
`docker compose logs -f`

Local development: Run the backend with `mvn spring-boot:run` and the frontend from frontend/ using `npm install`, then `npm run dev`.

Tests: Backend—`mvn test`; frontend unit—`npm test`; end-to-end—`npm run test:e2e` in frontend/

# Database

Production: PostgreSQL, managed by Spring Data JPA.
Docker: PostgreSQL on port `5432`, with persistent `safari_postgres_data` storage.
Tests: In-memory H2 database.


# Cloudflare

Cloudflare provides DNS, HTTPS, security, and optional CDN proxying for the public domain msitupath.com. It can route visitors to the application while helping block malicious traffic and improving delivery speed. The application already configures this domain for canonical URLs, sitemap links, CORS, and frontend/backend deployment references. Run `cloudflared tunnel run safaritours-tunnel`

# Google Search Console

Google Search Console is a Google tool for monitoring and improving a website’s visibility in search results. It verifies ownership of `msitupath.com`, tracks indexing status and search performance, detects crawl or technical issues, and submits `https://msitupath.com/sitemap.xml` to help Google discover the application’s pages.



Important!! Howto: Create a post on Facebook!
Paste url, use a debuger, and update the description
