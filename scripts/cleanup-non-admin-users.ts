import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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
    console.log('Không có tài khoản nào trong hệ thống.');
    return;
  }

  // Xác định duy nhất tài khoản Admin gốc hệ thống (laHeThong = true hoặc admin@hunglien.com.vn)
  const systemAdmins = users.filter((u) => u.vaiTroRef?.laHeThong === true);
  let rootAdmin: (typeof users)[number] | undefined =
    systemAdmins.find((u) => u.email.toLowerCase() === 'admin@hunglien.com.vn') ??
    systemAdmins.find((u) => u.email.toLowerCase() === 'admin@vthl.com') ??
    systemAdmins.find((u) => u.email.toLowerCase() === 'admin@demo.com') ??
    systemAdmins[0];

  if (!rootAdmin) {
    rootAdmin =
      users.find(
        (u) => u.email.toLowerCase() === 'admin@hunglien.com.vn' && u.vaiTro === 'admin'
      ) ??
      users.find(
        (u) => u.email.toLowerCase() === 'admin@vthl.com' && u.vaiTro === 'admin'
      ) ??
      users.find(
        (u) => u.email.toLowerCase() === 'admin@demo.com' && u.vaiTro === 'admin'
      );
  }

  if (!rootAdmin) {
    throw new Error(
      'Không tìm thấy tài khoản Admin gốc hệ thống (laHeThong = true hoặc admin@hunglien.com.vn). Hủy thao tác để tránh mất quyền truy cập.'
    );
  }

  const usersToDelete = users.filter((u) => u.id !== rootAdmin.id);

  console.log('--- Tài khoản Admin gốc được giữ lại ---');
  console.log(
    `  [ID=${rootAdmin.id}] ${rootAdmin.email} | ${rootAdmin.hoTen} | vaiTro=${rootAdmin.vaiTro} | laHeThong=${Boolean(rootAdmin.vaiTroRef?.laHeThong)}`
  );

  console.log(`\n--- Danh sách tài khoản sẽ bị xóa (${usersToDelete.length}) ---`);
  if (usersToDelete.length === 0) {
    console.log('  (Không có tài khoản nào khác cần xóa)');
    return;
  }

  for (const u of usersToDelete) {
    console.log(
      `  [ID=${u.id}] ${u.email} | ${u.hoTen} | vaiTro=${u.vaiTro} | vaiTroTen=${u.vaiTroRef?.tenVaiTro ?? 'N/A'}`
    );
  }

  if (!shouldExecute) {
    console.log('\n[DRY-RUN] Chưa thực hiện xóa. Chạy lại với cờ --confirm để xóa thực tế.');
    return;
  }

  const result = await prisma.user.deleteMany({
    where: {
      id: { not: rootAdmin.id },
    },
  });

  console.log(`\nĐã xóa thành công ${result.count} tài khoản. Chỉ còn lại tài khoản Admin gốc: ${rootAdmin.email}`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('Lỗi khi dọn dẹp tài khoản:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
