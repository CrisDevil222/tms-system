
const fs = require("fs");
const files = [
  "src/app/(main)/cang-depot/page.tsx",
  "src/app/(main)/tuyen-duong/page.tsx",
  "src/app/(main)/hang-tau/page.tsx",
  "src/app/(main)/khach-hang/page.tsx",
  "src/app/(main)/lo-hang/page.tsx",
  "src/app/(main)/xe/page.tsx",
  "src/app/(main)/ro-mooc/page.tsx",
  "src/app/(main)/tai-xe/page.tsx",
  "src/app/(main)/templates/page.tsx",
  "src/app/(main)/lo-hang/components/LoHangTable.tsx",
  "src/app/(main)/xe/components/XeTable.tsx",
  "src/app/(main)/ro-mooc/components/RoMoocTable.tsx",
  "src/app/(main)/tai-xe/components/TaiXeTable.tsx",
  "src/app/(main)/templates/components/TemplatesTable.tsx"
];

files.forEach(file => {
  if (!fs.existsSync(file)) return;
  const content = fs.readFileSync(file, "utf-8");
  if (content.includes("\"use client\"")) {
    const lines = content.split("\n");
    const useClientIndex = lines.findIndex(l => l.trim() === "\"use client\";");
    
    if (useClientIndex > 0) {
      console.log("Needs fix:", file);
      const useClientLine = lines[useClientIndex];
      lines.splice(useClientIndex, 1);
      lines.unshift(useClientLine);
      fs.writeFileSync(file, lines.join("\n"), "utf-8");
      console.log("Fixed:", file);
    }
  }
});

