# DataWagon Integration

This project integrates with the DataWagon API to provide VPS management capabilities for both admin and user dashboards.

## Setup

### Environment Variables

Create a `.env.local` file with the following variables:

```env
# DataWagon API Configuration
DATAWAGON_API_KEY=your_datawagon_api_key_here
DATAWAGON_BASE_URL=https://api.datawagon.com

# JWT Authentication
JWT_SECRET=your_super_secure_jwt_secret_here

# Development Authentication (only for development mode)
DEV_ADMIN_PASSWORD=your_secure_admin_password
DEV_USER_PASSWORD=your_secure_user_password
```

### Required Environment Variables

- `JWT_SECRET`: Required for JWT token generation and verification
- `DATAWAGON_API_KEY`: Your DataWagon API key
- `DEV_ADMIN_PASSWORD`: Development admin password (development only)
- `DEV_USER_PASSWORD`: Development user password (development only)

## Authentication

The application uses JWT-based authentication with role-based access control:

- **Admin Role**: Can access admin panel and all VPS management functions
- **User Role**: Can access user dashboard and manage their own VPS instances

### Development Users

For development, two users are available:
- Admin: `admin@example.com` (password from `DEV_ADMIN_PASSWORD`)
- User: `user@example.com` (password from `DEV_USER_PASSWORD`)

### Login Endpoint

POST `/api/auth/login`
```json
{
  "email": "admin@example.com",
  "password": "your_password"
}
```

Response:
```json
{
  "success": true,
  "token": "jwt_token_here",
  "user": {
    "userId": 1,
    "role": "admin",
    "email": "admin@example.com"
  }
}
```

## API Endpoints

### Admin Endpoints

All admin endpoints require a valid JWT token with admin role in the Authorization header:
```
Authorization: Bearer <jwt_token>
```

- `GET /api/datawagon/admin?action=stats` - Get admin statistics
- `GET /api/datawagon/admin?action=vps` - Get all VPS instances
- `GET /api/datawagon/admin?action=users` - Get all users
- `POST /api/datawagon/admin` - Perform VPS actions (start, stop, restart, rebuild, change hostname)

### User Dashboard Endpoints

All user endpoints require a valid JWT token with user role in the Authorization header:
```
Authorization: Bearer <jwt_token>
```

- `GET /api/datawagon/dashboard?action=user` - Get current user info
- `GET /api/datawagon/dashboard?action=vps` - Get user's VPS instances
- `GET /api/datawagon/dashboard?action=stats` - Get user statistics (admin only)
- `POST /api/datawagon/dashboard` - Perform VPS actions on owned VPS instances

## Security Features

1. **JWT Authentication**: Secure token-based authentication
2. **Role-based Access Control**: Admin and user roles with different permissions
3. **VPS Ownership Validation**: Users can only manage their own VPS instances
4. **Password Hashing**: Development passwords are hashed using bcrypt
5. **Environment Variable Validation**: Required environment variables are validated

## DataWagon Service

The `DataWagonService` class provides:

- User management functions
- VPS management and control operations
- Billing information retrieval
- Caching for improved performance
- Error handling and validation

## Performance Optimizations

1. **Concurrent API Calls**: VPS details are fetched concurrently using `Promise.all()`
2. **Caching**: VPS data is cached for 5 minutes to reduce API calls
3. **N+1 Query Prevention**: Bulk operations instead of individual calls

## Error Handling

All API endpoints return consistent error responses:
```json
{
  "success": false,
  "error": "Error message"
}
```

## Development vs Production

- **Development**: Uses mock users with hashed passwords
- **Production**: Requires proper database integration and user management
- **Environment Variables**: Different requirements for development and production

## Next Steps

1. Implement proper database integration for user management
2. Add user registration and password reset functionality
3. Implement proper session management
4. Add audit logging for admin actions
5. Implement rate limiting for API endpoints