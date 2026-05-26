const { google } = require('googleapis');
const path = require('path');
const fs = require('fs');

const CREDENTIALS_PATH = path.join(__dirname, 'src', 'google-auth.json');
const credentials = JSON.parse(fs.readFileSync(CREDENTIALS_PATH));

async function discover() {
    console.log('=== Discovering Calendars (Universal Scan) ===\n');
    console.log(`Service Account: ${credentials.client_email}\n`);

    const auth = new google.auth.GoogleAuth({
        keyFile: CREDENTIALS_PATH,
        scopes: ['https://www.googleapis.com/auth/calendar.readonly']
    });

    const calendar = google.calendar({ version: 'v3', auth });

    try {
        // 1. Try to list all calendars in the calendar list
        console.log('--- Probing calendarList.list() ---');
        const listResponse = await calendar.calendarList.list({
            showHidden: true,
            minAccessRole: 'reader'
        });

        const calendars = listResponse.data.items || [];
        if (calendars.length > 0) {
            console.log(`✅ Found ${calendars.length} calendars in list:`);
            for (const cal of calendars) {
                console.log(`\nName: ${cal.summary}`);
                console.log(`ID: ${cal.id}`);
                console.log(`Role: ${cal.accessRole}`);

                // Fetch today's events for this calendar
                const now = new Date();
                const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                const events = await calendar.events.list({
                    calendarId: cal.id,
                    timeMin: startOfDay.toISOString(),
                    singleEvents: true,
                    orderBy: 'startTime',
                    maxResults: 5
                });

                const items = events.data.items || [];
                if (items.length > 0) {
                    console.log(`   📌 Events today: ${items.length}`);
                    items.forEach(e => console.log(`   - ${e.summary} (${e.start?.dateTime || e.start?.date})`));
                } else {
                    console.log('   📅 No events found today.');
                }
            }
        } else {
            console.log('⚠️  No calendars visible in calendarList.list().\n');

            // 2. Try to probe the primary calendar of the service account itself (usually empty)
            console.log('--- Probing ID: "primary" (Service Account Self) ---');
            try {
                const selfCal = await calendar.calendars.get({ calendarId: 'primary' });
                console.log(`Service Account primary: ${selfCal.data.summary} (${selfCal.data.id})\n`);
            } catch (e) { }

            // 3. Try to probe the user's primary calendar directly
            const targetPrimary = 'bibliouees.central@gmail.com';
            console.log(`--- Probing ID: "${targetPrimary}" ---`);
            try {
                const targetCal = await calendar.calendars.get({ calendarId: targetPrimary });
                console.log(`✅ Direct access to ${targetPrimary} SUCCESSFUL!`);
                console.log(`Summary: ${targetCal.data.summary}`);

                // Check events
                const events = await calendar.events.list({
                    calendarId: targetPrimary,
                    timeMin: new Date().toISOString(),
                    maxResults: 5
                });
                console.log(`Events count: ${events.data.items?.length || 0}`);
            } catch (e) {
                console.log(`❌ No direct access to ${targetPrimary}: ${e.message}`);
                console.log('\nThis means the calendar has NOT been shared with the service account yet.');
            }
        }
    } catch (error) {
        console.error('\n❌ Global Error:', error.message);
    }
}

discover();
