import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Create real_servers table to store actual DataWagon server data
  return knex.schema.createTable('real_servers', (table) => {
    table.increments('id').primary();
    table.integer('datawagon_service_id').unique().notNullable(); // DataWagon service ID
    table.string('name').notNullable(); // Server name (e.g., "Haseeb", "Ocean1")
    table.string('plan').notNullable(); // Plan type (e.g., "DW-8G", "DW-16G")
    table.string('type').defaultTo('vps'); // Service type
    table.string('ip_address').notNullable(); // Primary IP address
    table.json('additional_ips').nullable(); // Additional IP addresses
    table.decimal('price', 10, 2).notNullable(); // Monthly price
    table.date('next_due_date').notNullable(); // Next billing date
    table.enum('status', ['active', 'suspended', 'cancelled', 'pending']).defaultTo('active');
    table.string('hostname').nullable(); // Server hostname
    table.string('os').nullable(); // Operating system
    table.integer('cpu_cores').nullable(); // CPU cores
    table.integer('ram_mb').nullable(); // RAM in MB
    table.integer('disk_gb').nullable(); // Disk space in GB
    table.string('datacenter').nullable(); // Datacenter location
    table.string('node').nullable(); // Server node
    table.json('raw_data').nullable(); // Raw DataWagon API response
    table.timestamp('last_synced').defaultTo(knex.fn.now()); // Last sync time
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Indexes
    table.index(['datawagon_service_id']);
    table.index(['status']);
    table.index(['next_due_date']);
    table.index(['last_synced']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('real_servers');
}
