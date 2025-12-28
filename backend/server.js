const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Create Express app
const app = express();
const PORT = 3000;

// IMPORTANT: Fix CORS issues
const corsOptions = {
  origin: process.env.NODE_ENV === 'production' 
    ? true  // Allow all in production (or your domain)
    : ['http://127.0.0.1:5500', 'http://localhost:5500', 'http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};
app.use(cors(corsOptions));

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, '..'))); 

// Connect to SQLite database
const dbPath = process.env.NODE_ENV === 'production' 
  ? '/tmp/contacts.db'  // For production hosting
  
  : './database/contacts.db';  // For local development
  
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error connecting to database:', err);
    } else {
        console.log('✅ Connected to SQLite database');
        createTables();
    }
});

// Create tables if they don't exist
function createTables() {
    // Contacts table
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
        if (err) console.error('Error creating contacts table:', err);
        else console.log('✅ Contacts table ready');
    });

    // Admin users table (for login)
    db.run(`
        CREATE TABLE IF NOT EXISTS admin_users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            employee_id TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            full_name TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `, (err) => {
        if (err) console.error('Error creating admin_users table:', err);
        else {
            console.log('✅ Admin users table ready');
            // Add default admin if not exists
            addDefaultAdmin();
        }
    });
}

// Add default admin user
function addDefaultAdmin() {
    const adminUser = {
        employee_id: 'admin123',
        password: 'password123',
        full_name: 'Admin User'
    };
    
    db.run(
        `INSERT OR IGNORE INTO admin_users (employee_id, password, full_name) VALUES (?, ?, ?)`,
        [adminUser.employee_id, adminUser.password, adminUser.full_name],
        (err) => {
            if (err) {
                console.error('Error adding admin user:', err);
            } else {
                console.log('✅ Default admin user ready');
                console.log('👤 Employee ID: admin123');
                console.log('🔑 Password: password123');
            }
        }
    );
}

// ============ ROUTES ============

// 1. Test route
app.get('/api/test', (req, res) => {
    res.json({ 
        message: 'Backend is working! 🚀',
        timestamp: new Date().toISOString(),
        endpoints: {
            contact: '/api/contact',
            contacts: '/api/contacts',
            adminLogin: '/api/admin/login',
            stats: '/api/stats'
        }
    });
});

// 2. Submit contact form
app.post('/api/contact', (req, res) => {
    console.log('📝 Received contact form submission:', req.body);
    
    const {
        fullName, email, phone, company, jobTitle, country,
        service, projectDetails, additionalFeedback, budget,
        timeline, hearAbout
    } = req.body;

    // Validate required fields
    if (!fullName || !email || !phone) {
        return res.status(400).json({ 
            success: false, 
            error: 'Missing required fields: name, email, phone' 
        });
    }

    const sql = `
        INSERT INTO contacts 
        (fullName, email, phone, company, jobTitle, country, 
         serviceInterest, projectDetails, additionalFeedback, 
         projectBudget, projectTimeline, hearAbout, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new')
    `;

    const params = [
        fullName || '', 
        email || '', 
        phone || '', 
        company || '', 
        jobTitle || '', 
        country || '',
        service || '', 
        projectDetails || '', 
        additionalFeedback || '', 
        budget || '', 
        timeline || '', 
        hearAbout || ''
    ];

    db.run(sql, params, function(err) {
        if (err) {
            console.error('❌ Error saving contact:', err);
            res.status(500).json({ 
                success: false, 
                error: 'Database error: ' + err.message 
            });
        } else {
            console.log('✅ Contact saved with ID:', this.lastID);
            res.json({ 
                success: true, 
                message: 'Contact saved successfully',
                id: this.lastID,
                timestamp: new Date().toISOString()
            });
        }
    });
});

// 3. Get all contacts (for admin dashboard)
app.get('/api/contacts', (req, res) => {
    console.log('📊 Fetching contacts...');
    
    const sql = `SELECT * FROM contacts ORDER BY submissionDate DESC`;
    
    db.all(sql, [], (err, rows) => {
        if (err) {
            console.error('❌ Error fetching contacts:', err);
            res.status(500).json({ 
                success: false, 
                error: 'Failed to fetch contacts: ' + err.message 
            });
        } else {
            console.log(`✅ Found ${rows.length} contacts`);
            res.json({ 
                success: true, 
                data: rows,
                count: rows.length,
                timestamp: new Date().toISOString()
            });
        }
    });
});

// 4. Admin login
app.post('/api/admin/login', (req, res) => {
    console.log('🔐 Admin login attempt:', req.body);
    
    const { employee_id, password } = req.body;
    
    if (!employee_id || !password) {
        return res.status(400).json({ 
            success: false, 
            error: 'Missing employee ID or password' 
        });
    }
    
    // Check against database
    db.get(
        'SELECT * FROM admin_users WHERE employee_id = ? AND password = ?',
        [employee_id, password],
        (err, row) => {
            if (err) {
                console.error('❌ Database error:', err);
                res.status(500).json({ 
                    success: false, 
                    error: 'Database error' 
                });
            } else if (row) {
                console.log('✅ Login successful for:', employee_id);
                res.json({ 
                    success: true, 
                    message: 'Login successful',
                    user: { 
                        employee_id: row.employee_id,
                        name: row.full_name,
                        id: row.id
                    }
                });
            } else {
                console.log('❌ Login failed for:', employee_id);
                res.status(401).json({ 
                    success: false, 
                    error: 'Invalid credentials' 
                });
            }
        }
    );
});

// 5. Get dashboard statistics
app.get('/api/stats', (req, res) => {
    console.log('📈 Fetching dashboard stats...');
    
    const stats = {
        total: 0,
        contacted: 0,
        new_contacts: 0,
        today: 0
    };
    
    // Get total contacts
    db.get('SELECT COUNT(*) as count FROM contacts', [], (err, row) => {
        if (!err && row) stats.total = row.count;
        
        // Get contacted count
        db.get('SELECT COUNT(*) as count FROM contacts WHERE status = "contacted"', [], (err, row) => {
            if (!err && row) stats.contacted = row.count;
            
            // Get new contacts
            db.get('SELECT COUNT(*) as count FROM contacts WHERE status = "new"', [], (err, row) => {
                if (!err && row) stats.new_contacts = row.count;
                
                // Get today's contacts
                db.get('SELECT COUNT(*) as count FROM contacts WHERE DATE(submissionDate) = DATE("now")', [], (err, row) => {
                    if (!err && row) stats.today = row.count;
                    
                    console.log('✅ Stats fetched:', stats);
                    res.json({ 
                        success: true, 
                        stats,
                        timestamp: new Date().toISOString()
                    });
                });
            });
        });
    });
});

// 6. Update contact status
app.put('/api/contacts/:id/status', (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    
    console.log(`🔄 Updating contact ${id} status to: ${status}`);
    
    if (!['new', 'contacted', 'qualified', 'archived'].includes(status)) {
        return res.status(400).json({ 
            success: false, 
            error: 'Invalid status' 
        });
    }
    
    db.run(
        'UPDATE contacts SET status = ? WHERE id = ?',
        [status, id],
        function(err) {
            if (err) {
                console.error('❌ Error updating status:', err);
                res.status(500).json({ 
                    success: false, 
                    error: err.message 
                });
            } else {
                console.log(`✅ Status updated for contact ${id}, changes: ${this.changes}`);
                res.json({ 
                    success: true, 
                    message: 'Status updated',
                    changes: this.changes,
                    timestamp: new Date().toISOString()
                });
            }
        }
    );
});

// 7. Delete contact
app.delete('/api/contacts/:id', (req, res) => {
    const { id } = req.params;
    
    console.log(`🗑️ Deleting contact ${id}`);
    
    db.run('DELETE FROM contacts WHERE id = ?', [id], function(err) {
        if (err) {
            console.error('❌ Error deleting contact:', err);
            res.status(500).json({ 
                success: false, 
                error: err.message 
            });
        } else {
            console.log(`✅ Contact ${id} deleted, changes: ${this.changes}`);
            res.json({ 
                success: true, 
                message: 'Contact deleted',
                changes: this.changes,
                timestamp: new Date().toISOString()
            });
        }
    });
});

// 8. Health check
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'healthy',
        timestamp: new Date().toISOString(),
        database: 'connected'
    });
});

// 9. Get single contact by ID
app.get('/api/contacts/:id', (req, res) => {
    const { id } = req.params;
    
    db.get('SELECT * FROM contacts WHERE id = ?', [id], (err, row) => {
        if (err) {
            res.status(500).json({ 
                success: false, 
                error: err.message 
            });
        } else if (!row) {
            res.status(404).json({ 
                success: false, 
                error: 'Contact not found' 
            });
        } else {
            res.json({ 
                success: true, 
                data: row 
            });
        }
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`
    🚀 ========================================
    🚀 Backend Server Started Successfully!
    🚀 ========================================
    📍 Server URL: http://localhost:${PORT}
    
    📊 Available Endpoints:
    📍 Health Check: http://localhost:${PORT}/api/health
    📍 Test Route:   http://localhost:${PORT}/api/test
    📍 Submit Form:  http://localhost:${PORT}/api/contact
    📍 Get Contacts: http://localhost:${PORT}/api/contacts
    📍 Admin Login:  http://localhost:${PORT}/api/admin/login
    📍 Stats:        http://localhost:${PORT}/api/stats
    
    👤 Default Admin Credentials:
    👤 Employee ID: admin123
    🔑 Password:    password123
    
    ⚠️  Make sure frontend is running on:
    🔗 http://127.0.0.1:5500 or http://localhost:5500
    `);
});

// Handle uncaught errors
process.on('uncaughtException', (err) => {
    console.error('❌ Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});