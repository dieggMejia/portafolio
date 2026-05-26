const axios = require('axios');
const https = require('https');
const fs = require('fs');
require('dotenv').config();

const KOHA_API_URL = process.env.KOHA_API_URL;
const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function getSpec() {
    try {
        console.log('Fetching openapi.json from:', `${KOHA_API_URL}/openapi.json`);
        const res = await axios.get(`${KOHA_API_URL}/openapi.json`, { httpsAgent });
        console.log('Success! Status:', res.status);
        fs.writeFileSync('koha-spec-v1.json', JSON.stringify(res.data, null, 2));

        console.log('--- Paths in Spec ---');
        console.log(Object.keys(res.data.paths).filter(p => !p.includes('{id}') && (p.includes('check') || p.includes('return'))));

        if (res.data.paths['/checkouts']) {
            console.log('\n--- Methods for /checkouts ---');
            console.log(Object.keys(res.data.paths['/checkouts']));
        }

    } catch (e) {
        console.error('Error:', e.message);
        if (e.response) {
            console.error('Status:', e.response.status);
            // If 404, maybe it's just /openapi.json at the root?
            try {
                const rootUrl = KOHA_API_URL.replace('/api/v1', '');
                console.log('Trying root url:', `${rootUrl}/openapi.json`);
                const res2 = await axios.get(`${rootUrl}/openapi.json`, { httpsAgent });
                console.log('Success at root!');
                fs.writeFileSync('koha-spec-root.json', JSON.stringify(res2.data, null, 2));
            } catch (e2) {
                console.error('Root failed too:', e2.message);
            }
        }
    }
}

getSpec();
