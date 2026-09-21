const fs = require('fs');
const path = 'C:/project2/src/components/cau-hinh/TabUserManagement.tsx';
let content = fs.readFileSync(path, 'utf8');

// 1. Add state
if (!content.includes('const [tempPassword, setTempPassword] = useState("");')) {
  content = content.replace(
    'const [editingData, setEditingData] = useState<any>(null);',
    'const [editingData, setEditingData] = useState<any>(null);\n  const [tempPassword, setTempPassword] = useState("");'
  );
}

// 2. Modify handleSubmitUser
const oldHandleSubmit = `      if (result.tempPassword) {
        alert(\`Tạo tài khoản thành công!\\nEmail: \${formData.email}\\nMật khẩu tạm: \${result.tempPassword}\\n\\nVui lòng copy mật khẩu này gửi cho người dùng.\`);
      }`;
const newHandleSubmit = `      if (result.tempPassword) {
        setTempPassword(result.tempPassword);
      } else {
        alert("Lưu tài khoản thành công!");
      }`;
content = content.replace(oldHandleSubmit, newHandleSubmit);

// 3. Add Modal UI at the end
const modalUI = `
      {tempPassword && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-md p-6">
            <h3 className="text-lg font-semibold text-slate-800 mb-2">Tạo tài khoản thành công!</h3>
            <p className="text-sm text-slate-600 mb-4">Mật khẩu tạm thời cho tài khoản này là:</p>
            <div className="flex items-center justify-between bg-slate-100 p-3 rounded-lg border border-slate-200 mb-4">
              <span className="font-mono text-lg font-bold text-primary-700 tracking-wider">{tempPassword}</span>
              <button 
                onClick={() => { navigator.clipboard.writeText(tempPassword); alert('Đã copy!'); }}
                className="text-primary-600 hover:text-primary-800 text-sm font-medium px-3 py-1 bg-white rounded shadow-sm border border-primary-200 transition-all active:scale-95"
              >
                Copy
              </button>
            </div>
            <p className="text-xs text-red-500 font-medium mb-6">Hãy lưu lại, mật khẩu này sẽ không hiển thị lại.</p>
            <div className="flex justify-end">
              <button onClick={() => setTempPassword("")} className="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-medium hover:bg-slate-900 transition-colors">
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}`;

content = content.replace(/    <\/div>\s*  \);\s*}/g, modalUI);

fs.writeFileSync(path, content, 'utf8');
