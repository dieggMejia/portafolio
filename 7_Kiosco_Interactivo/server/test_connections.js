require('dotenv').config();
const universityApi = require('./src/services/universityApi');
const kohaService = require('./src/services/kohaService');
const googleCalendarService = require('./src/services/googleCalendarService');

async function verifyAll() {
    console.log('🚀 Starting Kiosk API Verification...');
    console.log('-----------------------------------');

    // 1. University API
    try {
        const testCip = '2023010343';
        console.log(`📡 Testing University API (CIP: ${testCip})...`);
        const student = await universityApi.getStudentByCip(testCip);
        if (student) {
            console.log('✅ University API: WORKING');
            console.log(`   Student: ${student.fullName} (${student.career})`);
        } else {
            console.log('❌ University API: FAILED (Student not found or API error)');
        }
    } catch (err) {
        const errorMsg = err.response ? `${err.response.status} ${JSON.stringify(err.response.data)}` : err.message;
        console.log(`❌ University API: ERROR - ${errorMsg}`);
    }

    console.log('-----------------------------------');

    // 2. Koha REST API (OAuth2 + Records)
    try {
        console.log('🔑 Testing Koha REST API...');
        const count = await kohaService.getUserLoanCount('2023010343');
        if (count !== -1) {
            console.log('✅ Koha REST API: WORKING');
            console.log(`   Active loans for test user: ${count}`);
        } else {
            console.log('❌ Koha REST API: FAILED (Possible OAuth2 or API issue)');
        }
    } catch (err) {
        const errorMsg = err.response ? `${err.response.status} ${JSON.stringify(err.response.data)}` : err.message;
        console.log(`❌ Koha REST API: ERROR - ${errorMsg}`);
    }

    console.log('-----------------------------------');

    // 3. Koha Staff Interface (Form Login)
    try {
        console.log('📚 Testing Koha Staff Interface Login...');
        // We use checkin with a fake barcode just to trigger the login flow
        const res = await kohaService.checkinItem('00000000');
        if (res.success || res.message.includes('not checked out')) {
            console.log('✅ Koha Staff Interface: WORKING (Authentication successful)');
        } else {
            console.log(`❌ Koha Staff Interface: FAILED - ${res.message}`);
        }
    } catch (err) {
        console.log(`❌ Koha Staff Interface: ERROR - ${err.message}`);
    }

    console.log('-----------------------------------');

    // 4. Google Calendar API
    try {
        console.log('📅 Testing Google Calendar API...');
        const rooms = await googleCalendarService.getRoomAvailability();
        if (rooms && rooms.length > 0) {
            console.log('✅ Google Calendar API: WORKING');
            console.log(`   Found ${rooms.length} room statuses.`);
        } else {
            console.log('❌ Google Calendar API: FAILED (No rooms returned, check google-auth.json)');
        }
    } catch (err) {
        console.log(`❌ Google Calendar API: ERROR - ${err.message}`);
    }

    console.log('-----------------------------------');
    console.log('🏁 Verification Finished.');
}

verifyAll();
