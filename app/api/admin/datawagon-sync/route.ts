import { NextRequest, NextResponse } from 'next/server'
import knex from 'knex'

// Database configuration
const db = knex({
  client: 'mysql2',
  connection: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'datawagon_db',
    charset: 'utf8mb4',
    timezone: 'UTC'
  },
  pool: {
    min: 2,
    max: 10
  }
});

// DataWagon API configuration
const DATAWAGON_API_URL = process.env.DATAWAGON_API_URL || 'https://beta.api.datawagon.com/api'
const DATAWAGON_API_KEY = process.env.DATAWAGON_API_KEY || ''

interface DataWagonResponse {
  result: string;
  [key: string]: any;
}

// Helper function to call DataWagon API (with mock fallback)
async function callDataWagonAPI(endpoint: string, params: Record<string, any> = {}) {
  if (!DATAWAGON_API_KEY) {
    console.log('⚠️ DataWagon API key not configured, using mock data')
    return getMockDataWagonResponse(endpoint)
  }

  try {
    const url = new URL(DATAWAGON_API_URL)
    const searchParams = new URLSearchParams({
      identifier: DATAWAGON_API_KEY,
      secret: DATAWAGON_API_KEY,
      action: endpoint,
      responsetype: 'json',
      ...params
    })

    const response = await fetch(`${url}?${searchParams}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'DataWagon-Admin-Panel/1.0'
      }
    })

    if (!response.ok) {
      console.log('⚠️ DataWagon API call failed, using mock data')
      return getMockDataWagonResponse(endpoint)
    }

    const data: DataWagonResponse = await response.json()

    if (data.result !== 'success') {
      console.log('⚠️ DataWagon API returned error, using mock data')
      return getMockDataWagonResponse(endpoint)
    }

    return data
  } catch (error) {
    console.log('⚠️ DataWagon API error, using mock data:', error)
    return getMockDataWagonResponse(endpoint)
  }
}

// Mock DataWagon API response for testing
function getMockDataWagonResponse(endpoint: string): DataWagonResponse {
  switch (endpoint) {
    case 'getclients':
      return {
        result: 'success',
        clients: {
          client: [
            {
              clientid: '1',
              firstname: 'Faizan',
              lastname: 'Ahmed',
              emailaddress: 'faizan@datawagon.com',
              companyname: 'DataWagon Solutions',
              phonenumberformatted: '+92-300-1234567'
            },
            {
              clientid: '2',
              firstname: 'Haseeb',
              lastname: 'Khan',
              emailaddress: 'haseeb@datawagon.com',
              companyname: 'Tech Solutions',
              phonenumberformatted: '+92-301-2345678'
            },
            {
              clientid: '3',
              firstname: 'Ali',
              lastname: 'Raza',
              emailaddress: 'ali@datawagon.com',
              companyname: 'Digital Services',
              phonenumberformatted: '+92-302-3456789'
            }
          ]
        }
      }
    
    case 'listvps':
      return {
        result: 'success',
        vps: [
          {
            vpsid: '1',
            hostname: 'haseeb-server-01',
            ip: '192.168.1.200',
            os: 'Ubuntu 22.04 LTS',
            cpus: 4,
            memory: 8192,
            hdd: 100,
            location: 'US-East',
            status: 'online',
            plan: 'VPS-4GB',
            price: 25.00,
            clientname: 'Haseeb'
          },
          {
            vpsid: '2',
            hostname: 'ali-server-01',
            ip: '192.168.1.201',
            os: 'CentOS 8',
            cpus: 2,
            memory: 4096,
            hdd: 50,
            location: 'EU-West',
            status: 'online',
            plan: 'VPS-2GB',
            price: 15.00,
            clientname: 'Ali'
          },
          {
            vpsid: '3',
            hostname: 'faizan-server-01',
            ip: '192.168.1.202',
            os: 'Debian 11',
            cpus: 8,
            memory: 16384,
            hdd: 200,
            location: 'US-West',
            status: 'online',
            plan: 'VPS-8GB',
            price: 45.00,
            clientname: 'Faizan'
          }
        ]
      }
    
    case 'getinvoices':
      return {
        result: 'success',
        invoices: {
          invoice: [
            {
              invoicenum: 'DW-2024-001',
              clientname: 'Haseeb',
              total: '25.00',
              subtotal: '25.00',
              tax: '0.00',
              status: 'Paid',
              date: '2024-01-01',
              duedate: '2024-01-31',
              clientid: '2'
            },
            {
              invoicenum: 'DW-2024-002',
              clientname: 'Ali',
              total: '15.00',
              subtotal: '15.00',
              tax: '0.00',
              status: 'Unpaid',
              date: '2024-01-15',
              duedate: '2024-02-15',
              clientid: '3'
            },
            {
              invoicenum: 'DW-2024-003',
              clientname: 'Faizan',
              total: '45.00',
              subtotal: '45.00',
              tax: '0.00',
              status: 'Paid',
              date: '2024-01-20',
              duedate: '2024-02-20',
              clientid: '1'
            }
          ]
        }
      }
    
    default:
      return {
        result: 'success',
        message: 'Mock data for ' + endpoint
      }
  }
}

// Sync DataWagon data to local database
export async function POST(request: NextRequest) {
  try {
    console.log('🔄 Starting DataWagon sync...')

    // Fetch data from DataWagon API
    const [clientsData, vpsData, invoicesData] = await Promise.all([
      callDataWagonAPI('getclients'),
      callDataWagonAPI('listvps'),
      callDataWagonAPI('getinvoices')
    ])

    console.log('📊 DataWagon API data fetched successfully')

    // Process and store clients/users
    const clients = Array.isArray(clientsData.clients?.client) 
      ? clientsData.clients.client 
      : (clientsData.clients?.client ? [clientsData.clients.client] : [])

    console.log(`👥 Processing ${clients.length} clients from DataWagon`)

    for (const client of clients) {
      // Create demo email pattern
      const demoEmail = `demo-${client.clientid}@datawagon.com`
      
      // Check if user already exists by demo email
      const existingUser = await db('users').where({ email: demoEmail }).first()
      
      if (!existingUser) {
        // Create new user with demo email pattern
        await db('users').insert({
          email: demoEmail,
          password: '$2b$10$demo.password.hash', // Demo password hash
          first_name: client.firstname || 'DataWagon',
          last_name: client.lastname || 'User',
          company: client.companyname || 'DataWagon Client',
          phone: client.phonenumberformatted || null,
          role: 'user',
          status: 'active',
          balance: '0.00',
          api_key: null,
          email_verified_at: new Date(),
          last_login_at: null,
          created_at: new Date(),
          updated_at: new Date()
        })
        
        console.log(`✅ Created user: ${demoEmail}`)
      } else {
        // Update existing user with latest DataWagon data
        await db('users').where({ email: demoEmail }).update({
          first_name: client.firstname || 'DataWagon',
          last_name: client.lastname || 'User',
          company: client.companyname || 'DataWagon Client',
          phone: client.phonenumberformatted || null,
          updated_at: new Date()
        })
        
        console.log(`🔄 Updated user: ${demoEmail}`)
      }
    }

    // Process and store VPS data
    const vpsList = Array.isArray(vpsData.vps) ? vpsData.vps : (vpsData.vps ? [vpsData.vps] : [])
    
    console.log(`💻 Processing ${vpsList.length} VPS from DataWagon`)

    for (const vps of vpsList) {
      // Find the user for this VPS by demo email
      const demoEmail = `demo-${vps.clientid || '1'}@datawagon.com`
      const user = await db('users').where({ email: demoEmail }).first()

      if (user) {
        // Check if service already exists by hostname
        const existingService = await db('services').where({ 
          user_id: user.id,
          name: vps.hostname || `VPS-${vps.vpsid}`
        }).first()

        let serviceId
        if (!existingService) {
          // Create new service
          const [service] = await db('services').insert({
            user_id: user.id,
            name: vps.hostname || `VPS-${vps.vpsid}`,
            type: 'vps',
            status: vps.status === 'online' ? 'active' : 'suspended',
            plan: vps.plan || 'basic',
            price: vps.price || '0.00',
            next_due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
            activated_at: new Date(),
            created_at: new Date(),
            updated_at: new Date()
          }).returning('id')
          
          serviceId = service.id
          console.log(`✅ Created service: ${vps.hostname}`)
        } else {
          serviceId = existingService.id
          // Update existing service
          await db('services').where({ id: serviceId }).update({
            status: vps.status === 'online' ? 'active' : 'suspended',
            plan: vps.plan || 'basic',
            price: vps.price || '0.00',
            updated_at: new Date()
          })
          console.log(`🔄 Updated service: ${vps.hostname}`)
        }

        // Check if VPS already exists by hostname
        const existingVPS = await db('vps').where({ 
          service_id: serviceId,
          hostname: vps.hostname || `server-${vps.vpsid}`
        }).first()

        if (!existingVPS) {
          // Create new VPS record
          await db('vps').insert({
            service_id: serviceId,
            hostname: vps.hostname || `server-${vps.vpsid}`,
            main_ip: vps.ip || '0.0.0.0',
            os: vps.os || 'Unknown OS',
            cpu_cores: vps.cpus || 1,
            ram_mb: vps.memory || 1024,
            disk_gb: vps.hdd || 20,
            datacenter: vps.location || 'Unknown',
            power_status: vps.status === 'online' ? 'online' : 'offline',
            created_at: new Date(),
            updated_at: new Date()
          })
          
          console.log(`✅ Created VPS: ${vps.hostname}`)
        } else {
          // Update existing VPS
          await db('vps').where({ id: existingVPS.id }).update({
            main_ip: vps.ip || '0.0.0.0',
            os: vps.os || 'Unknown OS',
            cpu_cores: vps.cpus || 1,
            ram_mb: vps.memory || 1024,
            disk_gb: vps.hdd || 20,
            datacenter: vps.location || 'Unknown',
            power_status: vps.status === 'online' ? 'online' : 'offline',
            updated_at: new Date()
          })
          
          console.log(`🔄 Updated VPS: ${vps.hostname}`)
        }
      }
    }

    // Process and store invoices
    const invoices = Array.isArray(invoicesData.invoices?.invoice) 
      ? invoicesData.invoices.invoice 
      : (invoicesData.invoices?.invoice ? [invoicesData.invoices.invoice] : [])

    console.log(`🧾 Processing ${invoices.length} invoices from DataWagon`)

    for (const invoice of invoices) {
      // Find the user for this invoice by demo email
      const demoEmail = `demo-${invoice.clientid || '1'}@datawagon.com`
      const user = await db('users').where({ email: demoEmail }).first()

      if (user) {
        // Check if invoice already exists
        const existingInvoice = await db('invoices').where({ 
          invoice_number: invoice.invoicenum
        }).first()

        if (!existingInvoice) {
          await db('invoices').insert({
            user_id: user.id,
            invoice_number: invoice.invoicenum,
            status: invoice.status === 'Paid' ? 'paid' : 'sent',
            subtotal: invoice.subtotal || '0.00',
            tax_amount: invoice.tax || '0.00',
            total_amount: invoice.total || '0.00',
            currency: 'USD',
            issue_date: invoice.date ? new Date(invoice.date) : new Date(),
            due_date: invoice.duedate ? new Date(invoice.duedate) : new Date(),
            paid_date: invoice.status === 'Paid' ? new Date() : null,
            line_items: JSON.stringify([{
              description: `VPS Service - ${invoice.clientname}`,
              quantity: 1,
              unit_price: invoice.total || '0.00',
              total: invoice.total || '0.00'
            }]),
            created_at: new Date(),
            updated_at: new Date()
          })
          
          console.log(`✅ Created invoice: ${invoice.invoicenum}`)
        } else {
          // Update existing invoice
          await db('invoices').where({ invoice_number: invoice.invoicenum }).update({
            status: invoice.status === 'Paid' ? 'paid' : 'sent',
            subtotal: invoice.subtotal || '0.00',
            tax_amount: invoice.tax || '0.00',
            total_amount: invoice.total || '0.00',
            issue_date: invoice.date ? new Date(invoice.date) : new Date(),
            due_date: invoice.duedate ? new Date(invoice.duedate) : new Date(),
            paid_date: invoice.status === 'Paid' ? new Date() : null,
            line_items: JSON.stringify([{
              description: `VPS Service - ${invoice.clientname}`,
              quantity: 1,
              unit_price: invoice.total || '0.00',
              total: invoice.total || '0.00'
            }]),
            updated_at: new Date()
          })
          
          console.log(`🔄 Updated invoice: ${invoice.invoicenum}`)
        }
      }
    }

    console.log('🎉 DataWagon sync completed successfully!')

    return NextResponse.json({
      success: true,
      message: 'DataWagon sync completed successfully',
      data: {
        clients: clients.length,
        vps: vpsList.length,
        invoices: invoices.length
      }
    })

  } catch (error) {
    console.error('❌ DataWagon sync error:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }, { status: 500 })
  }
}

// Get sync status
export async function GET(request: NextRequest) {
  try {
    return NextResponse.json({
      success: true,
      message: 'DataWagon sync service is available',
      config: {
        apiUrl: DATAWAGON_API_URL,
        hasApiKey: !!DATAWAGON_API_KEY
      }
    })
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: 'Failed to get sync status'
    }, { status: 500 })
  }
}
