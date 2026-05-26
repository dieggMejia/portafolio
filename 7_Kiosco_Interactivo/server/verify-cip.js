require('dotenv').config();
const { getStudentByCip } = require('./src/services/universityApi');

async function check(cip) {
    console.log(`Checking CIP: ${cip}...`);
    const result = await getStudentByCip(cip);
    if (result) {
        console.log(`✅ Valid: ${result.fullName}`);
    } else {
        console.log(`❌ Invalid or Not Found`);
    }
}

async function run() {
    await check('2023010343'); // From screenshot
    await check('2023010846'); // Known valid
}

run();
