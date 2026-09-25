const http = require('http');

const host = 'localhost';
const port = 3000;

async function runTests() {
  try {
    console.log("1. Creating KhachHang...");
    let response = await fetch(`http://${host}:${port}/api/khach-hang`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        maKhachHang: "TEST_KH_01",
        tenKhachHang: "Khách Hàng Test",
        maSoThue: "123456789",
        diaChi: "123 Đường Test",
        email: "test@test.com",
        diaChiGiaoHangChinh: "456 Đường Giao Hàng",
        soHopDongKinhTe: "HD-001",
        ngayKyHopDongKinhTe: new Date().toISOString(),
        // Expires in 5 days
        ngayHetHanHopDongKinhTe: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        emailHoaDon: "hoadon@test.com"
      })
    });
    
    if (response.ok) {
      console.log("KhachHang created successfully.");
      const json = await response.json();
      const id = json.data.id;
      
      console.log("2. Fetching /api/quan-ly-qua-han...");
      let qlqhRes = await fetch(`http://${host}:${port}/api/quan-ly-qua-han`);
      if (qlqhRes.ok) {
        let qlqhJson = await qlqhRes.json();
        const khQuaHan = qlqhJson.data.hopDongKinhTeKhachHangQuaHan;
        if (khQuaHan && khQuaHan.find(k => k.id === id)) {
           console.log("Passed: Found the new KhachHang in quan-ly-qua-han alerts.");
        } else {
           console.log("Failed: KhachHang not found in quan-ly-qua-han alerts.");
        }
      } else {
        console.log("Failed to fetch quan-ly-qua-han:", qlqhRes.status);
      }
      
      console.log("3. Cleaning up...");
      await fetch(`http://${host}:${port}/api/khach-hang/${id}`, { method: 'DELETE' });
      console.log("Cleanup complete.");
      
    } else {
      console.log("Failed to create KhachHang:", response.status, await response.text());
    }
  } catch (e) {
    console.error("Test error:", e);
  }
}

runTests();
