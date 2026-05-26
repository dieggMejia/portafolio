const axios = require('axios');
const https = require('https');
require('dotenv').config();

const KOHA_API_URL = process.env.KOHA_API_URL;
const KOHA_CLIENT_ID = process.env.KOHA_CLIENT_ID;
const KOHA_CLIENT_SECRET = process.env.KOHA_CLIENT_SECRET;

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function checkOptions() {
    try {
        const authResponse = await axios.post(`${KOHA_API_URL}/oauth/token`,
            new URLSearchParams({ grant_type: 'client_credentials', client_id: KOHA_CLIENT_ID, client_secret: KOHA_CLIENT_SECRET }).toString(),
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, httpsAgent }
        );
        const token = authResponse.data.access_token;
        const client = axios.create({ baseURL: KOHA_API_URL, headers: { Authorization: `Bearer ${token}` }, httpsAgent });

        console.log('--- OPTIONS /checkouts ---');
        try {
            const res = await client.options('/checkouts');
            console.log('Allow Header:', res.headers.allow || 'N/A');
            console.log('Status:', res.status);
        } catch (e) {
            console.log('OPTIONS failed:', e.response?.status);
        }

        console.log('\n--- Searching for sub-routes ---');
        const subs = ['/checkouts', '/patrons/25229/checkouts', '/items/77179/checkouts'];
        for (const s of subs) {
            try {
                const res = await client.get(s);
                console.log(`GET ${s}: ${res.status}`);
            } catch (e) {
                console.log(`GET ${s}: ${e.response?.status}`);
            }
        }

    } catch (error) {
        console.error('Error:', error.message);
    }
}

checkOptions();
