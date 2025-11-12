const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');

// Open (or create) the database
const db = new sqlite3.Database('analytics.db', (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
    process.exit(1);
  }
});

// Read the schema SQL file
const schema = fs.readFileSync('schema.sql', 'utf8');

// Execute the SQL commands
db.exec(schema, (err) => {
  if (err) {
    console.error('Error creating tables:', err.message);
  } else {
    console.log('Database and tables created successfully!');
  }
  db.close();
});
