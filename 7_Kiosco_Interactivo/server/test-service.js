require('dotenv').config();
const { getStudentByCip } = require('./src/services/universityApi');

async function test() {
    console.log('Testing University API Service...');
    console.log('URL:', process.env.UNIVERSITY_API_URL);
    // Don't log full keys for security, just check presence
    console.log('User present:', !!process.env.UNIVERSITY_API_USER);
    console.log('Key present:', !!process.env.UNIVERSITY_API_KEY);

    const cip = '2023010841'; // The one that failed for the user
    console.log(`Searching for ${cip}...`);

    const result = await getStudentByCip(cip);
    console.log('Result:', result);
}

test();
