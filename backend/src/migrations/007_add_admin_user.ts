import bcrypt from 'bcrypt'

export async function up(knex: any): Promise<void> {
  try {
    // Check if an admin user already exists
    const existingAdmin = await knex('users')
      .where('role', 'admin')
      .first()

    if (!existingAdmin) {
      // Get admin credentials from environment variables
      const adminEmail : string | undefined = process.env.ADMIN_LOGIN_EMAIL || 'admin@datawagon.com'
      const adminPassword : string | undefined = process.env.ADMIN_LOGIN_PASSWORD
      
      if (!adminPassword) {
        console.log('🚨 CRITICAL SECURITY ERROR:')
        console.log('===============================================')
        console.log('❌ No ADMIN_LOGIN_PASSWORD environment variable set!')
        console.log('🔒 Cannot create admin user without secure password.')
        console.log('📝 Solution: Set environment variable before migration:')
        console.log('   export ADMIN_LOGIN_PASSWORD="your-secure-password"')
        console.log('   export ADMIN_LOGIN_EMAIL="admin@yourcompany.com" (optional)')
        console.log('📖 Then re-run the migration.')
        console.log('===============================================')
        throw new Error('ADMIN_LOGIN_PASSWORD environment variable is required for security')
      } else {
        // Use provided environment password
        console.log('🔐 Creating admin user with password from environment variable')
        
        const hashedPassword = await bcrypt.hash(adminPassword, 12)
        
        await knex('users').insert({
          email: adminEmail,
          password: hashedPassword,
          first_name: 'System',
          last_name: 'Administrator',
          company: 'DataWagon',
          role: 'admin',
          status: 'active',
          email_verified_at: new Date(),
          balance: 0.00,
          api_key: `admin_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`,
          created_at: new Date(),
          updated_at: new Date()
        })
        
        console.log('✅ Admin user created successfully')
        console.log('📧 Email: ' + adminEmail)
        console.log('🔐 Password loaded from environment variable')
      }
    } else {
      console.log('ℹ️  Admin user already exists, skipping creation')
    }

  } catch (error) {
    console.error('❌ Error creating admin user:', error)
    throw error
  }
}

export async function down(knex: any): Promise<void> {
  try {
    // Remove default admin user
    const deletedCount = await knex('users')
      .where('email', 'admin@datawagon.com')
      .delete()

    if (deletedCount > 0) {
      console.log('🗑️  Default admin user removed')
    } else {
      console.log('ℹ️  No admin user found to remove')
    }
  } catch (error) {
    console.error('❌ Error removing admin user:', error)
    throw error
  }
}
