const axios = require('axios');

async function testRefactor() {
    console.log('Testing refactored flow (No local Student table)...');

    const cip = '2023010846'; // Valid CIP

    try {
        // 1. Test Student Lookup (Should proxy to API)
        console.log(`\n1. Testing GET /api/students/${cip}...`);
        const studentRes = await axios.get(`http://localhost:3001/api/students/${cip}`);
        console.log('✅ Student Data:', studentRes.data);

        if (!studentRes.data.fullName || !studentRes.data.career) {
            console.error('❌ Missing student data!');
            return;
        }

        // 2. Get Area
        const areasRes = await axios.get('http://localhost:3001/api/access/areas');
        const areaId = areasRes.data.areas[0].id;
        console.log(`\n2. Using Area ID: ${areaId}`);

        // 3. Register Access
        console.log(`\n3. Testing POST /api/access...`);
        const accessRes = await axios.post('http://localhost:3001/api/access', {
            cip: cip,
            areaId: areaId
        });
        console.log('✅ Access Registered:', accessRes.data);

        // 4. Verify Admin Report (Should have data from AccessLog)
        console.log(`\n4. Testing GET /api/admin/reports/recent...`);
        const reportRes = await axios.get('http://localhost:3001/api/admin/reports/recent?limit=1');
        const log = reportRes.data[0];
        console.log('✅ Recent Log:', log);

        if (log.studentCip === cip && log.studentName === studentRes.data.fullName) {
            console.log('🎉 SUCCESS: Data stored correctly in AccessLog!');
        } else {
            console.error('❌ Mismatch in stored data:', log);
        }

    } catch (error) {
        if (error.response) {
            console.error('❌ Error:', error.response.status, error.response.data);
        } else {
            console.error('❌ Error:', error.message);
        }
    }
}

testRefactor();
