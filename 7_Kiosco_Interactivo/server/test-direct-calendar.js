/**
 * Test direct access to a specific calendar ID.
 * Sometimes calendars shared with service accounts don't show up in calendarList.list()
 * but are still accessible via their ID.
 */
require('dotenv').config();
const { google } = require('googleapis');
const path = require('path');

async function testDirectAccess() {
    const auth = new google.auth.GoogleAuth({
        keyFile: path.join(__dirname, 'src', 'google-auth.json'),
        scopes: ['https://www.googleapis.com/auth/calendar.readonly']
    });

    const calendar = google.calendar({ version: 'v3', auth });
    const calendarId = 'bibliouees.central@gmail.com';

    console.log(`=== Testing Direct Access to: ${calendarId} ===\n`);

    try {
        const metadata = await calendar.calendars.get({ calendarId });
        console.log('✅ Success! Calendar metadata found:');
        console.log(`Summary: ${metadata.data.summary}`);
        console.log(`Timezone: ${metadata.data.timeZone}`);
        console.log('');

        // Fetch events for the next 48 hours to catch ANY sync
        const now = new Date();
        const fortyEightHoursAhead = new Date(now.getTime() + 48 * 60 * 60000);

        console.log(`Searching all events from ${now.toISOString()} to ${fortyEightHoursAhead.toISOString()}...`);

        const events = await calendar.events.list({
            calendarId,
            timeMin: now.toISOString(),
            timeMax: fortyEightHoursAhead.toISOString(),
            singleEvents: true,
            orderBy: 'startTime',
            maxResults: 100
        });

        const items = events.data.items || [];
        if (items.length > 0) {
            console.log(`📌 Today's events (${items.length}):`);
            for (const event of items) {
                const start = event.start?.dateTime || event.start?.date;
                const end = event.end?.dateTime || event.end?.date;
                console.log(`- "${event.summary}" | ${start} -> ${end}`);
            }
        } else {
            console.log('📅 No events found for today.');
        }
    } catch (error) {
        console.error('❌ Error accessing calendar:', error.message);
        if (error.message.includes('Not Found')) {
            console.log('\nPossible causes:');
            console.log('1. The calendar ID is incorrect.');
            console.log('2. The calendar has NOT been shared with the service account email.');
            console.log(`Service Account Email: kiosco-api@kiosco-biblioteca-salas.iam.gserviceaccount.com`);
        }
    }
}

testDirectAccess();
