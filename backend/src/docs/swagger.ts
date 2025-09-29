import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Datawagon API',
      version: '1.0.0',
      description: 'API documentation for Datawagon hosting platform',
      contact: {
        name: 'Datawagon Support',
        email: 'support@datawagon.com',
        url: 'https://datawagon.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: process.env.API_BASE_URL || 'http://localhost:3001',
        description: 'Development server'
      },
      {
        url: 'https://api.datawagon.com',
        description: 'Production server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        },
        apiKeyAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'X-API-Key'
        }
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            email: { type: 'string', format: 'email', example: 'user@example.com' },
            first_name: { type: 'string', example: 'John' },
            last_name: { type: 'string', example: 'Doe' },
            company: { type: 'string', example: 'Acme Corp' },
            phone: { type: 'string', example: '+1234567890' },
            role: { type: 'string', enum: ['user', 'reseller', 'admin'], example: 'user' },
            status: { type: 'string', enum: ['active', 'inactive', 'suspended'], example: 'active' },
            balance: { type: 'string', example: '100.00' },
            created_at: { type: 'string', format: 'date-time' },
            last_login_at: { type: 'string', format: 'date-time' }
          }
        },
        Service: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            user_id: { type: 'integer', example: 1 },
            name: { type: 'string', example: 'My VPS Server' },
            type: { type: 'string', enum: ['vps', 'dedicated', 'shared_hosting', 'domain', 'ssl'], example: 'vps' },
            status: { type: 'string', enum: ['active', 'suspended', 'cancelled', 'pending'], example: 'active' },
            plan: { type: 'string', example: 'VPS-1GB' },
            price: { type: 'string', example: '9.99' },
            billing_cycle: { type: 'string', enum: ['monthly', 'quarterly', 'semi_annually', 'annually'], example: 'monthly' },
            next_due_date: { type: 'string', format: 'date-time' },
            created_at: { type: 'string', format: 'date-time' }
          }
        },
        VPS: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            service_id: { type: 'integer', example: 1 },
            hostname: { type: 'string', example: 'vps-1.datawagon.com' },
            primary_ip: { type: 'string', example: '192.168.1.100' },
            secondary_ip: { type: 'string', example: '192.168.1.101' },
            os: { type: 'string', example: 'Ubuntu 22.04' },
            cpu_cores: { type: 'integer', example: 2 },
            ram_mb: { type: 'integer', example: 2048 },
            disk_gb: { type: 'integer', example: 50 },
            bandwidth_gb: { type: 'integer', example: 1000 },
            datacenter: { type: 'string', example: 'US-East' },
            power_status: { type: 'string', enum: ['running', 'stopped', 'suspended', 'maintenance'], example: 'running' },
            backup_enabled: { type: 'boolean', example: true },
            created_at: { type: 'string', format: 'date-time' }
          }
        },
        Order: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            user_id: { type: 'integer', example: 1 },
            order_number: { type: 'string', example: 'DW12345678901' },
            status: { type: 'string', enum: ['pending', 'processing', 'completed', 'cancelled', 'failed'], example: 'pending' },
            total_amount: { type: 'string', example: '29.99' },
            currency: { type: 'string', example: 'USD' },
            payment_method: { type: 'string', example: 'credit_card' },
            payment_status: { type: 'string', enum: ['pending', 'paid', 'failed', 'refunded'], example: 'pending' },
            items: { type: 'array', items: { $ref: '#/components/schemas/OrderItem' } },
            created_at: { type: 'string', format: 'date-time' }
          }
        },
        OrderItem: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['vps', 'dedicated', 'shared_hosting', 'domain', 'ssl'], example: 'vps' },
            name: { type: 'string', example: 'VPS Basic Plan' },
            plan: { type: 'string', example: 'VPS-1GB' },
            quantity: { type: 'integer', example: 1 },
            price: { type: 'number', example: 9.99 },
            billing_cycle: { type: 'string', enum: ['monthly', 'quarterly', 'semi_annually', 'annually'], example: 'monthly' }
          }
        },
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            error: { type: 'string', example: 'Error message' },
            code: { type: 'string', example: 'ERROR_CODE' },
            details: { type: 'object' }
          }
        },
        Success: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string', example: 'Operation successful' },
            data: { type: 'object' }
          }
        },
        PaginatedResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            data: { type: 'array', items: {} },
            pagination: {
              type: 'object',
              properties: {
                page: { type: 'integer', example: 1 },
                limit: { type: 'integer', example: 20 },
                total: { type: 'integer', example: 100 },
                pages: { type: 'integer', example: 5 }
              }
            }
          }
        }
      },
      responses: {
        UnauthorizedError: {
          description: 'Authentication information is missing or invalid',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Error' }
            }
          }
        },
        ForbiddenError: {
          description: 'Access forbidden - insufficient permissions',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Error' }
            }
          }
        },
        NotFoundError: {
          description: 'Resource not found',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Error' }
            }
          }
        },
        ValidationError: {
          description: 'Validation error',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Error' }
            }
          }
        },
        RateLimitError: {
          description: 'Rate limit exceeded',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Error' }
            }
          }
        }
      }
    },
    security: [
      { bearerAuth: [] },
      { apiKeyAuth: [] }
    ],
    tags: [
      {
        name: 'Authentication',
        description: 'User authentication and authorization'
      },
      {
        name: 'Users',
        description: 'User management operations'
      },
      {
        name: 'Services',
        description: 'Service management operations'
      },
      {
        name: 'VPS',
        description: 'VPS management operations'
      },
      {
        name: 'Billing',
        description: 'Billing and order management'
      },
      {
        name: 'Admin',
        description: 'Administrative operations'
      }
    ]
  },
  apis: [
    './src/routes/*.ts',
    './src/server.ts'
  ]
};

export const specs = swaggerJsdoc(options);

export const swaggerOptions = {
  explorer: true,
  customCss: `
    .swagger-ui .topbar { display: none }
    .swagger-ui .info { margin: 50px 0 }
    .swagger-ui .info .title { color: #3b82f6 }
  `,
  customSiteTitle: 'Datawagon API Documentation',
  customfavIcon: '/favicon.ico'
};

export { swaggerUi };

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Health check endpoint
 *     description: Returns the health status of the API
 *     tags: [System]
 *     responses:
 *       200:
 *         description: API is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: API is healthy
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                 uptime:
 *                   type: number
 *                   example: 3600.123
 *                 database:
 *                   type: object
 *                   properties:
 *                     status:
 *                       type: string
 *                       example: connected
 */

/**
 * @swagger
 * components:
 *   examples:
 *     UserRegistration:
 *       summary: User registration example
 *       value:
 *         email: "user@example.com"
 *         password: "SecurePassword123!"
 *         first_name: "John"
 *         last_name: "Doe"
 *         company: "Acme Corp"
 *         phone: "+1234567890"
 *     
 *     UserLogin:
 *       summary: User login example
 *       value:
 *         email: "user@example.com"
 *         password: "SecurePassword123!"
 *     
 *     VPSOrder:
 *       summary: VPS order example
 *       value:
 *         items:
 *           - type: "vps"
 *             name: "VPS Basic Plan"
 *             plan: "VPS-1GB"
 *             quantity: 1
 *             price: 9.99
 *             billing_cycle: "monthly"
 *             config:
 *               os: "Ubuntu 22.04"
 *               cpu_cores: 1
 *               ram_mb: 1024
 *               disk_gb: 25
 *               datacenter: "US-East"
 *         billing_address:
 *           first_name: "John"
 *           last_name: "Doe"
 *           address_line_1: "123 Main St"
 *           city: "New York"
 *           state: "NY"
 *           postal_code: "10001"
 *           country: "US"
 *         payment_method: "credit_card"
 */