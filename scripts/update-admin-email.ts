import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const TARGET_ADMIN_EMAIL = 'admin@hunglien.com.vn';

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('Thiếu biến môi trường DATABASE_URL.');
  }

  const args = process.argv.slice(2);
  const shouldExecute = args.includes('--confirm') && !args.includes('--dry-run');

  const users = await prisma.user.findMany({
    include: { vaiTroRef: true },
    orderBy: { id: 'asc' },
  });

  if (users.length === 0) {
    throw new Error('Không có tài khoản nào trong hệ thống.');
  }

  const systemAdmins = users.filter((u) => u.vaiTroRef?.laHeThong === true);
  let rootAdmin: (typeof users)[number] | undefined =
    systemAdmins.find((u) => u.email.toLowerCase() === TARGET_ADMIN_EMAIL) ??
    systemAdmins.find((u) => u.email.toLowerCase() === 'admin@demo.com') ??
    systemAdmins[0];

  if (!rootAdmin) {
    rootAdmin =
      users.find(
        (u) => u.email.toLowerCase() === TARGET_ADMIN_EMAIL && u.vaiTro === 'admin'
      ) ??
      users.find(
        (u) => u.email.toLowerCase() === 'admin@demo.com' && u.vaiTro === 'admin'
      );
  }

  if (!rootAdmin) {
    throw new Error(
      'Không tìm thấy tài khoản Admin gốc hệ thống (laHeThong = true hoặc admin@demo.com).'
    );
  }

  if (rootAdmin.email.toLowerCase() === TARGET_ADMIN_EMAIL) {
    console.log(
      `Tài khoản Admin gốc [ID=${rootAdmin.id}] đã sử dụng email ${rootAdmin.email}. Không cần cập nhật.`
    );
    return;
  }

  const conflictUser = users.find(
    (u) => u.id !== rootAdmin.id && u.email.toLowerCase() === TARGET_ADMIN_EMAIL
  );
  if (conflictUser) {
    throw new Error(
      `Email ${TARGET_ADMIN_EMAIL} đã thuộc về tài khoản khác [ID=${conflictUser.id}]. Hãy xử lý trùng lặp trước khi đổi.`
    );
  }

  console.log('--- Thông tin cập nhật email Admin gốc ---');
  console.log(`  ID tài khoản : ${rootAdmin.id}`);
  console.log(`  Họ tên       : ${rootAdmin.hoTen}`);
  console.log(`  Email cũ     : ${rootAdmin.email}`);
  console.log(`  Email mới    : ${TARGET_ADMIN_EMAIL}`);

  if (!shouldExecute) {
    console.log('\n[DRY-RUN] Chưa cập nhật database. Chạy lại với cờ --confirm để áp dụng.');
    return;
  }

  const updated = await prisma.user.update({
    where: { id: rootAdmin.id },
    data: {
      email: TARGET_ADMIN_EMAIL,
      activeSessionToken: null,
    },
    select: { id: true, email: true, hoTen: true, vaiTro: true },
  });

  console.log(`\nĐã đổi email Admin gốc thành công: [ID=${updated.id}] ${updated.email}`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('Lỗi khi cập nhật email Admin:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
