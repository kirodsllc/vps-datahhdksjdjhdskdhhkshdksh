import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('services', (table) => {
    table.increments('id').primary();
    table.integer('user_id').unsigned().notNullable();
    table.string('external_id', 100).nullable(); // ID from Datawagon API
    table.string('name', 255).notNullable();
    table.enum('type', ['vps', 'dedicated', 'shared_hosting', 'domain']).notNullable();
    table.enum('status', ['active', 'suspended', 'cancelled', 'pending']).defaultTo('pending');
    table.string('plan', 100).notNullable();
    table.decimal('price', 10, 2).notNullable();
    table.enum('billing_cycle', ['monthly', 'quarterly', 'semi_annually', 'annually']).notNullable();
    table.date('next_due_date').notNullable();
    table.timestamp('activated_at').nullable();
    table.timestamp('suspended_at').nullable();
    table.timestamp('cancelled_at').nullable();
    table.json('configuration').nullable(); // Store service-specific config
    table.text('notes').nullable();
    table.timestamps(true, true);
    
    // Foreign keys
    table.foreign('user_id').references('id').inTable('users').onDelete('CASCADE');
    
    // Indexes
    table.index(['user_id']);
    table.index(['type']);
    table.index(['status']);
    table.index(['external_id']);
    table.index(['next_due_date']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('services');
}