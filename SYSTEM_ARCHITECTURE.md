# System Architecture & Logic Flow Documentation

## Overview
This document describes the complete system architecture and logic flow for the VPS Admin Panel application, detailing how the API, Database, and Frontend components interact with each other.

## 🏗️ System Components

### 1. **DataWagon API (External Backbone)**
- **Purpose**: Primary data source and external service provider
- **Role**: Handles VPS management, user operations, billing, and service provisioning
- **Location**: External service (DataWagon)
- **Authentication**: API Key based authentication

### 2. **Internal API Layer** 
- **Purpose**: Bridge between Frontend and Database/External APIs
- **Location**: `/app/api/` directory
- **Role**: Data processing, validation, authentication, and routing

### 3. **Database (Storage & Memory)**
- **Purpose**: Local data storage and caching
- **Type**: MySQL database
- **Role**: Store user data, logs, cached API responses, and application state

### 4. **Frontend UI**
- **Admin Panel**: `/app/admin/page.tsx`
- **User Dashboard**: `/app/dashboard/page.tsx`
- **Role**: Display data and handle user interactions

## 🔄 Data Flow Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Admin Panel   │◄──►│  Internal API   │◄──►│    Database     │◄──►│ DataWagon API   │
│   (Frontend)    │    │     Layer       │    │   (Storage)     │    │  (External)     │
└─────────────────┘    └─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 📊 Detailed Logic Flow

### **Phase 1: Data Fetching (Admin Dashboard Load)**

#### Step 1: Admin Panel Initialization
```
Admin Panel → Internal API → Database → DataWagon API
```

**Process:**
1. **Admin Panel** requests data on page load
2. **Internal API** (`/api/admin/*`) receives request
3. **API Layer** checks local **Database** for cached data
4. If data is stale/missing, **API Layer** fetches from **DataWagon API**
5. **Database** stores/updates the fetched data
6. **Internal API** returns processed data to **Admin Panel**
7. **Admin Panel** displays data to admin user

#### API Endpoints Involved:
- `GET /api/admin/vps` - Fetch VPS services
- `GET /api/admin/users` - Fetch user data
- `GET /api/admin/invoices` - Fetch billing information
- `GET /api/admin/stats` - Fetch statistics
- `GET /api/admin/vps-users` - Fetch VPS-user mappings

### **Phase 2: Admin Actions (User Interactions)**

#### Step 2: Admin Performs Actions
```
Admin Action → Internal API → Database/DataWagon API → Response → UI Update
```

**Process:**
1. **Admin** clicks on function/button (Create User, Manage VPS, etc.)
2. **Frontend** sends API request with action data
3. **Internal API** validates request and admin permissions
4. **API Layer** performs action:
   - **Database operations** (CREATE, UPDATE, DELETE)
   - **DataWagon API calls** (for VPS management)
5. **Database** stores action logs and updated data
6. **Internal API** returns success/error response
7. **Admin Panel** updates UI and shows feedback

#### Action Examples:
- **Create User**: `POST /api/admin/users`
- **VPS Management**: `POST /api/admin/vps/actions`
- **Password Sync**: `POST /api/admin/sync-password`

### **Phase 3: Data Storage & Persistence**

#### Step 3: Database Operations
```
API Request → Validation → Database Transaction → Response
```

**Database Tables:**
- `users` - User accounts, passwords, profiles
- `vps` - VPS instances and configurations
- `invoices` - Billing and payment records
- `logs` - System and user activity logs
- `api_cache` - Cached DataWagon API responses

## 🔐 Security & Authentication Flow

### Admin Authentication
```
Admin Login → Credentials Check → JWT Token → Session Management
```

1. **Admin** enters credentials
2. **Internal API** validates against database
3. **JWT Token** generated for session
4. **All API requests** include authentication token
5. **Database** logs all admin activities

### API Security
```
Request → Auth Check → Permission Validation → Action Execution
```

## 📋 Detailed Component Breakdown

### **1. DataWagon API Integration**

**Purpose**: External service backbone
**Functions**:
- VPS provisioning and management
- User account operations
- Billing and invoicing
- Service monitoring

**Implementation**:
```typescript
// lib/datawagon-api.ts
class DataWagonService {
  async getVPSServices()
  async createVPS()
  async manageVPS()
  async getUserData()
  async getBillingInfo()
}
```

### **2. Internal API Layer**

**Purpose**: Business logic and data processing
**Location**: `/app/api/admin/`

**Key Endpoints**:
- **Users Management**: `/api/admin/users`
- **VPS Operations**: `/api/admin/vps`
- **Billing**: `/api/admin/invoices`
- **Statistics**: `/api/admin/stats`
- **Authentication**: `/api/admin/auth`

**Implementation Pattern**:
```typescript
export async function GET(request: NextRequest) {
  // 1. Authentication check
  // 2. Database query
  // 3. DataWagon API call (if needed)
  // 4. Data processing
  // 5. Response formatting
}

export async function POST(request: NextRequest) {
  // 1. Authentication & validation
  // 2. Business logic execution
  // 3. Database operations
  // 4. External API calls
  // 5. Response with results
}
```

### **3. Database Layer**

**Purpose**: Data persistence and caching
**Technology**: MySQL with Knex.js ORM

**Key Operations**:
- **User Management**: Store user accounts, passwords, profiles
- **VPS Data**: Cache VPS information and configurations
- **Billing Records**: Store invoices and payment history
- **Activity Logs**: Track all system activities
- **API Caching**: Cache external API responses

**Database Schema**:
```sql
-- Users table
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  email VARCHAR(255) UNIQUE,
  password VARCHAR(255),
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  role ENUM('admin', 'user', 'reseller'),
  status ENUM('active', 'inactive', 'suspended'),
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);

-- VPS table
CREATE TABLE vps (
  id INT PRIMARY KEY AUTO_INCREMENT,
  hostname VARCHAR(255),
  main_ip VARCHAR(45),
  os VARCHAR(100),
  cpu_cores INT,
  ram_mb INT,
  disk_gb INT,
  power_status VARCHAR(50),
  datacenter VARCHAR(100),
  created_at TIMESTAMP
);

-- Invoices table
CREATE TABLE invoices (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT,
  invoice_number VARCHAR(100),
  total_amount DECIMAL(10,2),
  status ENUM('paid', 'pending', 'overdue'),
  due_date DATE,
  created_at TIMESTAMP
);
```

### **4. Frontend UI Components**

**Admin Panel** (`/app/admin/page.tsx`):
- Dashboard overview
- User management interface
- VPS management controls
- Billing and invoices view
- System statistics

**User Dashboard** (`/app/dashboard/page.tsx`):
- Personal VPS management
- Billing information
- Account settings

## 🔄 Complete Workflow Examples

### **Example 1: Admin Creates New User**

1. **Admin Panel**: Admin fills user creation form
2. **Frontend**: Validates form data
3. **API Call**: `POST /api/admin/users` with user data
4. **Internal API**: 
   - Validates admin permissions
   - Checks for duplicate email
   - Hashes password
   - Generates API key
5. **Database**: Inserts new user record
6. **Response**: Returns success with user details
7. **Frontend**: Shows success message and refreshes user list
8. **Logging**: Records admin action in database

### **Example 2: Admin Views VPS Statistics**

1. **Admin Panel**: Loads dashboard page
2. **API Call**: `GET /api/admin/stats`
3. **Internal API**:
   - Checks database for cached stats
   - If stale, calls DataWagon API
   - Processes and aggregates data
4. **Database**: Updates cached statistics
5. **Response**: Returns formatted statistics
6. **Frontend**: Displays charts and metrics
7. **Auto-refresh**: Periodically updates data

### **Example 3: Admin Manages VPS Instance**

1. **Admin Panel**: Admin clicks VPS action button
2. **API Call**: `POST /api/admin/vps/actions` with action type
3. **Internal API**:
   - Validates admin permissions
   - Calls DataWagon API for VPS operation
   - Updates local VPS status
4. **Database**: Logs action and updates VPS record
5. **DataWagon API**: Executes VPS operation
6. **Response**: Returns operation result
7. **Frontend**: Updates VPS status display
8. **Notification**: Shows success/error message

## 🛠️ Implementation Guidelines

### **API Development Standards**
- Always validate input data
- Implement proper error handling
- Use consistent response formats
- Log all operations
- Implement rate limiting
- Cache frequently accessed data

### **Database Best Practices**
- Use transactions for multi-table operations
- Implement proper indexing
- Regular backup procedures
- Monitor query performance
- Implement connection pooling

### **Frontend Standards**
- Implement loading states
- Handle errors gracefully
- Provide user feedback
- Implement proper validation
- Use consistent UI patterns

## 🔍 Monitoring & Logging

### **System Monitoring**
- API response times
- Database query performance
- External API availability
- Error rates and patterns
- User activity tracking

### **Logging Strategy**
- **Admin Actions**: All admin operations logged
- **API Calls**: Request/response logging
- **Database Operations**: Query logging
- **Errors**: Comprehensive error tracking
- **Security Events**: Authentication and authorization logs

## 🚀 Scalability Considerations

### **Performance Optimization**
- API response caching
- Database query optimization
- Lazy loading for large datasets
- Pagination for data tables
- Background job processing

### **Future Enhancements**
- Real-time notifications
- Advanced analytics
- Multi-tenant support
- API versioning
- Microservices architecture

---

## 🔧 Detailed Function Roadmaps & Examples

### **Function 1: Password Reset Process**

#### **Scenario**: User requests password reset for their VPS account

**Complete Flow:**
```
User Request → Frontend → Internal API → Database → DataWagon API → VPS Server → Database → Response
```

**Step-by-Step Process:**

1. **User Action**: User clicks "Reset Password" button in admin panel
2. **Frontend Validation**: 
   - Validates user permissions
   - Shows password input form
   - Validates new password strength
3. **API Call**: `POST /api/admin/sync-password`
   ```json
   {
     "vpsId": 123,
     "userId": 456,
     "newPassword": "NewSecurePass123!"
   }
   ```
4. **Internal API Processing**:
   - Authenticates admin user
   - Validates VPS ownership
   - Hashes new password for local storage
5. **Database Operations**:
   - Updates user password in `users` table
   - Logs password change in `activity_logs` table
   - Stores VPS-user relationship in `vps_users` table
6. **DataWagon API Call**:
   - Calls DataWagon API: `PUT /vps/{vpsId}/password`
   - Sends encrypted password to DataWagon
7. **DataWagon Processing**:
   - Validates API credentials
   - Connects to actual VPS server
   - Updates system password on VPS
   - Returns success/failure status
8. **Database Update**:
   - Records API response in `api_logs` table
   - Updates VPS status in `vps` table
   - Stores password change timestamp
9. **Response to Frontend**:
   - Returns success message with timestamp
   - Frontend shows "Password updated successfully"
   - Refreshes VPS status display

**Database Tables Involved:**
```sql
-- Password stored locally
UPDATE users SET password = 'hashed_password', updated_at = NOW() WHERE id = 456;

-- Log the action
INSERT INTO activity_logs (user_id, action, details, timestamp) 
VALUES (456, 'password_reset', 'VPS password updated', NOW());

-- Update VPS record
UPDATE vps SET last_password_change = NOW() WHERE id = 123;
```

---

### **Function 2: Create New VPS Instance**

#### **Scenario**: Admin creates new VPS for a user

**Complete Flow:**
```
Admin Action → Form Validation → Internal API → Database Check → DataWagon API → VPS Provisioning → Database Storage → User Notification
```

**Step-by-Step Process:**

1. **Admin Action**: Admin fills VPS creation form
   - Selects user from dropdown
   - Chooses VPS plan (CPU, RAM, Storage)
   - Selects operating system
   - Picks datacenter location

2. **Frontend Processing**:
   - Validates all required fields
   - Checks user permissions
   - Shows loading spinner

3. **API Call**: `POST /api/admin/vps`
   ```json
   {
     "userId": 789,
     "plan": "premium",
     "os": "ubuntu-22.04",
     "datacenter": "us-east-1",
     "hostname": "user-vps-001"
   }
   ```

4. **Internal API Validation**:
   - Verifies admin permissions
   - Checks user exists in database
   - Validates plan availability
   - Calculates pricing

5. **Database Pre-Check**:
   ```sql
   -- Check user exists and is active
   SELECT * FROM users WHERE id = 789 AND status = 'active';
   
   -- Check user's current VPS count
   SELECT COUNT(*) FROM vps WHERE user_id = 789;
   ```

6. **DataWagon API Call**:
   - Endpoint: `POST /vps/create`
   - Payload includes all VPS specifications
   - DataWagon validates and queues VPS creation

7. **VPS Provisioning** (DataWagon Side):
   - Allocates server resources
   - Installs selected operating system
   - Configures network settings
   - Sets up initial user account
   - Generates SSH keys

8. **Database Storage**:
   ```sql
   -- Create VPS record
   INSERT INTO vps (user_id, hostname, main_ip, os, cpu_cores, ram_mb, disk_gb, 
                    datacenter, status, created_at) 
   VALUES (789, 'user-vps-001', '192.168.1.100', 'ubuntu-22.04', 4, 8192, 100, 
           'us-east-1', 'provisioning', NOW());
   
   -- Create billing record
   INSERT INTO invoices (user_id, amount, description, status, due_date) 
   VALUES (789, 29.99, 'VPS Premium Plan - Monthly', 'pending', DATE_ADD(NOW(), INTERVAL 30 DAY));
   
   -- Log admin action
   INSERT INTO activity_logs (admin_id, action, target_user_id, details) 
   VALUES (1, 'vps_created', 789, 'Premium VPS created in us-east-1');
   ```

9. **Response & Notification**:
   - Frontend shows "VPS creation initiated"
   - Email sent to user with VPS details
   - Admin panel updates VPS list
   - Real-time status updates via WebSocket

---

### **Function 3: User Login & Authentication**

#### **Scenario**: User logs into their dashboard

**Complete Flow:**
```
Login Form → Credential Validation → Database Check → JWT Generation → Session Creation → Dashboard Load
```

**Step-by-Step Process:**

1. **User Input**: User enters email and password
2. **Frontend Validation**:
   - Checks email format
   - Validates password length
   - Shows loading state

3. **API Call**: `POST /api/auth/login`
   ```json
   {
     "email": "user@example.com",
     "password": "userPassword123"
   }
   ```

4. **Internal API Processing**:
   - Receives login request
   - Validates input format
   - Rate limiting check

5. **Database Authentication**:
   ```sql
   -- Find user by email
   SELECT id, email, password, role, status, last_login_at 
   FROM users 
   WHERE email = 'user@example.com' AND status = 'active';
   ```

6. **Password Verification**:
   - Compares hashed password with stored hash
   - Uses bcrypt for secure comparison
   - Logs failed attempts

7. **JWT Token Generation**:
   ```javascript
   const token = jwt.sign({
     userId: user.id,
     email: user.email,
     role: user.role
   }, JWT_SECRET, { expiresIn: '24h' });
   ```

8. **Database Session Update**:
   ```sql
   -- Update last login
   UPDATE users SET last_login_at = NOW() WHERE id = user.id;
   
   -- Log successful login
   INSERT INTO activity_logs (user_id, action, ip_address, user_agent) 
   VALUES (user.id, 'login_success', '192.168.1.50', 'Mozilla/5.0...');
   ```

9. **Response to Frontend**:
   - Returns JWT token
   - Includes user profile data
   - Frontend stores token in localStorage
   - Redirects to dashboard

---

### **Function 4: VPS Monitoring & Status Updates**

#### **Scenario**: System monitors VPS performance and updates status

**Complete Flow:**
```
Scheduled Job → DataWagon API → Performance Data → Database Update → Real-time UI Update
```

**Step-by-Step Process:**

1. **Scheduled Monitoring**: Cron job runs every 5 minutes
2. **API Call to DataWagon**: `GET /vps/monitoring`
3. **DataWagon Response**:
   ```json
   {
     "vps_id": 123,
     "cpu_usage": 45.2,
     "ram_usage": 68.7,
     "disk_usage": 32.1,
     "network_in": 1024,
     "network_out": 2048,
     "status": "running",
     "uptime": 86400
   }
   ```

4. **Database Update**:
   ```sql
   -- Update VPS metrics
   UPDATE vps SET 
     cpu_usage = 45.2,
     ram_usage = 68.7,
     disk_usage = 32.1,
     status = 'running',
     last_monitored = NOW()
   WHERE id = 123;
   
   -- Store historical data
   INSERT INTO vps_metrics (vps_id, cpu_usage, ram_usage, disk_usage, timestamp)
   VALUES (123, 45.2, 68.7, 32.1, NOW());
   ```

5. **Real-time Update**: WebSocket pushes data to connected admin panels
6. **Alert System**: Checks thresholds and sends notifications if needed

---

### **Function 5: Billing & Invoice Generation**

#### **Scenario**: Monthly billing cycle generates invoices

**Complete Flow:**
```
Billing Cron Job → User VPS Query → Usage Calculation → Invoice Creation → Database Storage → Email Notification
```

**Step-by-Step Process:**

1. **Monthly Trigger**: Automated job runs on 1st of each month
2. **User Query**:
   ```sql
   -- Get all active users with VPS
   SELECT u.id, u.email, u.first_name, u.last_name, 
          COUNT(v.id) as vps_count, SUM(v.monthly_cost) as total_cost
   FROM users u
   JOIN vps v ON u.id = v.user_id
   WHERE u.status = 'active' AND v.status IN ('running', 'stopped')
   GROUP BY u.id;
   ```

3. **DataWagon API Call**: `GET /billing/usage/{userId}`
   - Gets actual usage data
   - Calculates overages
   - Applies discounts

4. **Invoice Generation**:
   ```sql
   -- Create invoice
   INSERT INTO invoices (user_id, invoice_number, total_amount, tax_amount, 
                        description, status, due_date, created_at)
   VALUES (789, 'INV-2024-001', 29.99, 2.70, 'Monthly VPS Services', 
           'pending', DATE_ADD(NOW(), INTERVAL 30 DAY), NOW());
   
   -- Create invoice line items
   INSERT INTO invoice_items (invoice_id, description, quantity, unit_price, total_price)
   VALUES (LAST_INSERT_ID(), 'VPS Premium Plan', 1, 29.99, 29.99);
   ```

5. **Email Notification**: Send invoice PDF to user
6. **Payment Processing**: Integration with payment gateway
7. **Database Update**: Record payment status and method

---

### **Function 6: VPS Backup Management**

#### **Scenario**: Admin initiates VPS backup

**Complete Flow:**
```
Admin Request → Validation → DataWagon API → Backup Process → Storage → Database Record → Notification
```

**Step-by-Step Process:**

1. **Admin Action**: Clicks "Create Backup" for specific VPS
2. **API Call**: `POST /api/admin/vps/{id}/backup`
3. **Validation**:
   - Check admin permissions
   - Verify VPS exists and is accessible
   - Check backup quota limits

4. **DataWagon API Call**: `POST /vps/{id}/backup`
   ```json
   {
     "backup_type": "full",
     "compression": true,
     "retention_days": 30
   }
   ```

5. **Backup Process** (DataWagon Side):
   - Creates snapshot of VPS disk
   - Compresses backup data
   - Stores in secure backup storage
   - Generates backup metadata

6. **Database Recording**:
   ```sql
   -- Record backup
   INSERT INTO vps_backups (vps_id, backup_name, backup_size, backup_type, 
                           storage_location, status, created_at)
   VALUES (123, 'backup-2024-01-15-full', 5368709120, 'full', 
           's3://backups/vps-123/', 'completed', NOW());
   
   -- Update VPS last backup time
   UPDATE vps SET last_backup_at = NOW() WHERE id = 123;
   ```

7. **Notification**: Admin receives confirmation with backup details

---

### **Function 7: Admin Order Approval & Service Activation**

#### **Scenario**: Admin approves user's service order and activates VPS

**Complete Flow:**
```
User Order → Admin Review → Admin Approval → Database Update → DataWagon API → Service Activation → Database Storage → User Notification → User Dashboard Update
```

**Step-by-Step Process:**

1. **User Places Order**: User selects VPS plan and submits order
   ```json
   {
     "userId": 456,
     "planType": "premium",
     "os": "ubuntu-22.04",
     "datacenter": "us-east-1",
     "billingCycle": "monthly",
     "totalAmount": 29.99
   }
   ```

2. **Order Storage**: System stores pending order in database
   ```sql
   -- Create pending order
   INSERT INTO orders (user_id, plan_type, os, datacenter, amount, status, created_at)
   VALUES (456, 'premium', 'ubuntu-22.04', 'us-east-1', 29.99, 'pending_approval', NOW());
   ```

3. **Admin Panel Display**: Order appears in admin panel for review
   - Admin sees order details, user information, payment status
   - Admin can view user history and account standing
   - Order shows "Pending Approval" status

4. **Admin Reviews Order**: Admin clicks "Review Order" button
   - **API Call**: `GET /api/admin/orders/{orderId}`
   - **Database Query**: 
   ```sql
   -- Get order details with user info
   SELECT o.*, u.email, u.first_name, u.last_name, u.status as user_status,
          COUNT(v.id) as existing_vps_count
   FROM orders o
   JOIN users u ON o.user_id = u.id
   LEFT JOIN vps v ON u.id = v.user_id
   WHERE o.id = 123
   GROUP BY o.id;
   ```

5. **Admin Approval Action**: Admin clicks "Approve Order" button
   - **API Call**: `POST /api/admin/orders/{orderId}/approve`
   ```json
   {
     "orderId": 123,
     "adminId": 1,
     "approvalNotes": "User verified, payment confirmed"
   }
   ```

6. **Database Order Update**: System updates order status
   ```sql
   -- Update order status to approved
   UPDATE orders SET 
     status = 'approved',
     approved_by = 1,
     approved_at = NOW(),
     approval_notes = 'User verified, payment confirmed'
   WHERE id = 123;
   
   -- Log admin action
   INSERT INTO activity_logs (admin_id, action, target_order_id, details)
   VALUES (1, 'order_approved', 123, 'Premium VPS order approved for user 456');
   ```

7. **DataWagon API Call**: Database triggers service activation
   - **Endpoint**: `POST /api/datawagon/vps/provision`
   - **Payload**:
   ```json
   {
     "orderId": 123,
     "userId": 456,
     "planType": "premium",
     "specifications": {
       "cpu": 4,
       "ram": 8192,
       "storage": 100,
       "os": "ubuntu-22.04",
       "datacenter": "us-east-1"
     },
     "billingInfo": {
       "cycle": "monthly",
       "amount": 29.99
     }
   }
   ```

8. **DataWagon Processing**: External API provisions VPS
   - Allocates server resources
   - Installs operating system
   - Configures network settings
   - Creates user accounts and SSH keys
   - Sets up monitoring and backups

9. **Service Activation Response**: DataWagon returns success
   ```json
   {
     "success": true,
     "vpsId": "DW-VPS-789",
     "ipAddress": "192.168.1.100",
     "hostname": "user456-vps-001",
     "sshPort": 22,
     "rootPassword": "TempPass123!",
     "status": "active",
     "activatedAt": "2024-01-15T10:30:00Z"
   }
   ```

10. **Database Service Storage**: System stores activated service
    ```sql
    -- Create VPS record
    INSERT INTO vps (user_id, order_id, datawagon_vps_id, hostname, main_ip, 
                     os, cpu_cores, ram_mb, disk_gb, datacenter, status, 
                     root_password, ssh_port, activated_at, created_at)
    VALUES (456, 123, 'DW-VPS-789', 'user456-vps-001', '192.168.1.100',
            'ubuntu-22.04', 4, 8192, 100, 'us-east-1', 'active',
            'encrypted_temp_password', 22, NOW(), NOW());
    
    -- Update order status to completed
    UPDATE orders SET status = 'completed', completed_at = NOW() WHERE id = 123;
    
    -- Create billing record
    INSERT INTO invoices (user_id, order_id, amount, description, status, due_date)
    VALUES (456, 123, 29.99, 'Premium VPS - Monthly Subscription', 'active', 
            DATE_ADD(NOW(), INTERVAL 30 DAY));
    ```

11. **Frontend UI Update**: Admin panel shows success
    - Order status changes to "Completed"
    - VPS appears in active services list
    - Admin receives confirmation notification

12. **User Notification**: System notifies user
    - **Email**: VPS activation details sent to user
    - **Database Log**:
    ```sql
    INSERT INTO notifications (user_id, type, title, message, status)
    VALUES (456, 'vps_activated', 'VPS Service Activated',
            'Your Premium VPS has been activated. IP: 192.168.1.100', 'unread');
    ```

---

### **Function 8: User Dashboard Service Management**

#### **Scenario**: User manages their VPS through dashboard (upgrade, metrics, password change)

**Complete Flow:**
```
User Dashboard → Service Selection → Action Request → Internal API → Database Validation → DataWagon API → Service Update → Database Storage → UI Refresh
```

**Step-by-Step Process:**

#### **8A: User Views VPS Metrics**

1. **User Dashboard Load**: User logs into dashboard
2. **API Call**: `GET /api/user/vps`
   ```sql
   -- Get user's VPS services
   SELECT v.*, vm.cpu_usage, vm.ram_usage, vm.disk_usage, vm.last_updated
   FROM vps v
   LEFT JOIN vps_metrics vm ON v.id = vm.vps_id
   WHERE v.user_id = 456 AND v.status = 'active'
   ORDER BY vm.last_updated DESC;
   ```

3. **Database Response**: Returns VPS list with current metrics
4. **Frontend Display**: Shows VPS cards with real-time data
5. **Auto-Refresh**: Dashboard updates metrics every 30 seconds

#### **8B: User Upgrades VPS Plan**

1. **User Action**: User clicks "Upgrade Plan" button
2. **Plan Selection**: User chooses new plan (e.g., Premium to Enterprise)
3. **API Call**: `POST /api/user/vps/{vpsId}/upgrade`
   ```json
   {
     "vpsId": 789,
     "newPlan": "enterprise",
     "upgradeType": "immediate"
   }
   ```

4. **Database Validation**: 
   ```sql
   -- Verify user owns VPS and can upgrade
   SELECT v.*, u.status, u.balance
   FROM vps v
   JOIN users u ON v.user_id = u.id
   WHERE v.id = 789 AND v.user_id = 456 AND u.status = 'active';
   ```

5. **DataWagon API Call**: `PUT /api/datawagon/vps/{vpsId}/upgrade`
6. **Service Upgrade**: DataWagon increases resources
7. **Database Update**:
   ```sql
   -- Update VPS specifications
   UPDATE vps SET 
     plan_type = 'enterprise',
     cpu_cores = 8,
     ram_mb = 16384,
     disk_gb = 200,
     monthly_cost = 59.99,
     upgraded_at = NOW()
   WHERE id = 789;
   
   -- Create billing adjustment
   INSERT INTO billing_adjustments (user_id, vps_id, old_amount, new_amount, 
                                   adjustment_type, effective_date)
   VALUES (456, 789, 29.99, 59.99, 'upgrade', NOW());
   ```

#### **8C: User Changes VPS Password**

1. **User Action**: User clicks "Change Password" in VPS settings
2. **Password Form**: User enters new password
3. **API Call**: `POST /api/user/vps/{vpsId}/password`
   ```json
   {
     "vpsId": 789,
     "newPassword": "NewSecurePassword123!",
     "confirmPassword": "NewSecurePassword123!"
   }
   ```

4. **Database Validation**:
   ```sql
   -- Verify user owns VPS
   SELECT id FROM vps WHERE id = 789 AND user_id = 456 AND status = 'active';
   ```

5. **Password Processing**:
   - Hash password for local storage
   - Validate password strength
   - Check password history

6. **DataWagon API Call**: `PUT /api/datawagon/vps/{vpsId}/password`
   ```json
   {
     "vpsId": "DW-VPS-789",
     "newPassword": "NewSecurePassword123!",
     "userId": 456
   }
   ```

7. **VPS Password Update**: DataWagon updates system password
8. **Database Storage**:
   ```sql
   -- Update password hash locally
   UPDATE vps SET 
     root_password = 'encrypted_new_password',
     password_changed_at = NOW()
   WHERE id = 789;
   
   -- Log password change
   INSERT INTO activity_logs (user_id, action, target_vps_id, details)
   VALUES (456, 'password_changed', 789, 'VPS root password updated');
   ```

9. **User Notification**: Success message displayed in dashboard

---

### **Function 9: API Communication Architecture**

#### **Key Principle**: API communicates with User Database, NOT directly with User Frontend

**Architecture Flow:**
```
User Frontend ↔ Internal API ↔ User Database ↔ DataWagon API
                     ↕
               Admin Database
```

**Implementation Details:**

#### **9A: User Action Processing**
1. **User Frontend**: Sends request to Internal API
2. **Internal API**: Validates request and user permissions
3. **User Database**: Stores user action and retrieves user data
4. **DataWagon API**: Receives processed request from Internal API
5. **Response Flow**: DataWagon → Internal API → User Database → User Frontend

#### **9B: Database-Centric Communication**
```sql
-- User actions are logged in database first
INSERT INTO user_actions (user_id, action_type, vps_id, request_data, status)
VALUES (456, 'password_change', 789, '{"newPassword": "***"}', 'processing');

-- API responses are stored in database
UPDATE user_actions SET 
  status = 'completed',
  response_data = '{"success": true, "timestamp": "2024-01-15T10:30:00Z"}',
  completed_at = NOW()
WHERE id = LAST_INSERT_ID();
```

#### **9C: Real-time Updates via Database**
1. **Database Triggers**: Notify frontend of changes
2. **WebSocket Events**: Push updates based on database changes
3. **Polling Mechanism**: Frontend periodically checks database via API
4. **Cache Management**: Database caches API responses for performance

**Security Benefits:**
- All user actions are logged and auditable
- API keys and sensitive data never reach frontend
- Database acts as security layer between user and external APIs
- Admin can monitor and control all user-API interactions

---

This architecture ensures a robust, scalable, and maintainable system where the DataWagon API serves as the backbone, the database provides reliable storage, and the frontend delivers an intuitive admin experience.

## 🔥 **NEW: Advanced System Enhancements**

### **Enhanced Real-Time Monitoring System**

#### **Purpose:**
Advanced VPS monitoring with alert management, threshold configuration, and real-time metrics tracking.

#### **Key Features:**
- **Real-time System Metrics**: CPU, memory, disk, network usage monitoring
- **Smart Alerting**: Configurable thresholds with severity levels
- **Event-Driven Architecture**: EventEmitter-based notification system
- **Performance Analytics**: Historical data tracking and trend analysis

#### **Implementation:**
```typescript
// Real-time monitoring service
import { realTimeMonitoring } from '@/lib/real-time-monitoring'

// Start monitoring a VPS
realTimeMonitoring.startMonitoring(vpsId)

// Listen for alerts
realTimeMonitoring.on('alert', (alert) => {
  console.log(`Alert for VPS ${alert.vpsId}: ${alert.message}`)
})

// Configure thresholds
realTimeMonitoring.updateThresholds({
  cpu: { high: 80, critical: 95 },
  memory: { high: 85, critical: 95 }
})
```

### **Advanced Notification System**

#### **Purpose:**
Multi-channel notification system supporting email, SMS, webhooks, Slack, and Discord.

#### **Key Features:**
- **Multiple Channels**: Email, SMS, Webhooks, Slack, Discord
- **Template Engine**: Dynamic notification templates with variables
- **Priority Management**: Low, medium, high, critical priority levels
- **Delivery Tracking**: Notification status and failure analysis
- **Batch Processing**: Queue-based notification delivery

#### **Implementation:**
```typescript
// Notification system
import { notificationSystem } from '@/lib/notification-system'

// Send VPS alert notification
notificationSystem.createVPSAlertNotification({
  vpsId: 123,
  vpsName: 'prod-server',
  alertType: 'cpu',
  severity: 'high',
  message: 'CPU usage exceeded 85%}}',
  userId: 456
})

// Send billing reminder
notificationSystem.createBillingNotification({
  userId: 456,
  customerName: 'John Doe',
  invoiceNumber: 'INV-2024-001',
  amount: 99.99,
  dueDate: '2024-01-15',
  serviceDescriptions: ['Premium VPS', 'Extra Storage']
})
```

### **Enhanced VPS Management System**

#### **Purpose:**
Advanced VPS lifecycle management with action queuing, backup management, and network configuration.

#### **Key Features:**
- **Action Queue**: Asynchronous VPS action processing
- **Backup Management**: Automated backup creation and restoration
- **Snapshot System**: Instant VPS snapshots and rollbacks
- **Network Configuration**: Firewall rules and port forwarding
- **Bulk Operations**: Mass VPS management capabilities

#### **Implementation:**
```typescript
// VPS management system
import { vpsManagementSystem } from '@/lib/vps-management-system'

// Queue VPS actions
const actionId = await vpsManagementSystem.queueVPSAction(
  vpsId, 'restart', userId
)

// Create backup
const backupId = await vpsManagementSystem.createBackup(vpsId, {
  backupType: 'full',
  retentionDays: 30,
  description: 'Weekly backup'
}, userId)

// Bulk operations
await vpsManagementSystem.bulkAction([vpsId1, vpsId2], 'start', adminId)
```

### **Enhanced Security System**

#### **Purpose:**
Advanced security features including failed login detection, IP blocking, and security alerts.

#### **Key Features:**
- **Failed Login Tracking**: Brute force attack detection
- **IP Blocking**: Automatic temporary and permanent IP bans
- **Security Alerts**: Real-time security event notifications
- **Audit Logging**: Comprehensive security event logging
- **Session Management**: Advanced session control and monitoring

### **Advanced Data Analytics**

#### **Purpose:**
Comprehensive analytics system for VPS performance, user behavior, and system health.

#### **Key Features:**
- **Performance Metrics**: Historical VPS performance data
- **Usage Analytics**: User behavior and service usage patterns
- **Revenue Analytics**: Financial performance tracking
- **Predictive Analysis**: Resource usage predictions
- **Custom Dashboards**: Configurable analytics views

## 🛡️ **Security Enhancements**

### **Authentication & Authorization**
- **Multi-Factor Authentication**: TOTP-based 2FA
- **Session Management**: Advanced session control
- **Role-based Permissions**: Granular access control
- **API Rate Limiting**: DDoS protection
- **Security Headers**: CSRF and XSS protection

### **Data Protection**
- **Data Encryption**: End-to-end encryption for sensitive data
- **Database Security**: Encrypted database connections
- **Audit Logging**: Comprehensive activity tracking
- **Backup Security**: Encrypted backup storage

## 📊 **Analytics & Monitoring**

### **System Health Monitoring**
- **Application Performance**: Response time tracking
- **Database Performance**: Query optimization monitoring
- **API Health**: Endpoint availability monitoring
- **Error Tracking**: Comprehensive error logging

### **Business Analytics**
- **Revenue Tracking**: Financial performance metrics
- **User Growth**: Customer acquisition and retention
- **Service Utilization**: Resource usage analytics
- **Market Analysis**: Competitive intelligence

## 🚀 **Performance Optimizations**

### **Frontend Optimizations**
- **Code Splitting**: Lazy loading of components
- **Caching Strategy**: Smart data caching
- **Image Optimization**: WebP and lazy loading
- **Bundle Optimization**: Tree shaking and minification

### **Backend Optimizations**
- **Database Indexing**: Optimized query performance
- **Connection Pooling**: Efficient database connections
- **Caching Layer**: Redis-based caching
- **API Caching**: Response caching for static data

A **Performance Monitoring Dashboard** provides real-time insights into system performance, including:
- Server response times
- Database query performance
- Memory usage patterns
- Error rates and debugging info

---

## 🆕 Unified Data Fetch & Display Logic

### **Function: Fetch All Data & Sync to Database for Panel Display**

#### **Purpose:**
- Central backend function to fetch real-time data from DataWagon and database, sync/update the database, and provide unified data to both Admin and User panels.

#### **Logic Flow:**
```
Backend Function → Fetch Data (DataWagon API + Database) → Sync/Update Database → Serve Data to Admin/User Panels
```

**Step-by-Step Process:**
1. **Backend Function Triggered** (e.g., scheduled job, API call, or on-demand)
2. **Fetch Real-Time Data:**
   - Connects to DataWagon API for latest VPS/user/service info
   - Queries local database for cached and persistent data
3. **Data Processing:**
   - Merges, validates, and transforms data as needed
   - Maps DataWagon VPS usernames to local database usernames
   - Ensures consistency and resolves conflicts
4. **Database Sync:**
   - Updates/inserts new records in database
   - Stores latest VPS-user mappings, statuses, and other info
5. **Frontend Data Serving:**
   - Database provides unified, up-to-date data to Internal API
   - Internal API serves data to Admin Panel and User Panel endpoints
6. **Panel Display:**
   - Admin/User panels display VPS user info, with DataWagon usernames shown as local usernames from the database

#### **Example: VPS User Mapping & Display**

**DataWagon API Response:**
```json
{
  "vps_id": 123,
  "username": "dw_user_456",
  "status": "active"
}
```

**Database Mapping:**
```sql
-- Store mapping
INSERT INTO vps_users (vps_id, datawagon_username, local_username, user_id)
VALUES (123, 'dw_user_456', 'john.smith', 456);
```

**Frontend Display:**
```
Admin Panel/User Panel → Shows VPS user as 'john.smith' (mapped from DataWagon 'dw_user_456')
```

#### **Benefits:**
- Ensures real-time, consistent data for all panels
- Centralizes data logic and mapping
- Simplifies frontend display logic
- Improves reliability and auditability

---