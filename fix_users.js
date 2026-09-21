const fs = require('fs');
const path = 'C:/project2/src/components/cau-hinh/TabUserManagement.tsx';
let content = fs.readFileSync(path, 'utf8');

const newFunction = `
  const handleSubmitUser = async (formData: any) => {
    try {
      const url = editingData ? \`/api/users/\${editingData.id}\` : '/api/users';
      const method = editingData ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const result = await res.json();
      if (!res.ok) {
        alert(result.error || "Lỗi lưu tài khoản");
        return;
      }
      
      if (result.tempPassword) {
        alert(\`Tạo tài khoản thành công!\\nEmail: \${formData.email}\\nMật khẩu tạm: \${result.tempPassword}\\n\\nVui lòng copy mật khẩu này gửi cho người dùng.\`);
      }
      
      loadData();
    } catch (error) {
      console.error(error);
      alert("Lỗi hệ thống");
    }
  };
`;

content = content.replace("const loadData = async () => {", newFunction + "\n  const loadData = async () => {");
content = content.replace("onSubmit={loadData}", "onSubmit={handleSubmitUser}");

fs.writeFileSync(path, content, 'utf8');
