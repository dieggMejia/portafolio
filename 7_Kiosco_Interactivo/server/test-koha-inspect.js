const axios = require('axios');
const https = require('https');
require('dotenv').config();

const KOHA_API_URL = process.env.KOHA_API_URL;
const KOHA_CLIENT_ID = process.env.KOHA_CLIENT_ID;
const KOHA_CLIENT_SECRET = process.env.KOHA_CLIENT_SECRET;

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function inspectCheckouts() {
    try {
        const authResponse = await axios.post(`${KOHA_API_URL}/oauth/token`,
            new URLSearchParams({ grant_type: 'client_credentials', client_id: KOHA_CLIENT_ID, client_secret: KOHA_CLIENT_SECRET }).toString(),
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, httpsAgent }
        );
        const token = authResponse.data.access_token;
        const client = axios.create({ baseURL: KOHA_API_URL, headers: { Authorization: `Bearer ${token}` }, httpsAgent });

        console.log('--- Inspecting GET /checkouts ---');
        try {
            const res = await client.get('/checkouts', { params: { _limit: 1 } });
            console.log('Sample Checkout:', JSON.stringify(res.data[0], null, 2));
        } catch (e) {
            console.log('GET /checkouts failed:', e.response?.status);
        }

        console.log('\n--- Searching for return/checkin endpoints ---');
        // Sometimes it is /checkouts/{checkout_id}/return
        const paths = [
            '/returns',
            '/checkin',
            '/checkins'
        ];
        for (const p of paths) {
            try {
                const res = await client.get(p);
                console.log(`GET ${p}: ${res.status}`);
            } catch (e) {
                console.log(`GET ${p}: ${e.response?.status}`);
            }
        }

    } catch (error) {
        console.error('Error:', error.message);
    }
}

inspectCheckouts();
