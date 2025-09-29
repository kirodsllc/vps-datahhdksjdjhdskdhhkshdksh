import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('orders', (table) => {
    table.increments('id').primary();
    table.integer('user_id').unsigned().notNullable();
    table.string('order_number', 50).notNullable().unique();
    table.enum('status', ['pending', 'processing', 'completed', 'cancelled', 'failed']).defaultTo('pending');
    table.decimal('subtotal', 10, 2).notNullable();
    table.decimal('tax_amount', 10, 2).defaultTo(0.00);
    table.decimal('total_amount', 10, 2).notNullable();
    table.string('currency', 3).defaultTo('USD');
    table.enum('payment_status', ['pending', 'paid', 'failed', 'refunded']).defaultTo('pending');
    table.string('payment_method', 50).nullable();
    table.string('payment_reference', 255).nullable();
    table.json('order_items').notNullable(); // Array of ordered products/services
    table.json('billing_address').nullable();
    table.text('notes').nullable();
    table.timestamp('paid_at').nullable();
    table.timestamp('completed_at').nullable();
    table.timestamps(true, true);
    
    // Foreign keys
    table.foreign('user_id').references('id').inTable('users').onDelete('CASCADE');
    
    // Indexes
    table.index(['user_id']);
    table.index(['order_number']);
    table.index(['status']);
    table.index(['payment_status']);
    table.index(['created_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('orders');
}