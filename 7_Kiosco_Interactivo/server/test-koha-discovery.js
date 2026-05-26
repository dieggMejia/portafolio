const axios = require('axios');
const https = require('https');
require('dotenv').config();

const KOHA_API_URL = process.env.KOHA_API_URL;
const KOHA_CLIENT_ID = process.env.KOHA_CLIENT_ID;
const KOHA_CLIENT_SECRET = process.env.KOHA_CLIENT_SECRET;

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function discoverKoha() {
    try {
        console.log('--- Auth ---');
        const authResponse = await axios.post(
            `${KOHA_API_URL}/oauth/token`,
            new URLSearchParams({
                grant_type: 'client_credentials',
                client_id: KOHA_CLIENT_ID,
                client_secret: KOHA_CLIENT_SECRET
            }).toString(),
            {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                httpsAgent
            }
        );
        const token = authResponse.data.access_token;
        const client = axios.create({
            baseURL: KOHA_API_URL,
            headers: { Authorization: `Bearer ${token}` },
            httpsAgent
        });

        const endpoints = [
            '/checkouts',
            '/checkins',
            '/return',
            '/circulation/checkouts',
            '/circulation/checkins',
            '/items',
            '/libraries'
        ];

        console.log('\n--- Testing Endpoints (GET) ---');
        for (const ep of endpoints) {
            try {
                const res = await client.get(ep);
                console.log(`GET ${ep}: ${res.status} (Found)`);
            } catch (e) {
                console.log(`GET ${ep}: ${e.response?.status || 'Error'}`);
            }
        }

        console.log('\n--- Testing Endpoints (POST) ---');
        for (const ep of endpoints) {
            try {
                // Try empty post to see if it's 404 or something else (400/422)
                const res = await client.post(ep, {});
                console.log(`POST ${ep}: ${res.status}`);
            } catch (e) {
                console.log(`POST ${ep}: ${e.response?.status || 'Error'}`);
            }
        }

        console.log('\n--- Testing Items Search ---');
        try {
            const itemRes = await client.get('/items', { params: { barcode: '14000028' } });
            console.log('Item Search Result:', JSON.stringify(itemRes.data, null, 2));
        } catch (e) {
            console.error('Item Search Error:', e.response?.status, e.response?.data || e.message);
        }

    } catch (error) {
        console.error('General Error:', error.message);
    }
}

discoverKoha();
