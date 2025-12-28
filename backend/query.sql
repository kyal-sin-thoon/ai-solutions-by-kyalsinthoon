-- Show all tables
SELECT name FROM sqlite_master WHERE type='table';

-- Show contacts table structure
PRAGMA table_info(contacts);

-- Count total contacts
SELECT COUNT(*) as total_contacts FROM contacts;

-- View all contacts
SELECT * FROM contacts;

-- View contacts with their status
SELECT 
    id,
    fullName,
    email,
    status,
    submissionDate,
    serviceInterest
FROM contacts 
ORDER BY submissionDate DESC 
LIMIT 10;

-- Check contact status distribution
SELECT 
    status,
    COUNT(*) as count,
    ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM contacts), 2) as percentage
FROM contacts 
GROUP BY status;