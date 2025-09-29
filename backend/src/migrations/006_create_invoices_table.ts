import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('invoices', (table) => {
    table.increments('id').primary();
    table.integer('user_id').unsigned().notNullable();
    table.integer('order_id').unsigned().nullable();
    table.string('invoice_number', 50).notNullable().unique();
    table.enum('status', ['draft', 'sent', 'paid', 'overdue', 'cancelled']).defaultTo('draft');
    table.decimal('subtotal', 10, 2).notNullable();
    table.decimal('tax_amount', 10, 2).defaultTo(0.00);
    table.decimal('total_amount', 10, 2).notNullable();
    table.string('currency', 3).defaultTo('USD');
    table.date('issue_date').notNullable();
    table.date('due_date').notNullable();
    table.date('paid_date').nullable();
    table.json('line_items').notNullable(); // Array of invoice line items
    table.json('billing_address').nullable();
    table.text('notes').nullable();
    table.string('payment_method', 50).nullable();
    table.string('payment_reference', 255).nullable();
    table.timestamps(true, true);
    
    // Foreign keys
    table.foreign('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.foreign('order_id').references('id').inTable('orders').onDelete('SET NULL');
    
    // Indexes
    table.index(['user_id']);
    table.index(['order_id']);
    table.index(['invoice_number']);
    table.index(['status']);
    table.index(['due_date']);
    table.index(['created_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('invoices');
}

