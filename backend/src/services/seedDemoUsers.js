const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { ROLE_MSP_MAP } = require("../utils/roleMap");

const DEMO_PASSWORD = "Test@123";

const DEMO_USERS = [
  { name: "Patient Demo", email: "patient@test.com", role: "patient" },
  { name: "Doctor Demo", email: "doctor@test.com", role: "doctor" },
  { name: "Lab Demo", email: "lab@test.com", role: "lab" },
  { name: "Pharmacy Demo", email: "pharmacy@test.com", role: "pharmacy" },
  { name: "Insurance Demo", email: "insurance@test.com", role: "insurance" }
];

async function seedDemoUsers() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const demo of DEMO_USERS) {
    const existing = await User.findOne({ email: demo.email });
    if (existing) {
      continue;
    }

    await User.create({
      ...demo,
      passwordHash,
      fabricEnrollmentId: "appUser",
      fabricMspId: ROLE_MSP_MAP[demo.role],
      mfaEnabled: false
    });
  }
}

module.exports = { seedDemoUsers, DEMO_USERS, DEMO_PASSWORD };
