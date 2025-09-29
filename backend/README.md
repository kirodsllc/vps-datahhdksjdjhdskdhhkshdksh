# Datawagon Backend API

A comprehensive VPS hosting management API built with Node.js, TypeScript, and MariaDB/MySQL.

## Features

- **Authentication & Authorization**: JWT-based authentication with role-based access control
- **User Management**: User registration, profile management, and admin controls
- **VPS Management**: Create, manage, and monitor VPS instances
- **Service Management**: Handle hosting services, billing cycles, and renewals
- **Billing System**: Order processing, payment handling, and invoice generation
- **API Documentation**: Comprehensive Swagger/OpenAPI documentation
- **Rate Limiting**: Configurable rate limiting for different endpoints
- **Logging**: Structured logging with Winston
- **Database Migrations**: Knex.js migrations for database schema management

## Prerequisites

Before running this application, make sure you have:

- **Node.js** (v16 or higher)
- **npm** or **yarn**
- **MariaDB** or **MySQL** (v8.0 or higher)

## Installation

1. **Clone the repository** (if not already done)
2. **Navigate to the backend directory**:
   ```bash
   cd backend
   ```

3. **Install dependencies**:
   ```bash
   npm install
   ```

4. **Set up environment variables**:
   - Copy `.env.example` to `.env` (or use the existing `.env` file)
   - Update the database credentials and other configuration values

## Database Setup

1. **Install MariaDB or MySQL**:
   - **Windows**: Download from [MariaDB](https://mariadb.org/download/) or [MySQL](https://dev.mysql.com/downloads/mysql/)
   - **macOS**: `brew install mariadb` or `brew install mysql`
   - **Linux**: `sudo apt-get install mariadb-server` or `sudo apt-get install mysql-server`

2. **Start the database service**:
   - **Windows**: Start the service from Services panel or command line
   - **macOS/Linux**: `sudo systemctl start mariadb` or `sudo systemctl start mysql`

3. **Create the database**:
   ```sql
   CREATE DATABASE datawagon_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

4. **Run migrations**:
   ```bash
   npm run migrate
   ```

5. **Seed the database** (optional):
   ```bash
   npm run seed
   ```

## Running the Application

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm run build
npm start
```

## API Documentation

Once the server is running, you can access the API documentation at:
- **Swagger UI**: `http://localhost:5000/api-docs`

## Available Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build the TypeScript code
- `npm start` - Start production server
- `npm run migrate` - Run database migrations
- `npm run migrate:rollback` - Rollback last migration
- `npm run seed` - Run database seeds
- `npm test` - Run tests (if configured)

## Project Structure

```
src/
├── config/          # Configuration files
├── controllers/     # Route controllers (if needed)
├── docs/           # API documentation
├── middleware/     # Express middleware
├── migrations/     # Database migrations
├── models/         # Database models
├── routes/         # API routes
├── seeds/          # Database seeds
├── utils/          # Utility functions
└── server.ts       # Main server file
```

## Environment Variables

Key environment variables in `.env`:

```env
# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=datawagon_db

# JWT
JWT_SECRET=your-jwt-secret
JWT_REFRESH_SECRET=your-refresh-secret

# Server
PORT=5000
NODE_ENV=development
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh JWT token
- `POST /api/auth/logout` - User logout

### Users
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile
- `POST /api/users/change-password` - Change password

### VPS Management
- `GET /api/vps` - List user VPS instances
- `GET /api/vps/:id` - Get VPS details
- `POST /api/vps/:id/power` - Control VPS power state
- `POST /api/vps/:id/rebuild` - Rebuild VPS

### Services
- `GET /api/services` - List user services
- `GET /api/services/:id` - Get service details
- `POST /api/services/:id/cancel` - Cancel service

### Billing
- `GET /api/billing/orders` - List user orders
- `POST /api/billing/orders` - Create new order
- `POST /api/billing/orders/:id/pay` - Process payment

## Default Admin User

After running the seeds, you can login with:
- **Email**: `admin@datawagon.com`
- **Password**: `Admin123!`

## Troubleshooting

### Database Connection Issues

1. **Check if MariaDB/MySQL is running**:
   ```bash
   # Windows
   net start mariadb
   # or
   net start mysql80

   # Linux/macOS
   sudo systemctl status mariadb
   # or
   sudo systemctl status mysql
   ```

2. **Verify database credentials** in `.env` file

3. **Check if the database exists**:
   ```sql
   SHOW DATABASES;
   ```

### Authentication Plugin Error

If you encounter `auth_gssapi_client` errors, the knexfile.ts has been configured to handle this. Make sure your MariaDB/MySQL user is configured properly:

```sql
ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY 'your_password';
FLUSH PRIVILEGES;
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.