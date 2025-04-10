const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env.local') });
const sql = require('mssql');
const fs = require('fs');

const config = {
    server: process.env.AZURE_SQL_SERVER,
    database: process.env.AZURE_SQL_DATABASE,
    authentication: {
        type: 'azure-active-directory-default'
    },
    options: {
        encrypt: true,
        trustServerCertificate: false
    }
};

async function executeSQL() {
    try {
        console.log('Connecting to database...');
        await sql.connect(config);
        console.log('Connected successfully');

        const sqlScript = fs.readFileSync(path.join(__dirname, 'init.sql'), 'utf8');
        const queries = sqlScript.split(';').filter(query => query.trim());

        for (const query of queries) {
            if (query.trim()) {
                try {
                    await sql.query(query);
                    console.log('Successfully executed query:', query.substring(0, 50) + '...');
                } catch (err) {
                    console.error('Error executing query:', query.substring(0, 50) + '...');
                    console.error('Error details:', err.message);
                }
            }
        }

        console.log('All queries executed successfully');
    } catch (err) {
        console.error('Database error:', err);
    } finally {
        await sql.close();
    }
}

executeSQL();
