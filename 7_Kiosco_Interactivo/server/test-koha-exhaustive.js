const axios = require('axios');
const https = require('https');
require('dotenv').config();

const KOHA_API_URL = process.env.KOHA_API_URL;
const KOHA_CLIENT_ID = process.env.KOHA_CLIENT_ID;
const KOHA_CLIENT_SECRET = process.env.KOHA_CLIENT_SECRET;

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function exhaustiveDiscovery() {
    try {
        const authResponse = await axios.post(`${KOHA_API_URL}/oauth/token`,
            new URLSearchParams({ grant_type: 'client_credentials', client_id: KOHA_CLIENT_ID, client_secret: KOHA_CLIENT_SECRET }).toString(),
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, httpsAgent }
        );
        const token = authResponse.data.access_token;
        const client = axios.create({ baseURL: KOHA_API_URL, headers: { Authorization: `Bearer ${token}` }, httpsAgent });

        const bases = ['/checkouts', '/checkout', '/checkins', '/checkin', '/return', '/returns', '/circulation'];
        const subpaths = ['', '/checkout', '/checkin', '/return'];

        console.log('--- Testing Permutations (POST) ---');
        for (const b of bases) {
            for (const s of subpaths) {
                const path = b + s;
                try {
                    // Just dummy POST to check for 404 vs others
                    const res = await client.post(path, {});
                    console.log(`POST ${path}: ${res.status}`);
                } catch (e) {
                    if (e.response?.status !== 404) {
                        console.log(`POST ${path}: ${e.response?.status} !! Found something !!`);
                    }
                }
            }
        }

        console.log('\n--- Testing Nested (POST) ---');
        const nested = [
            '/patrons/25229/checkouts',
            '/patrons/25229/checkout',
            '/items/77179/checkouts',
            '/items/77179/checkout'
        ];
        for (const p of nested) {
            try {
                await client.post(p, {});
            } catch (e) {
                if (e.response?.status !== 404) {
                    console.log(`POST ${p}: ${e.response?.status} !! Found something !!`);
                }
            }
        }

    } catch (error) {
        console.error('Error:', error.message);
    }
}

exhaustiveDiscovery();
