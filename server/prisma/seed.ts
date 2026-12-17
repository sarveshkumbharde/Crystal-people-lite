import { db } from "../src/db/prisma.js";
import { current, date } from "../src/domain/reviews.js";
const names = [
  "Mira Nair",
  "Aarav Shah",
  "Aditi Menon",
  "Ananya Rao",
  "Arjun Iyer",
  "Dev Kapoor",
  "Diya Bose",
  "Farah Khan",
  "Ishaan Das",
  "Kabir Jain",
  "Kavya Roy",
  "Meera Kulkarni",
  "Neha Joshi",
  "Nikhil Sen",
  "Priya Patel",
  "Rohan Singh",
  "Sana Ali",
  "Tanvi Desai",
  "Varun Bhat",
  "Vihaan Kumar",
  "Zoya Malik",
];
async function seed() {
  const users = [];
  for (const [i, displayName] of names.entries()) {
    const login = i ? "employee" + i : "manager";
    users.push(
      await db.user.upsert({
        where: { login },
        update: {},
        create: { login, displayName, role: i ? "EMPLOYEE" : "MANAGER" },
        select: { id: true },
      }),
    );
  }
  const rows = [];
  for (let i = 1; i < users.length; i++) {
    for (let n = 6; n >= (i % 5 < 2 ? 0 : 1); n--) {
      const reviewMonth = date(current());
      reviewMonth.setUTCMonth(reviewMonth.getUTCMonth() - n);
      const quality = [
        4,
        5 - Math.ceil(n / 2),
        2 + Math.ceil(n / 2),
        3 + (n % 2),
        4,
      ][i % 5];
      const teamwork = Math.min(5, quality + (i % 2));
      const attendance = i % 5 === 0 ? 4 : 3 + ((i + n) % 3);
      const comment =
        [
          "",
          "",
          "Several deliverables needed revisions. Use a checklist before handoff.",
          "Core work met the brief. Check edge cases before sharing.",
          "Accurate work with clear acceptance notes. Keep documenting checks.",
          "Thorough validation caught issues before release. Share the checklist with peers.",
        ][quality] +
        (teamwork < 4
          ? " Delayed handoffs need earlier updates."
          : " Clear handoffs helped teammates plan.");
      rows.push({
        employeeId: users[i].id,
        managerId: users[0].id,
        reviewMonth,
        quality,
        teamwork,
        attendance,
        comment,
      });
    }
  }
  await db.review.createMany({ data: rows, skipDuplicates: true });
}
seed()
  .catch(() => {
    console.error("Seed failed. Check connection and migration status.");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
