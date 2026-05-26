const axios = require('axios');
const https = require('https');
require('dotenv').config();

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function inspectData() {
    try {
        const authResponse = await axios.post('https://biblioteca.uees.edu.sv:801/api/v1/oauth/token',
            new URLSearchParams({
                grant_type: 'client_credentials',
                client_id: process.env.KOHA_CLIENT_ID,
                client_secret: process.env.KOHA_CLIENT_SECRET
            }).toString(),
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, httpsAgent }
        );
        const token = authResponse.data.access_token;
        const client = axios.create({
            baseURL: 'https://biblioteca.uees.edu.sv:801/api/v1',
            headers: { Authorization: `Bearer ${token}` },
            httpsAgent
        });

        console.log('--- Fetching Checkouts (raw) ---');
        const res = await client.get('/checkouts');
        console.log('Count:', res.data.length);
        if (res.data.length > 0) {
            console.log('First Checkout Keys:', Object.keys(res.data[0]));
            console.log('Sample Record:', JSON.stringify(res.data[0], null, 2));
        }

        console.log('\n--- Checking allowed methods for /checkouts ---');
        try {
            const options = await client.options('/checkouts');
            console.log('Allow:', options.headers.allow);
        } catch (e) {
            console.log('OPTIONS failed:', e.response?.status);
        }

    } catch (error) {
        console.error('Error:', error.message);
    }
}

inspectData();
