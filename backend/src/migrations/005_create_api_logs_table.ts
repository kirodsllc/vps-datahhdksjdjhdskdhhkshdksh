import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('api_logs', (table) => {
    table.increments('id').primary();
    table.integer('user_id').unsigned().nullable();
    table.string('ip_address', 45).notNullable();
    table.string('user_agent', 500).nullable();
    table.string('method', 10).notNullable();
    table.string('endpoint', 255).notNullable();
    table.json('request_headers').nullable();
    table.json('request_body').nullable();
    table.integer('response_status').notNullable();
    table.json('response_body').nullable();
    table.integer('response_time_ms').nullable();
    table.string('error_message', 1000).nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    
    // Foreign keys
    table.foreign('user_id').references('id').inTable('users').onDelete('SET NULL');
    
    // Indexes
    table.index(['user_id']);
    table.index(['ip_address']);
    table.index(['method']);
    table.index(['endpoint']);
    table.index(['response_status']);
    table.index(['created_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('api_logs');
}