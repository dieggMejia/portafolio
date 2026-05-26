/**
 * Comprehensive discovery of all accessible calendars.
 */
require('dotenv').config();
const { google } = require('googleapis');
const path = require('path');

async function discoverAll() {
    const auth = new google.auth.GoogleAuth({
        keyFile: path.join(__dirname, 'src', 'google-auth.json'),
        scopes: ['https://www.googleapis.com/auth/calendar.readonly']
    });

    const calendar = google.calendar({ version: 'v3', auth });

    console.log('=== Comprehensive Calendar Discovery ===\n');

    try {
        // Try to list calendars that the service account has added to its list
        const list = await calendar.calendarList.list({
            showHidden: true,
            minAccessRole: 'reader'
        });

        const items = list.data.items || [];
        if (items.length > 0) {
            console.log(`✅ Found ${items.length} calendars in list:`);
            items.forEach(c => {
                console.log(`- Name: ${c.summary} | ID: ${c.id} | Access: ${c.accessRole}`);
            });
        } else {
            console.log('⚠️ No calendars found in calendarList.');
            console.log('This usually means the calendars are shared but not "added" to the service account collection.');
        }

        // Try to check the primary directly
        const primary = await calendar.calendars.get({ calendarId: 'primary' });
        console.log(`\nPrimary Calendar: ${primary.data.summary} (${primary.data.id})`);

    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

discoverAll();
