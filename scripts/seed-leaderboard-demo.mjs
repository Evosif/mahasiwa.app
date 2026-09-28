// Data demo lokal untuk mengecek tiga tab leaderboard. Hanya menyentuh email yang terdaftar di bawah.
// Jalankan: node --env-file=.env.local scripts/seed-leaderboard-demo.mjs
// Hapus : node --env-file=.env.local scripts/seed-leaderboard-demo.mjs --remove
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const uri = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/mahasiswa_app";
if (!/^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(uri)) {
  throw new Error("Seed leaderboard hanya boleh dijalankan pada MongoDB lokal.");
}

const root = path.resolve(import.meta.dirname, "..");
const campuses = new Map(JSON.parse(readFileSync(path.join(root, "src", "data", "campuses.json"), "utf8")).map((campus) => [campus.code, campus]));
const groups = [
  { code: "201034", people: [["Nadia", 950, 260], ["Rafi", 720, 190], ["Dina", 510, 145], ["Fajar", 280, 75]] },
  { code: "001024", people: [["Ayu", 840, 240], ["Bayu", 630, 150], ["Putri", 370, 65]] },
  { code: "111009", people: [["Rizky", 780, 210], ["Salma", 560, 130], ["Naufal", 420, 90]] },
  { code: "001002", people: [["Maya", 730, 220], ["Arga", 600, 160]] },
  { code: "001001", people: [["Citra", 680, 205], ["Dimas", 550, 120]] },
  { code: "002001", people: [["Rani", 620, 180], ["Farhan", 470, 105]] },
];

const demos = groups.flatMap((group) => {
  const campus = campuses.get(group.code);
  if (!campus) throw new Error("Kode kampus tidak ada: " + group.code);
  return group.people.map(([firstName, xp, weeklyXp], index) => ({
    email: "desain-lb-" + group.code + "-" + (index + 1) + "@t.id",
    name: firstName + " (Demo)",
    campus,
    xp,
    weeklyXp,
    streak: (index % 3) + 1,
  }));
});

function dateWIB(offset = 0) {
  return new Date(Date.now() + 7 * 3600000 - offset * 86400000).toISOString().slice(0, 10);
}

function weeklyActivity(xp) {
  const firstFour = [0.35, 0.25, 0.2, 0.12].map((part) => Math.floor(xp * part));
  return [...firstFour, xp - firstFour.reduce((total, amount) => total + amount, 0)];
}

async function main() {
  await mongoose.connect(uri);
  const users = mongoose.connection.db.collection("users");
  const activities = mongoose.connection.db.collection("activities");
  const emails = demos.map((demo) => demo.email);
  const existing = await users.find({ email: { $in: emails } }).project({ email: 1, name: 1 }).toArray();
  const expectedNames = new Map(demos.map((demo) => [demo.email, demo.name]));
  for (const user of existing) {
    if (user.name !== expectedNames.get(user.email)) throw new Error("Email demo dipakai akun lain: " + user.email);
  }

  if (process.argv.includes("--remove")) {
    const ids = existing.map((user) => user._id);
    if (ids.length) {
      await activities.deleteMany({ userId: { $in: ids } });
      await users.deleteMany({ _id: { $in: ids } });
    }
    console.log("Dihapus " + ids.length + " akun demo leaderboard.");
    return;
  }

  const passwordHash = bcrypt.hashSync(randomBytes(24).toString("hex"), 10);
  const now = new Date();
  for (const demo of demos) {
    await users.updateOne(
      { email: demo.email },
      {
        $set: {
          name: demo.name,
          university: demo.campus.name,
          universityCode: demo.campus.code,
          major: "Demo",
          onboarded: true,
          preferences: {},
          xp: demo.xp,
          streak: demo.streak,
          lastActiveDate: dateWIB(),
          dailyXp: weeklyActivity(demo.weeklyXp)[0],
          updatedAt: now,
        },
        $setOnInsert: { passwordHash, createdAt: now, avatarAt: 0 },
      },
      { upsert: true },
    );
  }

  const seeded = await users.find({ email: { $in: emails } }).project({ _id: 1, email: 1 }).toArray();
  const byEmail = new Map(seeded.map((user) => [user.email, user._id]));
  const ids = seeded.map((user) => user._id);
  await activities.deleteMany({ userId: { $in: ids } });
  const records = demos.flatMap((demo) => {
    const userId = byEmail.get(demo.email);
    const recent = weeklyActivity(demo.weeklyXp).map((xp, index) => ({ userId, date: dateWIB([0, 1, 2, 4, 6][index]), xp }));
    return [...recent, { userId, date: dateWIB(14), xp: demo.xp - demo.weeklyXp }];
  });
  await activities.insertMany(records);
  console.log("Disiapkan " + demos.length + " akun demo di " + groups.length + " kampus dan " + records.length + " aktivitas XP.");
  for (const group of groups) {
    const campus = campuses.get(group.code);
    console.log(campus.name + ": " + group.people.length + " mahasiswa demo");
  }
}

try {
  await main();
} finally {
  await mongoose.disconnect();
}
