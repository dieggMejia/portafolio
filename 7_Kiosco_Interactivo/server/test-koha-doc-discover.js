const axios = require('axios');
const https = require('https');
require('dotenv').config();

const KOHA_API_URL = process.env.KOHA_API_URL;
const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function findSpec() {
    const variants = [
        '/.json',
        '/.openapi.json',
        '/.swagger.json',
        '/openapi/v1.json',
        '/swagger/v1.json',
        '/.index.json'
    ];

    for (const v of variants) {
        try {
            const res = await axios.get(`${KOHA_API_URL}${v}`, { httpsAgent, timeout: 5000 });
            console.log(`FOUND ${v}: ${res.status} (Length: ${JSON.stringify(res.data).length})`);
            if (res.status === 200) {
                const paths = Object.keys(res.data.paths || {});
                console.log('Sample Paths:', paths.slice(0, 5));
                const circ = paths.filter(p => p.includes('circ') || p.includes('check'));
                console.log('Circulation Paths:', circ);
                break;
            }
        } catch (e) {
            console.log(`${v}: ${e.response?.status || 'Error'}`);
        }
    }
}

findSpec();
