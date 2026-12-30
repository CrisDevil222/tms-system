import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const TARGET_DOMAIN = '@hunglien.com.vn';

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('Thiếu biến môi trường DATABASE_URL.');
  }

  const args = process.argv.slice(2);
  const shouldExecute = args.includes('--confirm') && !args.includes('--dry-run');

  const users = await prisma.user.findMany({
    orderBy: { id: 'asc' },
  });

  if (users.length === 0) {
    console.log('Không có tài khoản nào trong hệ thống.');
    return;
  }

  const changes: Array<{ id: number; hoTen: string; oldEmail: string; newEmail: string }> = [];
  const targetEmails = new Set<string>();

  for (const u of users) {
    const lower = u.email.trim().toLowerCase();
    const atIndex = lower.indexOf('@');
    const localPart = (atIndex >= 0 ? lower.slice(0, atIndex) : lower).replace(/\s+/g, '');
    const desiredEmail = `${localPart}${TARGET_DOMAIN}`;

    if (targetEmails.has(desiredEmail)) {
      throw new Error(
        `Phát hiện trùng lặp email đích "${desiredEmail}" (tài khoản ID=${u.id}, email hiện tại="${u.email}"). Hủy thao tác để kiểm tra thủ công.`
      );
    }
    targetEmails.add(desiredEmail);

    if (u.email !== desiredEmail) {
      changes.push({
        id: u.id,
        hoTen: u.hoTen,
        oldEmail: u.email,
        newEmail: desiredEmail,
      });
    }
  }

  console.log(`Tổng số tài khoản hiện tại: ${users.length}`);
  console.log(`Số tài khoản cần chuẩn hóa đuôi ${TARGET_DOMAIN}: ${changes.length}`);

  if (changes.length === 0) {
    console.log(`Toàn bộ tài khoản đã sử dụng đuôi ${TARGET_DOMAIN}.`);
    return;
  }

  for (const c of changes) {
    console.log(`  [ID=${c.id}] ${c.hoTen}: ${c.oldEmail} -> ${c.newEmail}`);
  }

  if (!shouldExecute) {
    console.log('\n[DRY-RUN] Chưa cập nhật database. Chạy lại với cờ --confirm để áp dụng.');
    return;
  }

  await prisma.$transaction(
    changes.map((c) =>
      prisma.user.update({
        where: { id: c.id },
        data: {
          email: c.newEmail,
          activeSessionToken: null,
        },
      })
    )
  );

  console.log(`\nĐã cập nhật thành công ${changes.length} tài khoản sang đuôi ${TARGET_DOMAIN}.`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('Lỗi khi chuẩn hóa email tài khoản:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
