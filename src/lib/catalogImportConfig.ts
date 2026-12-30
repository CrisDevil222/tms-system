export type CatalogEntityKey =
  | "khach-hang"
  | "xe"
  | "ro-mooc"
  | "tai-xe"
  | "cang-depot"
  | "tuyen-duong"
  | "hang-tau"
  | "dai-ly"
  | "nha-thau";

interface CatalogImportDefinition {
  key: CatalogEntityKey;
  title: string;
  maChucNang?: string;
  headers: string[];
  sampleRow: string[];
  description?: string;
  routingNote?: string;
}

export const CATALOG_IMPORT_CONFIG: Record<CatalogEntityKey, CatalogImportDefinition> = {
  "khach-hang": {
    key: "khach-hang",
    title: "Khách hàng",
    maChucNang: "khach_hang",
    headers: [
      "Tên viết tắt",
      "Mã số thuế",
      "Địa chỉ ĐKKD",
      "Địa chỉ giao hàng",
      "Số hợp đồng",
      "Liên hệ",
    ],
    sampleRow: [
      "CONG TY ABC",
      "0101234567",
      "123 Nguyễn Trãi, Hà Nội",
      "KCN VSIP Nghệ An",
      "HD-2026-01",
      "Ms Hoa - hoa@abc.vn - 0912345678",
    ],
  },
  xe: {
    key: "xe",
    title: "Danh sách phương tiện",
    maChucNang: "xe",
    headers: [
      "Loại nhà xe",
      "Loại phương tiện",
      "Biển số",
      "Số khung",
      "Số máy",
      "Nhãn hiệu",
      "Hạn đăng kiểm",
      "Trọng tải",
      "Năm SX",
      "Trạng thái",
    ],
    sampleRow: [
      "Xe công ty",
      "Xe đầu kéo",
      "15H-123.45",
      "RL4XXXXXXXX123456",
      "WP10XXXXXXX",
      "HOWO",
      "2027-06-30",
      "38.5",
      "2023",
      "Hoạt động",
    ],
  },
  "ro-mooc": {
    key: "ro-mooc",
    title: "Rơ-mooc",
    maChucNang: "romooc",
    headers: [
      "Loại phương tiện",
      "Biển số",
      "Số khung",
      "Nhãn hiệu",
      "Hạn đăng kiểm",
      "Trọng tải",
      "Trạng thái",
    ],
    sampleRow: [
      "Moóc xương",
      "15R-045.67",
      "LZZXXXXXXXX987654",
      "CIMC",
      "2027-05-15",
      "32",
      "Hoạt động",
    ],
  },
  "tai-xe": {
    key: "tai-xe",
    title: "Tài xế",
    maChucNang: "tai_xe",
    headers: [
      "Họ tên đầy đủ",
      "Số CCCD",
      "Số GPLX",
      "Hạng",
      "Ngày HH GPLX",
      "Số điện thoại",
      "Trạng thái",
      "Số HĐLĐ",
      "Ngày HH HĐ",
      "Số BHXH",
    ],
    sampleRow: [
      "Nguyễn Văn A",
      "036090001234",
      "360190005678",
      "FC",
      "2029-12-31",
      "0987654321",
      "Đang làm việc",
      "HDLD-001",
      "2027-12-31",
      "3612345678",
    ],
  },
  "cang-depot": {
    key: "cang-depot",
    title: "Cảng/Depot",
    maChucNang: "cang_depot",
    headers: ["Cảng nâng", "Cảng hạ", "Bãi nâng", "Bãi hạ", "CFS"],
    sampleRow: ["Tân Vũ", "Lạch Huyện", "GFT", "SITC-DV", "CFS Hải An"],
    description:
      "Điều kiện bắt buộc: File Excel gồm đúng 5 cột theo thứ tự sau (mỗi cột là một danh sách độc lập, có thể bỏ trống ô):",
    routingNote:
      "Phân loại khi Thêm Lô Hàng: Cảng nâng & Bãi nâng hiển thị ở menu Cảng nâng; Cảng hạ, Bãi hạ & CFS hiển thị ở menu Cảng hạ / CFS.",
  },
  "tuyen-duong": {
    key: "tuyen-duong",
    title: "Tuyến đường",
    maChucNang: "tuyen_duong",
    headers: ["Tên tuyến", "Điểm đi", "Điểm đến", "Khoảng cách (km)"],
    sampleRow: ["Hải Phòng - VSIP Nghệ An", "Hải Phòng", "Nghệ An", "320"],
  },
  "hang-tau": {
    key: "hang-tau",
    title: "GW",
    maChucNang: "hang_tau",
    headers: ["Tên GW", "Mã GW", "SĐT", "Địa chỉ"],
    sampleRow: ["COSCO", "COS", "0225123456", "Hải Phòng"],
  },
  "dai-ly": {
    key: "dai-ly",
    title: "Hãng tàu",
    headers: ["Mã hãng tàu", "Tên hãng tàu", "SĐT", "Địa chỉ", "Ghi chú"],
    sampleRow: ["SITC", "SITC CONTAINER LINES", "0225654321", "Hải Phòng", ""],
  },
  "nha-thau": {
    key: "nha-thau",
    title: "Danh sách nhà thầu",
    headers: ["Tên nhà thầu", "Mã nhà thầu", "SĐT", "Địa chỉ", "Ghi chú"],
    sampleRow: ["CÔNG TY VẬN TẢI ABC", "NT01", "0912345678", "Hải Phòng", ""],
  },
};
