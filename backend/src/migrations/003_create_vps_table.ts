import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('vps', (table) => {
    table.increments('id').primary();
    table.integer('service_id').unsigned().notNullable();
    table.string('hostname', 255).notNullable();
    table.string('main_ip', 45).notNullable(); // IPv4 or IPv6
    table.json('additional_ips').nullable(); // Array of additional IPs
    table.string('os', 100).notNullable();
    table.string('os_template', 100).nullable();
    table.integer('cpu_cores').notNullable();
    table.integer('ram_mb').notNullable();
    table.integer('disk_gb').notNullable();
    table.integer('bandwidth_gb').nullable();
    table.string('datacenter', 100).notNullable();
    table.string('node', 100).nullable();
    table.enum('power_status', ['online', 'offline', 'rebooting']).defaultTo('offline');
    table.string('vnc_password', 255).nullable();
    table.integer('vnc_port').nullable();
    table.string('root_password', 255).nullable(); // Encrypted
    table.json('network_config').nullable(); // Network configuration details
    table.json('backup_config').nullable(); // Backup settings
    table.timestamp('last_boot_time').nullable();
    table.bigInteger('uptime_seconds').defaultTo(0);
    table.timestamps(true, true);
    
    // Foreign keys
    table.foreign('service_id').references('id').inTable('services').onDelete('CASCADE');
    
    // Indexes
    table.index(['service_id']);
    table.index(['main_ip']);
    table.index(['hostname']);
    table.index(['power_status']);
    table.index(['datacenter']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('vps');
}