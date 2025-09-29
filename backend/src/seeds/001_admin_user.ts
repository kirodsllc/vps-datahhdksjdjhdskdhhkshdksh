import { Knex } from 'knex';
import { hashPassword, generateApiKey } from '../utils/auth';

export async function seed(knex: Knex): Promise<void> {
  // Check if admin user already exists
  const existingAdmin = await knex('users').where({ email: 'admin@datawagon.com' }).first();
  
  if (existingAdmin) {
    console.log('Admin user already exists, skipping seed...');
    return;
  }

  // Create admin user
  const adminPassword = await hashPassword('Admin123!');
  const adminApiKey = generateApiKey();

  await knex('users').insert({
    email: 'admin@datawagon.com',
    password: adminPassword,
    first_name: 'System',
    last_name: 'Administrator',
    company: 'Datawagon',
    phone: '+1-555-0100',
    role: 'admin',
    status: 'active',
    balance: '0.00',
    api_key: adminApiKey,
    email_verified_at: new Date(),
    created_at: new Date(),
    updated_at: new Date()
  });

  console.log('Admin user created successfully!');
  console.log('Email: admin@datawagon.com');
  console.log('Password: Admin123!');
  console.log('API Key:', adminApiKey);
}