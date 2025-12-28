const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Create database directory if it doesn't exist
const fs = require('fs');
const dbDir = path.join(__dirname, 'database');
if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
}

// Connect to database
const db = new sqlite3.Database('./database/contacts.db', (err) => {
    if (err) {
        console.error('Error:', err);
    } else {
        console.log('✅ Database created successfully');
        setupTables();
    }
});

function setupTables() {
    // Create contacts table
    db.run(`
        CREATE TABLE IF NOT EXISTS contacts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            fullName TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT NOT NULL,
            company TEXT,
            jobTitle TEXT,
            country TEXT,
            serviceInterest TEXT,
            projectDetails TEXT,
            additionalFeedback TEXT,
            projectBudget TEXT,
            projectTimeline TEXT,
            hearAbout TEXT,
            status TEXT DEFAULT 'new',
            submissionDate DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `, (err) => {
        if (err) {
            console.error('Error creating contacts table:', err);
        } else {
            console.log('✅ Contacts table created');
        }
    });

    // Create admin users table
    db.run(`
        CREATE TABLE IF NOT EXISTS admin_users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            employee_id TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            full_name TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `, (err) => {
        if (err) {
            console.error('Error creating admin_users table:', err);
        } else {
            console.log('✅ Admin users table created');
            
            // Add a sample admin user
            const adminUser = {
                employee_id: 'admin123',
                password: 'password123', // In real app, hash this!
                full_name: 'Admin User'
            };
            
            db.run(
                `INSERT OR IGNORE INTO admin_users (employee_id, password, full_name) VALUES (?, ?, ?)`,
                [adminUser.employee_id, adminUser.password, adminUser.full_name],
                (err) => {
                    if (err) {
                        console.error('Error adding admin user:', err);
                    } else {
                        console.log('✅ Sample admin user added');
                        console.log('👤 Employee ID: admin123');
                        console.log('🔑 Password: password123');
                    }
                    
                    // Close database
                    db.close();
                    console.log('\n🎉 Database setup complete!');
                    console.log('\nNext steps:');
                    console.log('1. Run: node server.js');
                    console.log('2. Open http://localhost:3000/api/test');
                }
            );
        }
    });
}