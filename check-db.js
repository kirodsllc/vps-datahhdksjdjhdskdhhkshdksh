const mysql = require('mysql2/promise');

async function checkDatabase() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'datawagon',
    password: 'datawagon123',
    database: 'datawagon_db'
  });

  try {
    console.log('Connected to database');

    // Show all tables
    const [tables] = await connection.execute('SHOW TABLES');
    console.log('\nTables in database:');
    tables.forEach(table => {
      console.log('- ' + Object.values(table)[0]);
    });

    // Check services table structure
    try {
      const [servicesStructure] = await connection.execute('DESCRIBE services');
      console.log('\nServices table structure:');
      servicesStructure.forEach(column => {
        console.log(`- ${column.Field}: ${column.Type} ${column.Null === 'YES' ? 'NULL' : 'NOT NULL'} ${column.Key ? `(${column.Key})` : ''}`);
      });
    } catch (error) {
      console.log('\nServices table does not exist');
    }

    // Check invoices table structure
    try {
      const [invoicesStructure] = await connection.execute('DESCRIBE invoices');
      console.log('\nInvoices table structure:');
      invoicesStructure.forEach(column => {
        console.log(`- ${column.Field}: ${column.Type} ${column.Null === 'YES' ? 'NULL' : 'NOT NULL'} ${column.Key ? `(${column.Key})` : ''}`);
      });
    } catch (error) {
      console.log('\nInvoices table does not exist');
    }

  } catch (error) {
    console.error('Error checking database:', error);
  } finally {
    await connection.end();
  }
}

checkDatabase();