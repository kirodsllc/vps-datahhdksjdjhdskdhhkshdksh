import { Knex } from 'knex';
import { hashPassword, generateApiKey } from '../utils/auth';

export async function seed(knex: Knex): Promise<void> {
  // Check if demo user already exists
  const existingDemoUser = await knex('users').where({ email: 'demo@example.com' }).first();
  
  if (existingDemoUser) {
    console.log('Demo user already exists, skipping seed...');
    return;
  }

  // Create demo user with simple credentials
  const demoPassword = await hashPassword('demo123');
  const demoApiKey = generateApiKey();

  await knex('users').insert({
    email: 'demo@example.com',
    password: demoPassword,
    first_name: 'Demo',
    last_name: 'User',
    company: 'Demo Company',
    phone: '+1-555-DEMO',
    role: 'user',
    status: 'active',
    balance: '0.00',
    api_key: demoApiKey,
    email_verified_at: new Date(),
    created_at: new Date(),
    updated_at: new Date()
  });

  console.log('Demo user created successfully!');
  console.log('Email: demo@example.com');
  console.log('Password: demo123');
  console.log('API Key:', demoApiKey);
  console.log('Note: This user has no services or data for demo purposes');
}
