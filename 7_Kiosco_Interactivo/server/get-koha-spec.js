const axios = require('axios');
const https = require('https');
const fs = require('fs');

const KOHA_API_URL = process.env.KOHA_API_URL || 'https://biblioteca.uees.edu.sv:801/api/v1';
const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function getSpec() {
    try {
        console.log('Fetching openapi.json...');
        const res = await axios.get(`${KOHA_API_URL}/openapi.json`, { httpsAgent });
        const spec = res.data;

        console.log('--- Paths ---');
        const paths = Object.keys(spec.paths);
        console.log(paths.filter(p => p.includes('checkout') || p.includes('checkin') || p.includes('return') || p.includes('circulation')));

        fs.writeFileSync('koha-spec.json', JSON.stringify(spec, null, 2));
        console.log('Spec saved to koha-spec.json');

        // Check specifically for /checkouts and its methods
        if (spec.paths['/checkouts']) {
            console.log('\n--- /checkouts definition ---');
            console.log(Object.keys(spec.paths['/checkouts']));
        }

    } catch (e) {
        console.error('Error:', e.message);
        if (e.response) console.error('Status:', e.response.status);
    }
}

getSpec();
