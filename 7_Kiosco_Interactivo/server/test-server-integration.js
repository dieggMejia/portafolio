const axios = require('axios');

async function testServer() {
    console.log('Testing full server integration...');
    try {
        // First get an area ID to use
        const areasRes = await axios.get('http://localhost:3001/api/access/areas');
        if (areasRes.data.areas.length === 0) {
            console.error('❌ No areas found to test with.');
            return;
        }
        const areaId = areasRes.data.areas[0].id; // Use first available area
        const cip = '2023010343'; // The one reported as failing

        console.log(`Testing Student Lookup: GET /api/students/${cip}`);
        const studentRes = await axios.get(`http://localhost:3001/api/students/${cip}`);
        console.log('✅ Student found:', studentRes.data);

        console.log(`Sending request to /api/access with CIP: ${cip}, AreaID: ${areaId}`);

        const response = await axios.post('http://localhost:3001/api/access', {
            cip: cip,
            areaId: areaId
        });

        console.log('✅ Access granted:', response.data);
    } catch (error) {
        if (error.response) {
            console.error('❌ Server responded with error:', error.response.status, error.response.data);
        } else {
            console.error('❌ Request failed:', error.message);
        }
    }
}

testServer();
