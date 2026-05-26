const axios = require('axios');
const https = require('https');
const fs = require('fs');
require('dotenv').config();

const KOHA_API_URL = process.env.KOHA_API_URL;
const KOHA_CLIENT_ID = process.env.KOHA_CLIENT_ID;
const KOHA_CLIENT_SECRET = process.env.KOHA_CLIENT_SECRET;

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function getAuthorizedSpec() {
    try {
        const authResponse = await axios.post(`${KOHA_API_URL}/oauth/token`,
            new URLSearchParams({ grant_type: 'client_credentials', client_id: KOHA_CLIENT_ID, client_secret: KOHA_CLIENT_SECRET }).toString(),
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, httpsAgent }
        );
        const token = authResponse.data.access_token;
        const client = axios.create({ baseURL: KOHA_API_URL, headers: { Authorization: `Bearer ${token}` }, httpsAgent });

        console.log('Fetching /.json with auth...');
        const res = await client.get('/.json');
        console.log('Success! Length:', JSON.stringify(res.data).length);

        fs.writeFileSync('koha-full-spec.json', JSON.stringify(res.data, null, 2));

        const paths = Object.keys(res.data.paths || {});
        // Focus on circulation
        const circ = paths.filter(p =>
            p.includes('checkout') ||
            p.includes('checkin') ||
            p.includes('return') ||
            p.includes('issue') ||
            p.includes('circulation')
        );
        console.log('--- Circulation Related Paths ---');
        console.log(circ);

        for (const p of circ) {
            console.log(`\nPath: ${p}`);
            console.log('Methods:', Object.keys(res.data.paths[p]));
            // Show operationId
            for (const m of Object.keys(res.data.paths[p])) {
                console.log(`  ${m.toUpperCase()}: ${res.data.paths[p][m].operationId || 'N/A'}`);
            }
        }

    } catch (error) {
        console.error('Error:', error.message);
        if (error.response) console.error('Status:', error.response.status);
    }
}

getAuthorizedSpec();
