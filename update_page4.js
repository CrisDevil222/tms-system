const fs = require('fs');
const path = 'C:/project2/src/app/(main)/quan-ly-qua-han/page.tsx';
let content = fs.readFileSync(path, 'utf8');

const newBlock = `
          {/* Cột 5: Hợp đồng kinh tế khách hàng sắp/đã hết hạn */}
          <div className="bg-white rounded-xl shadow-sm border border-orange-100 overflow-hidden">
            <div className="bg-orange-50 border-b border-orange-100 p-4 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-orange-600" />
              <h3 className="font-semibold text-orange-800">Hợp đồng kinh tế khách hàng sắp/đã hết hạn</h3>
              <span className="ml-auto bg-orange-100 text-orange-700 py-0.5 px-2.5 rounded-full text-xs font-medium border border-orange-200">
                {data.hopDongKinhTeKhachHangQuaHan?.length || 0}
              </span>
            </div>
            <div className="p-0 max-h-96 overflow-y-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-500 sticky top-0">
                  <tr>
                    <th className="px-4 py-3 font-medium">Khách hàng</th>
                    <th className="px-4 py-3 font-medium">Số hợp đồng</th>
                    <th className="px-4 py-3 font-medium">Ngày hết hạn</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.hopDongKinhTeKhachHangQuaHan && data.hopDongKinhTeKhachHangQuaHan.length > 0 ? (
                    data.hopDongKinhTeKhachHangQuaHan.map((item: any) => (
                      <tr key={item.id} className="hover:bg-gray-50 transition-colors group">
                        <td className="px-4 py-3 font-medium text-gray-800">
                          <Link href={\`/khach-hang?search=\${item.maKhachHang}\`} className="text-primary-600 hover:underline">
                            {item.tenKhachHang}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-gray-600">{item.soHopDongKinhTe || "-"}</td>
                        <td className="px-4 py-3">
                          <span className={\`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium \${new Date(item.ngayHetHanHopDongKinhTe) < new Date() ? 'bg-red-50 text-red-700' : 'bg-orange-50 text-orange-700'}\`}>
                            {format(new Date(item.ngayHetHanHopDongKinhTe), 'dd/MM/yyyy')}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={3} className="px-4 py-8 text-center text-gray-500 bg-gray-50/50">
                        Không có hợp đồng nào sắp hết hạn.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
`;

// It's inside <div className="p-6 grid grid-cols-1 xl:grid-cols-2 gap-6">
// So I just need to find the last </div> before the final </div> of the component.
// Or I can just replace the end of the file.
const endOfFile = `        </div>
      )}
    </div>
  );
}`;

if (content.includes(endOfFile)) {
  content = content.replace(endOfFile, newBlock + `        </div>\n      )}\n    </div>\n  );\n}`);
  fs.writeFileSync(path, content, 'utf8');
  console.log("Added widget successfully.");
} else {
  console.log("Could not find endOfFile marker");
  
  // Try another marker:
  const altEndOfFile = `        </div>\r\n      )}\r\n    </div>\r\n  );\r\n}`;
  if (content.includes(altEndOfFile)) {
    content = content.replace(altEndOfFile, newBlock + altEndOfFile);
    fs.writeFileSync(path, content, 'utf8');
    console.log("Added widget successfully with alt marker.");
  }
}
