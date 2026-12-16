import "dotenv/config";
import prisma from "../prisma";

const main = async () => {
  const args = process.argv.slice(2);
  const demote = args.includes("--demote");
  const email = args
    .find((a) => !a.startsWith("--"))
    ?.trim()
    .toLowerCase();

  if (!email) {
    console.error("Utilizare: npm run admin:promote -- <email> [--demote]");
    process.exitCode = 1;
    return;
  }

  const user = await prisma.users.findUnique({
    where: { email },
    select: { id: true, role: true, disabled_at: true },
  });

  if (!user) {
    console.error(`Nu există niciun cont cu emailul ${email}.`);
    process.exitCode = 1;
    return;
  }

  const role = demote ? "user" : "admin";

  if (user.role === role) {
    console.log(`${email} are deja rolul "${role}".`);
    return;
  }

  if (demote) {
    const admins = await prisma.users.count({ where: { role: "admin" } });
    if (admins <= 1) {
      console.error("Nu poți retrograda ultimul admin.");
      process.exitCode = 1;
      return;
    }
  }

  if (!demote && user.disabled_at) {
    console.error(
      `${email} este dezactivat. Reactivează contul înainte de a-l promova.`,
    );
    process.exitCode = 1;
    return;
  }

  await prisma.users.update({ where: { id: user.id }, data: { role } });
  console.log(`${email} are acum rolul "${role}".`);
};

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
