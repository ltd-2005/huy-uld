# Đề xuất xếp tải ULD

Công cụ nội bộ đề xuất phương án xếp hàng lên mâm ULD (PMC 318 × 244): nhập danh sách HB, chọn loại và số lượng mâm, web ghép chồng pallet theo chiều cao contour, xếp carton vào phần CBM còn dư, vẽ hình 2D và mô hình 3D.

- Bản chạy: GitHub Pages của repo này (file `index.html` ở gốc là bản build gói trong một file).
- Mã nguồn: thư mục `app/` (React + TypeScript + Tailwind + shadcn/ui, three.js). Bộ tính nằm ở `app/src/engine/engine.js`.

## Build lại

```bash
cd app
pnpm install
bash build.sh          # tạo app/bundle.html
cp bundle.html ../index.html
```
