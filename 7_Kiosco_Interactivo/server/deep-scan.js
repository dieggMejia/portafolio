/**
 * Deep scan for all accessible events.
 * Tries to find events even in secondary calendars.
 */
require('dotenv').config();
const { google } = require('googleapis');
const path = require('path');

async function deepScan() {
    const auth = new google.auth.GoogleAuth({
        keyFile: path.join(__dirname, 'src', 'google-auth.json'),
        scopes: ['https://www.googleapis.com/auth/calendar.readonly']
    });

    const calendar = google.calendar({ version: 'v3', auth });

    console.log('=== Deep Scan for Events ===\n');

    // 1. List all calendars again, but check for "Primary" vs others
    try {
        const calendarList = await calendar.calendarList.list();
        const calendars = calendarList.data.items || [];

        if (calendars.length === 0) {
            console.log('⚠️ No calendars in list. Trying common IDs directly...');
            calendars.push({ id: 'primary', summary: 'Primary' });
            calendars.push({ id: 'bibliouees.central@gmail.com', summary: 'Default' });
        }

        for (const cal of calendars) {
            console.log(`\nScanning Calendar: ${cal.summary} (${cal.id})`);

            const now = new Date();
            const startOfRange = new Date(now.getTime() - 1 * 60 * 60000); // 1h ago
            const endOfRange = new Date(now.getTime() + 12 * 60 * 60000); // 12h ahead

            try {
                const events = await calendar.events.list({
                    calendarId: cal.id,
                    timeMin: startOfRange.toISOString(),
                    timeMax: endOfRange.toISOString(),
                    singleEvents: true,
                    orderBy: 'startTime'
                });

                const items = events.data.items || [];
                if (items.length > 0) {
                    console.log(`✅ Found ${items.length} events:`);
                    items.forEach(e => {
                        console.log(`   - "${e.summary}" [${e.start?.dateTime} -> ${e.end?.dateTime}]`);
                    });
                } else {
                    console.log('   (No events today)');
                }
            } catch (err) {
                console.log(`   ❌ Error: ${err.message}`);
            }
        }
    } catch (error) {
        console.error('❌ Global Error:', error.message);
    }
}

deepScan();
