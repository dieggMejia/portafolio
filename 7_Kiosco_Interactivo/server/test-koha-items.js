const axios = require('axios');
const https = require('https');
require('dotenv').config();

const KOHA_API_URL = process.env.KOHA_API_URL;
const KOHA_CLIENT_ID = process.env.KOHA_CLIENT_ID;
const KOHA_CLIENT_SECRET = process.env.KOHA_CLIENT_SECRET;

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function debugItems() {
    try {
        const authResponse = await axios.post(`${KOHA_API_URL}/oauth/token`,
            new URLSearchParams({ grant_type: 'client_credentials', client_id: KOHA_CLIENT_ID, client_secret: KOHA_CLIENT_SECRET }).toString(),
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, httpsAgent }
        );
        const token = authResponse.data.access_token;
        const client = axios.create({ baseURL: KOHA_API_URL, headers: { Authorization: `Bearer ${token}` }, httpsAgent });

        console.log('--- Testing Items Search with filter ---');
        // Some Koha versions use q={"barcode":"..."}
        const queries = [
            '/items?barcode=14000027',
            '/items?barcode=14000028',
            '/items?external_id=14000028',
            '/items' // Just get some
        ];

        for (const q of queries) {
            try {
                const res = await client.get(q);
                console.log(`GET ${q}: ${res.status} - Count: ${Array.isArray(res.data) ? res.data.length : 'N/A'}`);
                if (Array.isArray(res.data) && res.data.length > 0) {
                    console.log('First Item Snippet:', JSON.stringify(res.data[0]).substring(0, 200));
                    break;
                }
            } catch (e) {
                console.log(`GET ${q}: ${e.response?.status} ${JSON.stringify(e.response?.data)}`);
            }
        }

        console.log('\n--- Checking Documentation ---');
        const docs = ['/.html', '/openapi.json', '/swagger.json'];
        for (const d of docs) {
            try {
                const res = await axios.get(`${KOHA_API_URL}${d}`, { httpsAgent, timeout: 5000 });
                console.log(`${d}: ${res.status} (Length: ${res.data.length || 'N/A'})`);
            } catch (e) {
                console.log(`${d}: ${e.response?.status || 'Error'}`);
            }
        }

    } catch (error) {
        console.error('Error:', error.message);
    }
}

debugItems();
