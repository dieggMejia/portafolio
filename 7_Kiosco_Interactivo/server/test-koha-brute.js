const axios = require('axios');
const https = require('https');
require('dotenv').config();

const KOHA_API_URL = process.env.KOHA_API_URL;
const KOHA_CLIENT_ID = process.env.KOHA_CLIENT_ID;
const KOHA_CLIENT_SECRET = process.env.KOHA_CLIENT_SECRET;

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function bruteForceEndpoints() {
    try {
        const authResponse = await axios.post(`${KOHA_API_URL}/oauth/token`,
            new URLSearchParams({
                grant_type: 'client_credentials',
                client_id: KOHA_CLIENT_ID,
                client_secret: KOHA_CLIENT_SECRET
            }).toString(),
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, httpsAgent }
        );
        const token = authResponse.data.access_token;
        const client = axios.create({
            baseURL: KOHA_API_URL,
            headers: { Authorization: `Bearer ${token}` },
            httpsAgent
        });

        const keywords = [
            'checkouts', 'checkout', 'issues', 'issue', 'loans', 'loan',
            'circulation', 'circ', 'checkins', 'checkin', 'returns', 'return',
            'check_out', 'check_in', 'renewals', 'renew', 'holds', 'hold',
            'reserve', 'reserves', 'patrons', 'items', 'biblios'
        ];

        console.log('--- Brute-forcing POST endpoints (skipping 404) ---');
        for (const kw of keywords) {
            const paths = [`/${kw}`, `/circulation/${kw}`, `/patrons/25229/${kw}`];
            for (const p of paths) {
                try {
                    const res = await client.post(p, {});
                    console.log(`POST ${p}: ${res.status} !! SUCCESS or OTHER !!`);
                } catch (e) {
                    const status = e.response?.status;
                    if (status !== 404) {
                        console.log(`POST ${p}: ${status} (${JSON.stringify(e.response?.data).substring(0, 50)})`);
                    }
                }
            }
        }

    } catch (error) {
        console.error('Error:', error.message);
    }
}

bruteForceEndpoints();
