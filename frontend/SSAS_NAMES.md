# SSAS Names Reference

## QUAN TRỌNG: Format tên trong Frontend vs Backend

### Frontend (React Components)
Khi gửi request từ frontend, **KHÔNG dùng dấu ngoặc vuông**:
- ✅ Đúng: `Dim Thoi Gian`
- ✅ Đúng: `Hierarchy`
- ✅ Đúng: `So Luong`
- ❌ Sai: `[Dim Thoi Gian]`
- ❌ Sai: `[Hierarchy]`

Backend sẽ tự động thêm dấu ngoặc vuông khi build MDX query.

### Backend (MDX Queries)
Trong MDX query thực tế, **CÓ dấu ngoặc vuông**:
- `[Dim Thoi Gian].[Hierarchy].[Nam]`
- `[Measures].[So Luong]`

---

## Tên Dimensions (có dấu cách, KHÔNG có underscore)

### Nhóm Bán hàng
- `Dim Khach Hang` (KHÔNG phải `Dim_KhachHang`)
- `Dim Mat Hang` (KHÔNG phải `Dim_MatHang`)
- `Dim Thoi Gian` (KHÔNG phải `Dim_ThoiGian`)

### Nhóm Lưu trữ
- `Dim Cua Hang` (KHÔNG phải `Dim_CuaHang`)
- `Dim Mat Hang` (KHÔNG phải `Dim_MatHang`)
- `Dim Thoi Gian` (KHÔNG phải `Dim_ThoiGian`)

---

## Tên Hierarchies

Tất cả hierarchies đều tên là: `Hierarchy`

Ví dụ:
- `Dim Thoi Gian` có hierarchy `Hierarchy`
- `Dim Khach Hang` có hierarchy `Hierarchy`

---

## Tên Levels

### Dim Thoi Gian
- `Nam` (Year)
- `Quy` (Quarter)
- `Thang` (Month)

### Dim Khach Hang
- `Loai KH` (Customer Type)
- `Ten KH` (Customer Name)

### Dim Mat Hang
- `Ma MH` (Product Code)
- `Mo Ta` (Description)

### Dim Cua Hang
- `Ten CH` (Store Name)
- `Ma TP` (City Code)

---

## Tên Measures (có dấu cách, KHÔNG có underscore)

### Nhóm Bán hàng
- `So Luong` (KHÔNG phải `SoLuong`)
- `Tong Tien` (KHÔNG phải `TongTien`)

### Nhóm Lưu trữ
- `So Luong Trong Kho` (KHÔNG phải `SoLuongTrongKho`)

---

## Tên Cubes

### Nhóm Bán hàng (7 cubes)
1. `BanHang_KhachHang_MatHang_ThoiGian`
2. `BanHang_KhachHang_ThoiGian`
3. `BanHang_MatHang_ThoiGian`
4. `BanHang_KhachHang_MatHang`
5. `BanHang_KhachHang`
6. `BanHang_MatHang`
7. `BanHang_ThoiGian`

### Nhóm Lưu trữ (7 cubes)
8. `LuuTru_CuaHang_MatHang_ThoiGian`
9. `LuuTru_CuaHang_ThoiGian`
10. `LuuTru_MatHang_ThoiGian`
11. `LuuTru_CuaHang_MatHang`
12. `LuuTru_CuaHang`
13. `LuuTru_MatHang`
14. `LuuTru_ThoiGian`

---

## Ví dụ sử dụng trong Frontend

### Roll Up
```javascript
{
  cube_name: "BanHang_ThoiGian",
  measures: ["So Luong", "Tong Tien"],
  dimension: "Dim Thoi Gian",
  hierarchy: "Hierarchy",
  to_level: "Nam"
}
```

### Drill Down
```javascript
{
  cube_name: "BanHang_ThoiGian",
  measures: ["So Luong"],
  dimension: "Dim Thoi Gian",
  hierarchy: "Hierarchy",
  parent_member: "2021"
}
```

### Slice
```javascript
{
  cube_name: "BanHang_KhachHang_ThoiGian",
  measures: ["So Luong", "Tong Tien"],
  row_dimension: "Dim Khach Hang",
  row_hierarchy: "Hierarchy",
  slice_dimension: "Dim Thoi Gian",
  slice_hierarchy: "Hierarchy",
  slice_member: "2021"
}
```

### Dice
```javascript
{
  cube_name: "BanHang_KhachHang_MatHang_ThoiGian",
  measures: ["So Luong"],
  row_dimension: "Dim Mat Hang",
  row_hierarchy: "Hierarchy",
  filters: [
    { dimension: "Dim Thoi Gian", hierarchy: "Hierarchy", member: "2021" },
    { dimension: "Dim Khach Hang", hierarchy: "Hierarchy", member: "KH001" }
  ]
}
```

### Pivot
```javascript
{
  cube_name: "BanHang_KhachHang_ThoiGian",
  measures: ["So Luong", "Tong Tien"],
  row_dimension: "Dim Khach Hang",
  row_hierarchy: "Hierarchy",
  column_dimension: "Dim Thoi Gian",
  column_hierarchy: "Hierarchy"
}
```

---

## MDX Query Examples (Backend tự động generate)

### Roll Up to Year level
```mdx
SELECT
    {[Measures].[So Luong], [Measures].[Tong Tien]} ON COLUMNS,
    {[Dim Thoi Gian].[Hierarchy].[Nam].Members} ON ROWS
FROM [BanHang_ThoiGian]
```

### Drill Down from 2021
```mdx
SELECT
    {[Measures].[So Luong]} ON COLUMNS,
    {[Dim Thoi Gian].[Hierarchy].[2021].Children} ON ROWS
FROM [BanHang_ThoiGian]
```

---

## Lưu ý quan trọng

1. **Dấu cách**: Tất cả dimension và measure names đều có dấu cách (spaces)
2. **KHÔNG underscore**: Không dùng `_` trong tên
3. **Frontend format**: Không dùng dấu ngoặc vuông `[]` khi gửi từ frontend
4. **Backend format**: Backend tự động thêm dấu ngoặc vuông khi build MDX
5. **Case sensitive**: Tên có phân biệt chữ hoa/thường
