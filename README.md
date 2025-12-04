# PHF Service API 🚀

A robust and scalable microservice for user management and authentication, built with a modern, type-safe stack including **Node.js**, **Express.js**, **TypeScript**, and **Prisma**.

This project is designed with a clean, layered architecture, providing a professional foundation for building high-quality, maintainable backend services.

## ✨ Features

-   **Type-Safe from End to End**: Written entirely in **TypeScript** for enhanced developer experience, fewer bugs, and better maintainability.
-   **Modern ORM**: Uses **Prisma** for powerful, type-safe database access and schema management.
-   **Scalable ID Generation**: Implements **Snowflake IDs** (64-bit, time-sortable) for primary keys, perfect for distributed systems.
-   **JWT Authentication**: Secures API endpoints using JSON Web Token (JWT) Bearer tokens.
-   **Robust Logging**: Integrated `winston` and `morgan` for structured, environment-aware logging, including performance metrics.
-   **Internationalization (i18n)**: API responses are translated into English, Chinese, and Vietnamese based on client headers.
-   **Interactive API Documentation**: Serves a **Swagger UI** page for easy API exploration and testing (enabled in development mode).
-   **Environment-based Configuration**: Manages separate configurations for `development` and `production` environments.

## 🛠️ Technology Stack

-   **Language**: **TypeScript**
-   **Backend**: Node.js, Express.js
-   **Database**: PostgreSQL
-   **ORM**: [**Prisma**](https://www.prisma.io/)
-   **Authentication**: `jsonwebtoken`, `bcryptjs`
-   **API Documentation**: `swagger-ui-express`, `swagger-jsdoc`
-   **Logging**: `winston`, `morgan`
-   **Internationalization**: `i18n-node`

## Prerequisites

Before you begin, ensure you have the following installed on your local machine:
-   [Node.js](https://nodejs.org/) (v18.x or later recommended)
-   [npm](https://www.npmjs.com/) (or your preferred package manager)
-   A running [PostgreSQL](https://www.postgresql.org/) instance
-   [Git](https://git-scm.com/)

## ⚙️ Installation & Setup

Follow these steps to get your development environment set up and running.

**1. Clone the Repository**
```bash
git clone https://github.com/hiai-phuhoafood/phf-api.git
cd phf-api
```

**2. Configure Environment Variables**
Create a `.env` file in the project root by copying the example file.
```bash
# This command is for Mac/Linux/Git Bash. For Windows CMD, use 'copy .env.example .env'
cp .env.example .env
```
Now, open the newly created `.env` file and fill in your database credentials and other secrets.

**`.env` File Example:**
```ini
# Server Configuration
PORT=3001

# PostgreSQL Database Configuration for Prisma
# Example: postgresql://postgres:mysecretpassword@localhost:5432/phf
DATABASE_URL="postgresql://YOUR_USER:YOUR_PASSWORD@YOUR_HOST:5432/YOUR_DATABASE"

# JWT Security Configuration
JWT_SECRET="YOUR_ULTRA_SECRET_KEY_THAT_IS_VERY_LONG_AND_RANDOM"
JWT_EXPIRES_IN="1h"

# CORS Configuration
# For single origin: CORS_ORIGIN=http://localhost:3000
# For multiple origins: CORS_ORIGIN=http://localhost:3000,http://localhost:3001,https://yourdomain.com
CORS_ORIGIN="http://localhost:3000,http://127.0.0.1:3000"
```

**CORS Configuration:**
The API supports CORS (Cross-Origin Resource Sharing) to allow frontend applications to make requests. You can configure allowed origins in your `.env` file:

- **Single origin**: `CORS_ORIGIN=http://localhost:3000`
- **Multiple origins**: `CORS_ORIGIN=http://localhost:3000,http://localhost:3001,https://yourdomain.com`

If no `CORS_ORIGIN` is specified, the following origins are allowed in development:
- `http://localhost:3000`
- `http://127.0.0.1:3000`
- `http://localhost:3001`
- `http://127.0.0.1:3001`

**Note**: Make sure your frontend application is running on one of the allowed origins, or add your frontend's URL to the `CORS_ORIGIN` environment variable.

**3. Install Dependencies**
This command will install all necessary packages. The `postinstall` script will also automatically run `prisma generate` to create your type-safe Prisma Client.
```bash
npm install
```

**4. Run Database Migrations**
This is the final setup step. This command reads your `prisma/schema.prisma` file, connects to your database, and runs the necessary SQL to create your tables and columns.
```bash
npx prisma migrate dev
```
Your application is now ready to run!

---

## 🏃 Running the Application

### Development Mode
Uses `ts-node-dev` for fast, automatic server restarts on file changes. It also enables the Swagger UI documentation.
```bash
npm run dev
```
The server will start on the port specified in your `.env` file (e.g., `http://localhost:3001`).

### Production Mode
For production, the application is first compiled into optimized JavaScript, then run. This is faster and more efficient.
```bash
npm start
```
This command automatically runs `npm run build` and then `node dist/server.js`.

---

## 🗄️ Working with the Database (Prisma Workflow)

This project uses Prisma as the single source of truth for the database schema.

### Modifying the Schema
To make a database change (e.g., adding a `role` column to the `User` table):

1.  **Edit the schema:** Open `prisma/schema.prisma` and add your field.
    ```prisma
    model User {
      // ... other fields
      role String @default("user") // <-- Add the new field
    }
    ```
2.  **Create a new migration:** Run the `migrate dev` command and give your migration a descriptive name. Prisma will generate the SQL migration file for you.
    ```bash
    npx prisma migrate dev --name add-user-role
    ```

### Prisma Studio (Visual Database Editor)
Prisma includes a web-based GUI to view and edit your data, which is incredibly useful for debugging.
```bash
npx prisma studio
```
Then open `http://localhost:5555` in your browser.

---

## 📚 API Documentation & Testing

Interactive API documentation is available when running in **development mode**. Navigate to the following URL in your browser:

**`http://localhost:3001/api-docs`**

You can view all endpoints and test them directly from this interface, including authorizing with a JWT token to access protected routes.

## 🌍 Internationalization (i18n)

API responses are translated based on the client's request. This is determined in two ways (in order of priority):

1.  **Query Parameter**: `?lang=<locale>` (e.g., `?lang=vi`)
2.  **`Accept-Language` Header**: Standard HTTP header (e.g., `Accept-Language: zh-CN`)

### Supported Languages
| Code | Language |
| :--- | :--------- |
| `en` | English (Default) |
| `zh` | Chinese |
| `vi` | Vietnamese |

### Example Request (Vietnamese)
```bash
curl -X GET http://localhost:3001/api/v1/users/some-id \
     -H "Authorization: Bearer <your_token>" \
     -H "Accept-Language: vi"
```

## 📜 Available Scripts

-   `npm run dev`: Starts the application in development mode with hot-reloading.
-   `npm start`: Builds and starts the application for production.
-   `npm run build`: Compiles the TypeScript source code into JavaScript in the `/dist` directory.
-   `npm run clean`: Removes the `/dist` directory.