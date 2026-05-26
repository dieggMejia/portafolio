/**
 * Try to read ACL of the primary calendar to see who else has access.
 */
require('dotenv').config();
const { google } = require('googleapis');
const path = require('path');

async function checkACL() {
    const auth = new google.auth.GoogleAuth({
        keyFile: path.join(__dirname, 'src', 'google-auth.json'),
        scopes: ['https://www.googleapis.com/auth/calendar.readonly']
    });

    const calendar = google.calendar({ version: 'v3', auth });
    const calendarId = 'bibliouees.central@gmail.com';

    console.log(`=== Checking ACL for: ${calendarId} ===\n`);

    try {
        const acl = await calendar.acl.list({ calendarId });
        console.log('✅ Success! Found ACL items:');
        acl.data.items.forEach(item => {
            console.log(`- Type: ${item.scope.type} | Value: ${item.scope.value} | Role: ${item.role}`);
        });
    } catch (error) {
        console.error('❌ Error reading ACL:', error.message);
        console.log('This usually means the service account doesn\'t have "Manage" permissions on the calendar.');
    }
}

checkACL();
