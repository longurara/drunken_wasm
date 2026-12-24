# PUKEY_GODDESS_SHOT_TRICK — ghi chú port lên web (UEWASM)

## Kết quả

- Bản gốc `D:\02_Projects\drunken-web\PUKEY_GODDESS_SHOT_TRICK` **không bị sửa**.
- Bản build web: `builds\PUKEY_GODDESS_SHOT_TRICK\web` (WebGPU, wasm64, `--mem-mb 8192`, ~596 MB wasm chia 25 phần, ~1.69 GB cả gói).
- Chạy thử đầu-cuối: `reports\pukey-90` (`passed = true`, 118 s, 759 MB dữ liệu game, 163 shader, 663 draw/frame tối đa, ~25 fps ở đoạn cuối có compile shader, 37–50 fps khi ổn định, RAM game đỉnh 7415/8192 MB).
- Đã đi qua: chọn ngôn ngữ → disclaimer → intro → title → New Game → difficulty → prologue → vào quán bar (gameplay 3D), WASD di chuyển, tương tác E/Space, menu Esc.

Ảnh minh chứng trong `reports\`:
- `pukey-89\before-33s-click-640x482.png` — menu ngôn ngữ (đủ chữ Bồ Đào Nha).
- `pukey-89\before-39s-click-640x600.png` — disclaimer đầy đủ.
- `pukey-58\screenshot.png` — cảnh bar + hướng dẫn WASD.
- `pukey-90\screenshot.png` — gameplay sau khi đi tới quầy bar.
- `pukey-59\screenshot.png` — menu tạm dừng trong game.

## Các thay đổi chính

### 1. Patch exe (bắt buộc để vừa bộ nhớ wasm)

UE 5.8 dùng `MallocBinned3` đặt trước 48 GB VA (48 size class × 1 GB) nên wasm64 8 GB không đủ. Đã sửa 12 chỗ immediate `0x7FFFFFFF` → `0x0FFFFFFF` (48 × 128 MB = 6 GB pool):

- Script tái tạo: `node scripts\patch-exe.js` (copy exe gốc sang `game-patched` rồi sửa 12 byte tại các offset cố định, có kiểm tra byte gốc).
- Bản `game-patched` hiện chỉ khác bản gốc đúng 12 byte này.
- Các file khác trong `game-patched` là hardlink/bản sao từ game gốc.

### 2. Chọn RHI D3D11 thay vì D3D12

Game mặc định khởi tạo D3D12. UEWASM chỉ có backend D3D11/DXGI → WebGPU, nên runtime giờ:

- Thêm `d3d12.dll` vào danh sách HLE (`runtime/hle_kernel32.c`) và map ordinal `101` = `D3D12CreateDevice`, `102` = `D3D12GetDebugInterface` (`runtime/hle_misc.c`).
- `D3D12CreateDevice` trả `DXGI_ERROR_UNSUPPORTED` (`runtime/hle_more.c`) → engine tự rơi về D3D11 RHI.
- Kết quả: game tạo `D3D11CreateDevice` + swapchain 1280×720 trên WebGPU, không còn `RaiseException c06d007e` do thiếu `d3d12.dll`.
- `index.html` vẫn có sẵn `-dx11` như mặc định của `uewasm-cli` cho game có cả D3D11RHI/D3D12RHI.

### 3. Sửa lỗi ô đen che UI ở màn hình khởi động

Một material UMG (shader có đường cong `-45.3236`, kiểu keying/tonemap) sample một render-target 2×2 đang để trống (màu đen) và vẽ thành một quad đen 640×360 đè lên góc phải-dưới của màn hình ngôn ngữ/disclaimer. Trong `runtime/web/uew_webgpu.js`, khi tạo shader khớp mẫu này, chèn kiểm tra: nếu `textureDimensions(t0) <= 2×2` thì `discard`; khi texture thật được gán vào thì vẫn vẽ bình thường. Nhờ vậy chữ "Português (Brasil)" và toàn bộ disclaimer (kể cả dòng cuối "…but never your life.") hiện đầy đủ.

### 4. Công cụ kiểm thử / debug

- `uewasm-cli test` giờ có `--click "giây:x:y,..."` (tạo `before-...png` trước mỗi click), `page.click` có gửi `mouseMoved` trước để game nhận đúng vị trí con trỏ; `--press` hỗ trợ thêm WASD/E/F/Q/R/M và số.
- `UEWASM_HEADED=1` để chạy test ở chế độ có cửa sổ trình duyệt.
- Các cờ query debug thêm trong runtime: `cmdlog=1` (in command line), `d3dlog=1` (log D3D12/D3D11CreateDevice), `btlog=1`, `tracering=1`, `spinlog=1`, `glyphdebug=1`.

### 5. Runtime đã sửa từ trước (giữ nguyên)

- `runtime/rt.c`, `runtime/hle_kernel32.c`, `runtime/sched.c`, `runtime/hle_process.c`, `runtime/host.h`: hỗ trợ bộ nhớ 64-bit/8 GB, fallback cấp phát ảo, giới hạn handle HLE, log trap/backtrace.
- `rustlift/src/bin/uewbuild.rs`: nới heuristic biên dịch `-O2` cho file C sinh ra quá lớn (tránh lỗi "local count too large" của V8).

## Build lại

```powershell
# (một lần) tạo lại exe đã patch
node D:\02_Projects\drunken-web\scripts\patch-exe.js

# build (script dùng: --mem64 --mem-mb 8192 --progress)
D:\02_Projects\drunken-web\run-recomp.bat
# hoặc chạy tác vụ đã lập lịch: schtasks /Run /TN "recomp_pukey"
```

Lưu ý: task `recomp_pukey` chạy nền và ghi log `recomp3.log`; cần `C:\msys64\clang64\bin` trong PATH khi build lại `uewasm-cli` bằng cargo.

## Test lại

Lệnh đầy đủ đã dùng cho `reports\pukey-90` (tự bấm qua menu ngôn ngữ, disclaimer, intro, title, difficulty rồi vào gameplay và đi lại):

```powershell
.\rustlift\target\release\uewasm-cli.exe test "D:\02_Projects\drunken-web\builds\PUKEY_GODDESS_SHOT_TRICK\web" --seconds 118 --click "36:640:482,42:640:600,48:1170:682,61:640:568,80:1080:585,83:1080:585,86:1080:585,89:1080:585" --press "56:Enter,81:Enter,85:Enter,89:Enter,95:w,97:w,99:w,101:w,103:w,105:w,107:d,109:w,111:e,113:space,115:e" --report "D:\02_Projects\drunken-web\reports\pukey-90"
```

Mở bản chơi thủ công (hoặc nháy đúp `play-pukey.bat` ở thư mục gốc để tự bật server + mở trình duyệt):

```powershell
cd D:\02_Projects\drunken-web\UEWASM
.\rustlift\target\release\uewasm-cli.exe serve "D:\02_Projects\drunken-web\builds\PUKEY_GODDESS_SHOT_TRICK\web"
# mở http://localhost:8080 bằng Chrome/Edge desktop (WebGPU, 64-bit memory)
```

## Hạn chế / việc còn lại

- **Video mở đầu**: màn hình đen có nút Skip lúc đầu (trước title) chưa phát hình (ElectraPlayer/media path), bấm Skip để qua; phần prologue dạng visual-novel và gameplay đều chạy.
- **RAM rất sát trần**: game dùng ~7.4 GB / 8 GB pool; nếu gặp OOM khi chơi lâu có thể tăng `--mem-mb` (ví dụ 9216/10240) hoặc giảm thêm arena, nhưng cần test lại.
- **Hiệu năng**: trên Intel Xe tích hợp ~40–50 fps menu/gameplay ổn định, có hitch khi compile shader lần đầu (163 shader); GPU rời sẽ nhanh hơn.
- **Phụ thuộc ngoài**: các cảnh báo `LoadLibrary(libogg/libvorbis/mf/mfplat)` và `OpenSCManagerW` là tùy chọn/không ảnh hưởng luồng chính; request `localhost:3000/api/User/GuestSession` fail do không có WebWorks server (dùng Steam session local).
- Build chứa dữ liệu game: **giữ nội bộ, không public**.
