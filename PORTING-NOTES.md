# PUKEY_GODDESS_SHOT_TRICK — ghi chú port web (UEWASM)

## Kết quả

- Bản gốc `D:\02_Projects\drunken-web\PUKEY_GODDESS_SHOT_TRICK` **không bị sửa**.
- Bản web: `builds\PUKEY_GODDESS_SHOT_TRICK\web` (WebGPU, wasm64, **4096 MB** game memory, 25 phần ~596 MB wasm, package ~1.69 GB).
- Chạy một click: `play-pukey.bat` (mặc định, chất lượng gốc của game) hoặc `play-pukey-low.bat` (máy yếu / Chromebook: `?res=960x540&gpumb=256&lowq=1` — render 960×540, texture budget thấp, scalability low + giữ EyeAdaptation/Tonemapper để phòng tối không bị đen).
- Query tuỳ chọn: `?lowq=1` = low, `?lowq=med` = medium (ghi đè `GameUserSettings.ini`/`Scalability.ini` ảo); `?gpumb=256`, `?res=960x540`.
- Dòng credit `Ported by Hikari (@longurara)` hiển thị góc dưới-trái mọi màn hình (template `UEWASM\rustlift\src\bin\web\shell.html`, bơm vào `index.html` khi build).
- Đã kiểm chứng end-to-end có **video + âm thanh**: ngôn ngữ → disclaimer → credits movie → title → New Game → difficulty → prologue → quán bar 3D (WASD) → bấm E tại ghế quầy bar → hội thoại Femme Soule → cutscene cốt truyện → **showdown Level 1 Round 1** (3 chai, HUD máu, Challenge Bonus, Change/Lock In) (`reports/showdown-5`, `passed=true`, 0 trap, RAM peak 2907 MB, wasm 4649 MB, audio peak 0.708).
  - `reports\mem4g-full`: coop, 140 s, `passed = true`, **peak game memory 2833 MB**, **wasm heap 4649 MB**, runtime heap 553 MB, ~21 fps trong gameplay trên GPU tích hợp Intel Xe (headless), ~50 fps ở menu/phim.
  - `reports\ahook-6`: kiểm chứng âm thanh: `Module.uewAudio` running, `pushed` tăng 48000 mẫu/giây, `peak = 0.708`.
  - `reports\clean-1`: bản đối chứng trước tối ưu RAM (7447 MB peak / 8745 MB wasm).

## Các thay đổi chính

### 1. Patch exe (bắt buộc để vừa bộ nhớ wasm)

UE 5.8 dùng `MallocBinned3` đặt trước 48 GB VA (48 size class × 1 GB). Script `scripts\patch-exe.js` sửa 12 immediate `0x7FFFFFFF` → `0x03FFFFFF` (48 × 32 MB = **1.5 GB** slab; trước đây bản 8 GB dùng `0x0FFFFFFF` = 6 GB slab):

- Copy exe gốc sang `game-patched` rồi sửa 12 byte tại các offset cố định (có kiểm tra byte gốc `ffffff7f`).
- Kết quả: guest memory peak giảm 7447 → **2833 MB**; wasm heap giảm 8745 → **4649 MB** (nhờ build `--mem-mb 4096`).
- Nếu chạy lại `run-recomp.bat`: nó gọi `recomp ... --mem64 --mem-mb 4096 --mem-limit-gb 6 --progress` để `gen\meta.c` có `GUEST_MEM_MB = 4096`.

### 2. RHI D3D11 trên WebGPU

Game mặc định khởi tạo D3D12; runtime trả `DXGI_ERROR_UNSUPPORTED` cho `D3D12CreateDevice` (`runtime\hle_more.c`) để engine rơi về D3D11 RHI, và `index.html` có sẵn `-dx11`. Swapchain 1280×720 chạy trên WebGPU; shader UMG 2×2 đen được chặn bằng `discard` khi `textureDimensions(t0) <= 2×2` (`runtime\web\uew_webgpu.js`).

### 3. Video + âm thanh Media Foundation (ElectraPlayer)

- `runtime\hle_mf.c` (mới) + `runtime\web\uew_host.js`: HLE cho MF (`MFCreateMediaType/Sample/MemoryBuffer/Attributes`, `MFTEnumEx`, `MFCreateTransform`…) cho AAC + H.264:
  - Video: WebCodecs `VideoDecoder` (`optimizeForLatency: true`, `hardwareAcceleration: 'prefer-software'`, `avc: { format: 'annexb' }`), copy I420 → NV12 vào buffer của caller.
  - Audio: WebCodecs `AudioDecoder` (`mp4a.40.2`, ASC `1190`), đổi f32-planar → S16LE interleaved vào `IMFSample`.
  - Sửa refcount/double-free: `sa_get_buf` AddRef buffer, `IMF2DBuffer` view chia sẻ refcount, `tf_get_attr` AddRef, `at_set_blob` đúng thứ tự tham số, `tf_set_out` thêm `MF_MT_FRAME_SIZE`, `WAVEFORMATEXTENSIBLE` 40 byte cho audio.
  - Các log chẩn đoán MF được bật bằng `?mfdebug=1`.

### 4. Âm thanh ra loa (XAudio2) — `runtime\hle_gamehooks.c`

UE 5.8 mặc định dùng module `AudioMixerWasapi`; bản port buộc dùng `AudioMixerXAudio2` bằng file ảo `Engine.ini` (`runtime\web\uew_files.js`, không cần query). Tuy nhiên `FMixerPlatformXAudio2::OpenAudioStream` hỏi device cache của Windows (không được HLE MMDevice điền đầy đủ) nên trả về format rỗng và mixer kẹt ở null renderer (không có tiếng).

- Cơ chế hook mới trong `runtime\rt.c`: `rt_set_hook(addr, fn)` — thay thế hàm lifted theo địa chỉ, được `lookup_fn` ưu tiên (áp dụng cho mọi call ảo/gián tiếp).
- `hle_gamehooks.c` thay 2 hàm nền tảng XAudio2:
  - `0x4857ab0` (lấy sample rate thiết bị mặc định) → trả 48000.
  - `0x4857c30` (điền `FAudioPlatformDeviceInfo`) → 2 kênh, 32-bit float, 48000 Hz, format = 1 (float32).
- Nhờ đó engine tự gọi `CreateMasteringVoice` / `StartEngine` / `CreateSourceVoice` (XAudio2 2.9 HLE trong `runtime\hle_xaudio.c`), render thread đẩy mix 48 kHz stereo float vào HLE → WebAudio worklet. (Bản `hle_xaudio.c` giữ nguyên từ upstream; chỉ bỏ các log debug tạm.)
- Cấu hình ảo: `Engine.ini` → `[ConsoleVariables] au.AudioMixerModuleName=AudioMixerXAudio2`, `au.UseThreadedDeviceSwap=0`, `au.DisableDeviceSwap=1`.

### 5. Tối ưu RAM / hiệu năng

- Slab `MallocBinned3` 6 GB → **1.5 GB** (mục 1) + build `--mem-mb 4096` → wasm heap 8.7 GB → **4.65 GB**, game peak 7.45 GB → **2.83 GB**.
- Gỡ toàn bộ probe/log debug khỏi `gen\` (re-lift sạch) và runtime (`com.c`, `rt.c`, `hle_xaudio.c`); log MF trong JS chỉ bật khi `?mfdebug=1`. Log console giảm từ ~57k dòng/140 s xuống ~720 dòng, hết spam console.
- Các thử nghiệm tối ưu FPS (headless, GPU Intel Xe, cùng kịch bản 140–186 s):
  - `?res=960x540&gpumb=256` (không lowq): gameplay ~20.7 fps (không đổi → không bị giới hạn fill-rate/VRAM).
  - `?lowq=1`: gameplay **34–45 fps** (so với 21.4 fps mặc định, +60–100%), RAM peak 2823–2848 MB, không lỗi; ảnh gameplay vẫn đúng (phòng tối vẫn thấy rõ).
  - `?lowq=med`: **35.0–35.4 fps** (tương đương low nhưng giữ effects/view distance tốt hơn — lựa chọn cân bằng cho máy yếu).
  - Query của `play-pukey-low.bat` (`?res=960x540&gpumb=256&lowq=1`): **35.1 fps**, peak 2824 MB, wasm 4649 MB, hitches 18, `passed = true` (`reports/low-mode-final`).
  - `?threads real`: 22.1 fps gameplay, menu chậm hơn, wasm lớn hơn → giữ coop.
  - Đã chạy thêm kịch bản gameplay dài 172–186 s (tới quầy bar, NPC succubus, thử E/Space/Enter/click hội thoại): không crash, không OOM, RAM 2848 MB, 44.6 fps với `?lowq=1`.
  - Ghi chú: chưa chơi hết 100% game (mới xác nhận menu → prologue → bar → NPC; minigame/các chương sau chưa test tự động). Đã thử đi tới sát NPC quầy bar và bấm E/Space/Enter/click (`reports/gameplay-3/4/5`) — không crash/OOM, FPS 37–45 với `?lowq=1`.

## Cấu trúc / file quan trọng

- `runtime\hle_gamehooks.c`: hook XAudio2 platform (mới).
- `runtime\rt.c`: hook table, allocator 64-bit (sửa để pool 6 GB nằm gọn trong guest memory), `g_pages_reserve`.
- `runtime\hle_mf.c`, `runtime\web\uew_host.js`: pipeline Media Foundation + WebCodecs.
- `runtime\web\uew_files.js`: file ảo `Engine.ini` chọn AudioMixerXAudio2.
- `UEWASM\rustlift\src\bin\web\shell.html`: dòng credit.
- `scripts\patch-exe.js`: patch exe (0x03FFFFFF).
- `scripts\rebuild-fast.js`: build nhanh incremental (`UEW_THREADS=coop|real`, `UEW_MEM_MB`).
- `run-recomp.bat`: re-lift + build đầy đủ (`--mem64 --mem-mb 4096 --mem-limit-gb 6`).

## Build lại

```powershell
# (một lần) patch exe gốc -> game-patched (0x03FFFFFF)
node D:\02_Projects\drunken-web\scripts\patch-exe.js

# full re-lift + build (lâu ~8-10 phút)
D:\02_Projects\drunken-web\run-recomp.bat

# hoặc build nhanh khi chỉ sửa runtime/gen nhỏ
node D:\02_Projects\drunken-web\scripts\rebuild-fast.js
```

Lưu ý: `gen\funcs_0074.c` hiện đã áp patch `0x03ffffff` (tương ứng exe đã patch), `gen\meta.c` có `GUEST_MEM_MB = 4096` — khớp với `run-recomp.bat` + `patch-exe.js` mới. Không chạy `recomp` với `--mem-mb 8192` nếu vẫn muốn mức RAM tối ưu.

## Test lại

Kịch bản đầy đủ (thời gian boot ~35–45 s tới màn ngôn ngữ; click ngôn ngữ 44 s, disclaimer 54 s, Skip credits ~64 s tại (1168,685), New Game 86 s, Confirm difficulty 97 s, click/Enter prologue 100–115 s, WASD/E sau 118 s):

```powershell
cd D:\02_Projects\drunken-web\UEWASM
.\rustlift\target\release\uewasm-cli.exe test "D:\02_Projects\drunken-web\builds\PUKEY_GODDESS_SHOT_TRICK\web" --seconds 140 `
  --click "44:640:482,54:640:600,64:1168:685,86:640:432,97:640:568,105:1080:585,108:1080:585,111:1080:585,114:1080:585" `
  --press "100:Enter,106:Enter,110:Enter,114:Enter,118:w,120:w,122:w,124:w,126:w,128:d,130:w,132:e,134:space,136:e" `
  --report "D:\02_Projects\drunken-web\reports\mem4g-full"
```

Chơi thủ công:

```powershell
D:\02_Projects\drunken-web\play-pukey.bat        :: máy khỏe
D:\02_Projects\drunken-web\play-pukey-low.bat     :: máy yếu / Chromebook (960x540)
# mở http://localhost:8080 bằng Chrome/Edge (WebGPU). Bấm chuột/phím một lần để trang được phép phát âm thanh.
```

Debug: thêm `&mfdebug=1` để xem log Media Foundation/WebCodecs; `&audiodebug=1` log XAudio2 HLE; `&memdebug=1` log VirtualAlloc lớn.

## Hạn chế / việc còn lại

- Đã mở được khóa màn chơi (bước tiến mới): đi thẳng tới sát ghế đỏ trước quầy bar (giữ W tới khi sát, ~9 lần bấm W, không cần ngắm chính xác) rồi bấm `E` → chuyển cảnh, Femme Soule xuất hiện và hội thoại ("I'm Femme Soule..."); bấm `Space` để qua hội thoại; màn "Choose" bấm chuột vào ly ở giữa (640,470) để chọn; video/cutscene cốt truyện có nút Skip (1146,670); sau đó vào thẳng **showdown Level 1 Round 1 TURN 1** (3 chai, HUD 100 máu, Challenge Bonus, nút Change 10 / Lock In, View Hand). Bằng chứng: `reports/showdown-5` (`passed=true`, 0 trap, `mem_peak_mb=2907`, `wasm_mb=4649`, audio peak 0.708; ảnh `screenshot.png` là màn showdown). `reports/showdown-1` dừng ở màn Choose; `reports/showdown-3` vào cutscene; `reports/stool-13` vào hội thoại Femme.
- Một lần hiếm gặp (`reports/stool-12`) khi chuyển cảnh vào hội thoại Femme bị `[trap] call to 0 from 352245b (thread 4128 = Foreground Worker #0)` làm thread nền dừng, màn hình đen (không tái hiện ở stool-13 và showdown-1..5 — tổng 6/7 lần vào thành công); cần theo dõi/điều tra race trong task graph/loading nếu gặp lại.
- Đã chơi thắng ván showdown đầu tiên và đi tiếp: `reports/play-2` (525 s, `passed=true`, 0 trap, `mem_peak_mb=3007`, `wasm_mb=4649`, ~37 fps với `?lowq=1`): Lock In (click 2 lần vào `(1110,560)`) → chọn ly giữa `(640,500)` → thắng ván → popup LEVEL + "Autosave Complete" → quay lại quán bar 3D ("When you want more, come talk to me.", vật gramophone phát sáng xanh).
- **Đã thắng tiếp ván 2 (Level 1 Round 2) và mở được menu nói chuyện với Femme** (`reports/play-5`, 592 s, `passed=true`, 0 trap, `mem_peak_mb=3058`, `wasm_mb=4649`, ~37 fps):
  - Sau khi thắng ván 1, game reset người chơi đứng lùi lại phía sau quầy (không còn sát ghế); phải bấm `W` (~10–16 lần) để đi tới sát quầy bar. Bấm `E` khi đã tới sát → Femme nói "Been to the restroom? Said your prayers? ..." → hiện menu **Challenge Femme / Continue Exploring / One Drink, One Chat**; bấm `E` (hoặc `Space`) chọn **Challenge Femme** → vào thẳng Level 1 Round 2 TURN 1.
  - Chiến thuật click luân phiên `(1110,560)` / `(640,500)` mỗi 3 s + `Space` mỗi 3 s tiếp tục thắng luôn Round 2 (Femme 15/12, "Hurk!") → popup/autosave → về lại bar.
  - Kinh nghiệm điều khiển camera: sau mỗi ván, game reset camera hướng thẳng vào quầy bar (nhìn Femme). Nếu click chuột ở toạ độ khác vị trí click trước đó thì camera sẽ xoay (cursor delta thành raw mouse delta); muốn giữ camera cố định khi bấm qua popup thì chỉ click lại đúng toạ độ cũ (640,500) hoặc dùng Space/Enter. Muốn ngắm xuống ghế thì dispatch `mousemove` tổng hợp `(movementX=0, movementY=+70...)` ~350 đơn vị.
  - Script tái sử dụng: `scripts/run-play.ps1` (bản play-5), `scripts/run-play6.ps1`, `scripts/run-play7.ps1`, `scripts/run-play8.ps1`, `scripts/run-play9.ps1` (lịch click/phím + mousemove tổng hợp cho toàn bộ luồng).
- **Thắng đủ 3 ván Level 1** (`reports/play-6`, 1000 s, `passed=true`, 0 trap, `mem_peak_mb=3089`, `wasm_mb=4649`, ~37 fps): thắng Round 3 (Femme 21/12, "Losing, dying, falling from grace..."), về bar với subtitle "You don't have to live. Just existing earns a gold star. So let's toast again and again in Hell." nhưng do Round 3 kết thúc sớm hơn lịch ~30 s, click thật sau đó (đổi toạ độ) xoay camera sang phía gramophone nên routine W/E đi nhầm hướng, không vào được Level 2 trong run đó.
- **Bot synthetic click không xoay camera** (`scripts/run-play7.ps1`, `run-play8.ps1`, `run-play9.ps1`): dispatch `mousemove(movementX=0,movementY=0)` + `mousedown`/`mouseup` tổng hợp trên canvas → UI showdown nhận click nhưng raw mouse delta = 0, camera 3D không bị xoay. Nhờ đó sau mỗi ván camera luôn ở góc reset (nhìn thẳng Femme); vòng lặp liên tục click 4 điểm `(1110,560)` Lock In / `(640,500)` ly / `(1085,585)` Back-Discard / `(640,500)` + Space mỗi 2 s + W (lẻ) / E (chẵn) mỗi 2 s tự chơi lại từ đầu mà không cần biết thời điểm ván kết thúc. `reports/play-7` (bị dừng giữa chừng): thắng Level 1 Round 1 (~325 s), tự về bar, tự W+E mở menu Challenge Femme → vào Round 2 (~372 s); bị kẹt ở màn dùng card "Check" (3 ly + nút Back) vì bot cũ chỉ click 2 điểm → thêm điểm Back `(1085,585)`.
- **Lỗi màn hình đen hiếm gặp #2** (`reports/play-8`, 1200 s, `passed=true`, `traps=0`, `watchdog=0`, `mem_peak_mb=2833`, ~42 fps): ngay khi vào bar (~128–131 s) vùng 3D tối dần rồi đen hoàn toàn (lúc 131 s còn thấy mờ khung tranh + ghế đỏ, 133 s mờ ghế, sau đó đen kịt) trong khi game vẫn chạy (frame 48000, 162 shader, audio 0.708, click/phím vẫn xử lý: Choose 193/197 s, cutscene skip 217–249 s). Game logic có thể vẫn tiếp tục sau màn đen nhưng không quan sát/điều khiển được; cần theo dõi (có thể liên quan exposure/eye-adaptation hoặc overlay đen). `reports/play-9` thêm probe `[px]` đọc pixel canvas mỗi 2 s (mean/black%/pink%/pointerLock) để phát hiện sớm màn đen và trạng thái UI.
- **play-10** (`reports/play-10`, 1200 s, `passed=true`, 0 trap, 0 watchdog, `mem_peak_mb=3224`, `wasm_mb=4649`, ~35.5 fps với `?lowq=1`): bot synthetic-click chu kỳ 10 điểm (Lock In `(1110,560)` / ly `(640,500)` / Back góc phải-dưới `(1075,662)` / ly / Choose `(640,633)` / ly / Lock In / ly / Back-Discard `(1085,585)` / ly) + Space/W/E liên tục đã đi qua các màn card-targeting "Check"/"Blessing", popup "Rule Change" (Accept), "Choose"; thắng Level 1 Round 1 (~560 s, popup LEVEL + Autosave), vào Level 1 Round 2 và đang giữa Round 2 khi hết 1200 s. Probe `[px]` (drawImage canvas WebGPU → 2D canvas) hoạt động (mean/black%/pink%/sample pixel), `[sv]` liệt kê file save: `GameData.sav` 4164 B + `SystemData.sav` 1866 B (đủ nhỏ để seed lại bằng `window.uewSeedFiles` sau này). RAM tăng dần ~2.8 → 3.2 GB qua 20 phút, vẫn dưới 4096 MB.
- **Lỗi nhân vật Femme bị đen trong hội thoại/showdown (ĐÃ SỬA — xem mục cuối)**: trong khi bản gốc Femme hiện đủ màu (đối chiếu screenshot Steam), bản port chỉ thấy bóng đen silhouette. Đã truy nguyên bằng frame capture (`runtime/web/uew_webgpu.js` sửa để bật capture runtime, sample 1 pixel 1×1, thêm rgb10a2unorm/AllCbs; script `scripts/cap-tex.ps1`, `cap-char.ps1`, `cap-key.ps1`, `cap-bind.ps1`, `cap-tex2.ps1`):
  - Pass scene chính (e18) có 86 draw; các RT 2560×1440 `bgra8unorm` chứa chân dung Femme nền xanh lá (green-screen, đủ màu, alpha=255 — xem `[thumb]` x7000). Draw fullscreen cuối cùng phủ pixel silhouette là một material composite (~22 KB WGSL: ACES/color-grade, sample `t3` 3840×2160 bc3, `t4`/`t5` = 2 RT chân dung 2560×1440, `t6` = texture miệng 188×100 bc7; uniform `cb2` 5 vec4 + storage buffer `t0..t2`, trong đó `r0.w = 1/t2[0]` như exposure). Ở frame Choose, `t5` bị bind thành placeholder 2×2 đen trong khi `cb2[0].z = 1` (lerp chọn hẳn `t5`) → phần chân dung = đen; pixel silhouette sau pass (HDR 0.016,0.004,0.0076) thực chất là `3 × t3` (tấm nền 3840×2160 có sẵn hình bóng tối). Ở frame hội thoại khác `t4`/`t5` đều là RT 2560×1440 thật.
  - Mô phỏng lại đoạn grading bằng Node: input hồng (0.9,0.55,0.6) → (1.64,0.45,0.58) (rất sáng), green (0,1,0) → (0,3.69,0); nên bản thân công thức WGSL không làm tối chân dung. Vấn đề nằm ở texture/RT bind cho material này (RT chân dung bị thay bằng placeholder 2×2, hoặc chroma-key/alpha của RT chân dung không được render/key đúng như bản gốc) — **chưa sửa xong**.
  - Thử ép `r0.w = 1.0` (bỏ 1/t2[0]) bằng `window.uewShaderPatch` (`reports/test-sha-3`): toàn bộ lớp composite tối đi (mất cả nền), không phải fix; hướng tiếp theo: sửa đường render/key RT chân dung 2560×1440 hoặc viết lại đoạn composite trong `uewShaderPatch` để key green và vẽ chân dung thật.
  - Bổ sung (`reports/cap-t2-1`, `cap-tex-5`, script `scripts/cap-t2.ps1`, `cap-tex5.ps1`): bind group 3 của composite: binding 16/17/18 = 3 storage buffer (t0/t1/t2; `t2[0]=0.0625` → exposure 16.0; `t2[1]=0.0625, t2[2]=0.190246, t2[3]=2, t2[4]=1.97898`), binding 19 = t3 3840×2160 bc3 (gradient trắng/hồng), 20 = t4 RT chân dung 2560×1440 (green-screen, alpha=255), 21 = t5 RT chân dung thứ 2 hoặc placeholder 2×2 đen (id 1192), 22 = t6 miệng 188×100 bc7; `cb2 = [(0,3,1,0),(0.47344,0.36481,0.5276,0.42778),(0,-0.05,0.95,0),(1,1,1,1),(0,0,0,0)]`. Đã thử thay toàn bộ `uew_body()` của composite bằng bản tự viết (key nền xanh + mix t4/t5 + tránh placeholder 2×2, `reports/test-femme-1`): shader patch áp dụng thành công (`[sha] composite body replaced`) nhưng ảnh Choose/hội thoại **không đổi** (vẫn silhouette đen) → silhouette nhìn thấy không phải do riêng draw composite fullscreen này quyết định (bị draw/pass khác ghi đè, hoặc nằm ở chuỗi pass UMG e82–e84/RT khác). Cần xác định đúng event/pass ghi pixel silhouette cuối cùng trước khi viết fix.
  - **Nguyên nhân thật & fix (đã kiểm chứng)**: trace pixel (640,250)/(380,150)/(640,560) qua từng pass (`reports/cap-trace-2/3/4`, `cap-trace*.ps1` với `window.uewCapturePixels` + `window.uewKeepShaders`):
    - SceneColor `t765` sau e18 + các pass chiếu sáng e32–e42 **đã chứa Femme đủ màu** (đo tại (640,250) sau e18 d45 = (1.334,0.382,0.438); trạng thái "sáng" mean t765 sau e42 = (2.79,1.51,1.57) — ảnh Choose có lúc nền tối đen, có lúc cửa kính hồng sáng do animation/fade). Composite d45 (t3/t4/t5/t6) + green-screen RT 2560×1440 hoạt động bình thường — các giả thuyết placeholder 2×2 / chroma-key trước đó là **sai hướng**.
    - **Thủ phạm là pass e46**: 1 draw fullscreen (vs 3670, ps 120.468 ký tự WGSL! `cb1` 351 vec4, `cb3` 54 vec4; input: depth t0=t758, GBuffer t1=t767/t2=t769/t3=t771, t4=output e20 (25 draw, buffer vector RG=0.5), depth+stencil t5/t6=t2514 (e12), SceneColor t7=t765). Với pixel có custom stencil trong [cb3[48].w..cb3[49].x], shader chạy nhánh shading khổng lồ và ghi **đen (0,0,0,1)** tại vùng Femme (cả trạng thái sáng lẫn tối); ngoài dải stencil thì chỉ nhân SceneColor. Sau đó: e47/e48 (post/bloom prep), e49 (bokeh DOF), e50 (trộn overlay `t777` của e45: glow/silhouette/?/nến), bloom, e82 (tonemap), e83 copy, e84 (CRT/vignette + UI).
    - Thử `window.uewShaderPatch` thay `uew_body()` của e46 bằng passthrough SceneColor (`t7`) → `reports/test-e46-1`: Choose hiện **Femme đủ màu** (tóc hồng, mắt dị sắc, cầm ly, cửa kính hồng) — xác nhận e46.
    - **Fix built-in** trong `runtime/web/uew_webgpu.js` (`uewg_shader_create`): nhận diện shader e46 bằng `var<uniform> cb1: array<vec4<f32>, 351>;` + `var<uniform> cb3: array<vec4<f32>, 54>;` + `var t7: texture_2d<f32>;` → chèn đầu `uew_body()`: `o0 = vec4(textureSample(t7, s1, screenUV).xyz, 1.0); return;` (bỏ qua nhánh lỗi). Verify `reports/test-femme-fix1` (214 s, `passed=true`, `game_fps=37.4`, 0 page error): ảnh 199/204 s Femme đủ màu. Còn phải kiểm chứng run dài (showdown trong ván, cutscene, walk-around) + 100% game.
    - Ghi chú phụ: `test-e46-2` (380 s) bot kẹt ở tutorial WASD (không liên quan patch) nên `passed=false`.
    - **Verify run dài (`reports/play-11`, 1180 s, `passed=true`, `fps=33.5`, `mem_peak_mb=2958`, `wasm_mb=4649`, 0 trap/watchdog/page error)**: với patch built-in, Femme hiện **đủ màu** ở Choose (204 s), hội thoại trong ván + treo bình 5 1 1 "This one?" (266 s), bàn uống + "?" (270/274 s), khung tranh + card "Drunken Deception / Double-Fist Lv. 1" (300 s), Choose 3 ly (330/420/520/600 s), Check bình 5 1 1 (1000 s)… tới 1170 s — khớp phong cách screenshot gốc. Bot 10-click bị kẹt vòng lặp Choose ↔ màn picker bình 5 1 1 + Back từ ~300 s (điểm click `(640,500)`/`(1110,560)` không trúng bình/ly trong màn picker) nên không thắng ván nào trong run này; cần bổ sung điểm click cho màn picker (bình ~(230..400, 300), ly ~(510,580)/(775,580)) để chơi tiếp.
    - **play-12** (`reports/play-12`, 1260 s, chu kỳ click 18 điểm `scripts/run-play12.ps1`, `passed=true`, `fps=34.1`, `mem_peak=3175`, 0 page error/trap, watchdog=1): bot thoát được vòng lặp cũ, chơi trọn ván Level 1 Round 1 từ ~300 s tới ~890 s (Choose 3 ly, màn picker bình 5 1 1, "Check"/"?" , các lượt rót-rót; ảnh 866 s: Femme đủ màu "Go on, Darling, you can pick first.", FEMME 6/18 – YOU 6/12). Bot click mù nên uống quá → **thua ván lần đầu tiên: BAD END / PERDITION** (898 s) → màn LEVEL 2/20 (giữ cấp người chơi sau khi chết) + "Autosave Complete" (902 s) → title screen (912 s) → cutscene cửa "Pandemonium / I'll be waiting for you in Hell..." (916 s) → **đứng hình vì bot bấm trúng "Quit Game" ở title screen**: log ngay sau đó có `[load] LoadLibrary(api-ms-win-appmodel-runtime-l1-1-2) from 9927445` + **`[exit] ExitProcess(0)`** (`[exit] stack: 9950813 6d22800 6bcb61c`) ở ~923 s; game tự thoát nên runtime giữ frame cuối (watchdog báo sau 8 s, chỉ còn GameThread + thread 4204). Không phải lỗi treo của runtime — chỉ là click mù trên title trúng nút Quit (Settings/Quit nằm ở `(640,~474/520)`, chu kỳ 18 điểm có `(640,480)/(640,500)`).
  - **play-12b** (`reports/play-12b`, 1260 s, cùng script, `passed=true`, `fps=25.6`, `mem_peak=3333`, `wasm=4748`, 0 trap, **0 watchdog**): KHÔNG treo — xác nhận "treo" ở play-12 chỉ do ExitProcess(0) khi bot bấm Quit Game. Diễn biến: bot thua → BAD END/PERDITION → New Game (LEVEL 2/20, Max Intoxication 16, Starting Hand 0, Max Hand 3 (+1)) → title → cutscene cửa Pandemonium chạy bình thường → vào run mới, **thắng Level 1 Round 1 và Round 2**, tới **Level 1 Round 3** (1246 s, popup hướng dẫn "Hell's Liquor Combinations" + nút OK `(640,485)`) thì hết giờ — lần đầu tiên gom 2 win + vào Round 3 trong cùng một run. Đã chạy tiếp `play-13` (2400 s, cùng chu kỳ 18 điểm) để thử thắng nốt Round 3 → clear Level 1.
  - **Git**: repo ngoài đã đổi branch `master` → `main`, thêm README, remote `origin = https://github.com/longurara/drunken_wasm.git` (private), push thành công (`refs/heads/main` = `db9e8f4`). `UEWASM` vẫn là gitlink trỏ commit `5f887a1` (local `UEWASM` main đang ahead 10 commit so với remote `T4ctica1YT/UEWASM`, chưa push).
- Vẫn chưa chơi hết 100% game: đã thắng Level 1 Round 1 (play-10) và Round 2 (play-5/7), Round 3 (play-6) nhưng chưa gom đủ trong một run để lấy Silver Soul trong gương WallMirror → Silver Key; chưa qua Level 2/3/4, các ending và credit trong game.
- Thử tắt thêm Lumen/VolumetricFog/SSR trong `?lowq=1` không cải thiện FPS (21.0 fps ở mốc 4200 frame) nên đã bỏ, giữ lowq theo scalability groups.
- **Profile `?perf=1` (`reports/perf-lowq-1`, 330 s, `lowq=1`, `passed=true`, fps=29.7, `mem_peak=2831`, 0 trap/watchdog)**:
  - 3D walk/menu 38–58 fps; màn hội thoại/Choose có nền 3D bar (150–300 s) ~29–30 fps (33.5 ms/frame): **RHIThread 10.0, RenderThread 9.2, Foreground Worker #0 5.8, GameThread 4.7**, Audio 0.6, idle ~2 ms → nghẽn CPU/WASM + RHI encode chứ không phải GPU. `[webgpu]` báo **87 pass/frame, 779–804 draw**, ~70 buffer write (1.1–1.8 MB), CB ring 183 KB (2018 hit / 58 unchanged / 834 shared / 134 copy), res groups 380 memo / 68 cached / 617 hashed / 0 new. Video cutscene (ElectraPlayer::Video decoder) làm rớt 8–27 fps ở ~145–165 s.
  - `reports/perf-lowq-2` (thêm `[SystemSettings] r.BloomQuality=2, r.ReflectionMethod=0, r.VolumetricFog=0` cho lowq=1): chỉ giảm 87→81 pass/frame, màn nặng vẫn ~29.5–30.5 fps (`fps` trung bình 27.5) → **không hiệu quả**, đã revert (giữ lowq như cũ).
  - `reports/perf-lowq-3` (`lowq=1&perf=1&res=960x540`, 240 s, `passed=true`, fps tb 30.8): màn walk 90–140 s tăng nhẹ 41–42 fps (so với 38–40), nhưng màn hội thoại có nền 3D (150–240 s) **vẫn ~30–31 fps** (33 ms/frame; RHI 9.6, Render 9.0, Worker 5.3, Game 4.6; 86 pass/780 draw) → khẳng định nghẽn CPU/RHI-encode trong WASM, giảm resolution chỉ giúp phần GPU. Muốn nhanh hơn nữa phải giảm draw/pass của scene 3D (82+86+39+25+154 draw…) hoặc tối ưu sâu runtime — chưa làm trong phiên này.
- **Tối ưu RAM thêm (đợt 2 — native stacks, ring, wasm growth cap, file cache)**:
  - Đo bằng `[mem]` (thêm chẩn đoán vào `gpu_wgpu.c`/`host.c`/`rt.c`): `runtime heap` (wasm - 4096) trước đây 553 MB; trong đó **green-thread native stacks**: 34–40 thread × 4 MB = 136–148 MB (peak), nhưng độ sâu stack native thực tế chỉ **2 KB** (code lifted chạy trên guest stack trong guest MEM; stack native chỉ chứa frame C của runtime). Ngoài ra: Emscripten `MEMORY_GROWTH_GEOMETRIC_CAP` mặc định 96 MB → mỗi lần wasm grow cộng thêm tới 96 MB slack (wasm 4649 MB dù sau MEM chỉ dùng ~4200); JS file-block cache (`uew_files.js`) mặc định 682 MB (nằm ở JS heap, `cache 504 of 682 MB` trong report).
  - Thay đổi:
    1. `host.c`: theo dõi `host_ctx_stats` (live/peak ctx, bytes stack, deepest dùng) + in vào dòng `[mem] runtime heap … green ctx … native stacks … deepest …; wasm before/after MEM`.
    2. Giảm native stack: green thread 4 MB → **1 MB** (`sched.c:104`, `sched_mt.c:454`), deep chain 8 MB → **2 MB** (`sched.c:141`, `sched_mt.c:234`), fiber 2 MB → **1 MB** (`hle_more.c:124`).
    3. `gpu_wgpu.c`: upload ring 32 MB → **16 MB**.
    4. `rustlift/src/bin/uewbuild.rs`: thêm `-sMEMORY_GROWTH_GEOMETRIC_CAP` (env `UEW_MEM_GROWTH_CAP`, default **8MB** thay vì 96MB của Emscripten).
    5. `uew_files.js`: `?lowq` (không kèm `?cachemb=`) tự hạ file block cache xuống **256 MB**; `play-pukey-low.bat` thêm `&cachemb=256`.
  - Kết quả đo (cùng script `run-play12.ps1`):
    - `ram-1` (bản cũ, 230 s): `passed=true`, fps 36.2, `mem_peak=2861`, **wasm 4649 MB**, runtime heap 553 MB (green ctx 34 live/peak 37, 136/148 MB stacks, deepest 2 KB).
    - `ram-2` (stacks 1/2/1 MB + ring 16 MB, 230 s): `passed=true`, fps 32.7, `mem_peak=2871`, **wasm 4549 MB** (–100 MB), runtime heap 453 MB (40 MB stacks).
    - `memboot-2` (– thêm growth cap 8 MB, 70 s): `passed=true`, `mem_peak=2824`, **wasm 4476 MB** (–173 MB so với gốc), runtime heap 380 MB; không có cảnh báo stack overflow/coroutine nào.
    - `memboot-3`: đo `[memboot]`: wasm trước MEM 64 MB → sau `malloc(4096 MB)` 4139 MB → sau `hle_init` 4251 MB (96 MB slack cũ + ~16 MB thật).
    - `ram-3` (1500 s, build đã bật default 8 MB cap + lowq cache 256 MB): (kết quả ghi sau khi chạy xong).
- Input tự động: `uewasm-cli --click` luôn di chuột tới toạ độ trước khi click nên làm xoay camera; muốn click không xoay camera phải dispatch `mousedown/mouseup` tổng hợp trên canvas, hoặc `mousemove` với `movementX/Y` để ngắm chính xác (đã dùng trong `reports/stool-6`, `aim-1`, `calib-1`). Đã kiểm chứng phím `E`/`Q` hoạt động trong menu Settings (`reports/etest-1`: Q/E đổi tab General ↔ Language), nên việc không kích hoạt được tương tác ở quầy bar không phải do phím E bị mất.
- FPS gameplay ~21 fps trên GPU tích hợp Intel Xe ở 1280×720 chất lượng mặc định (headless); dùng `play-pukey-low.bat` / `?lowq=1` đạt ~34–45 fps. Chưa có máy Chromebook thật để đo trực tiếp; mức RAM 2.8 GB + wasm 4.65 GB + low mode phù hợp máy 4–8 GB RAM.
- Slab 1.5 GB (32 MB/size class) đã chạy ổn qua luồng test trên; nếu gặp OOM ở màn nặng hơn có thể tăng lại (sửa `scripts\patch-exe.js`: `0x07` = 3 GB slab, `0x0f` = 6 GB) rồi build lại với `--mem-mb` tương ứng (4096/8192).

## Mobile touch controls (theo Reflux Player iOS `DGTouch.cpp`) + deploy Cloudflare (Worker + R2)

- **Điều khiển cảm ứng** (`UEWASM/runtime/web/uew_host.js`, commit UEWASM `ea58c0c`; `shell.html` thêm viewport `user-scalable=no, viewport-fit=cover` + `touch-action:none`):
  - Tham khảo `huzaifahshahid71-ops/Drunken-Goddess-Reflux-iOS` (`Player/Source/DrunkenGoddess/DGTouch.cpp/.h`) — bản reimplementation UE 5.8 cho iOS/Android, không copy code C++ mà viết lại lớp touch trong `uew_host.js`, đẩy vào cùng hàng đợi input của runtime (`[1,vk]` key down, `[2,vk]` key up, `[4,x,y,dx,dy]` mouse move/look, `[5,btn,down]` chuột trái).
  - **Chỉ tự bật trên iOS/Android** (UA `iPad|iPhone|iPod|Android` hoặc iPadOS `MacIntel` + `maxTouchPoints > 1`); desktop và laptop cảm ứng Windows **không** hiện overlay (tránh bị che/lag). `?touch=1` bật cưỡng bức (test desktop), `?touch=0` tắt, `?touch=auto`; tinh chỉnh `?touchalpha=80`, `?touchsize=1.2`, `?touchlook=100`, `?touchdebug=1`.
  - Chế độ đi bộ (khi `Module.uewWantLock` / `uewShowCursor === false`): 42% màn hình bên trái là cần ảo nổi (bắt đầu tại chỗ ngón tay, vòng R=130pt@1080p, knob, deadzone 0.15, kéo lên = W, xuống = S, ngang = A/D); kéo phần còn lại = quay camera (event 4 với `movementX/Y`, nhân `touchlook`); chạm ngắn (<0.4 s, <14pt) = click trái (tương tác); nút tròn góc phải trên (0.955, 0.10) = Esc (menu), nút **E** (0.88, 0.72) = phím E; ngoài chế độ đi bộ ngón tay làm chuột (touch down = di chuột + chuột trái nhấn, kéo = move, nhả = nhả chuột) cho hội thoại/menu/chọn thẻ/chọn ly. Xoay dọc hiện lớp "Rotate to landscape" (chỉ mobile thật).
  - Test `reports/test-touch-2` (210 s, `touch=1&touchdebug=1`): `wl=1` → `walk=1 on=1`; stick kéo lên báo `w1`; look kéo ngang ±60 (`look 60 0`, `look -60 0`); nút E `job=4`; tap `end look tap` → click; vào UI `walk=0 on=0` rồi chuyển sang chuột. Desktop mặc định trong `reports/cf-local-1`: `touch=off`.
- **Deploy Cloudflare** (`scripts/cloudflare.js`, `deploy-cloudflare.bat`, `.gitignore` thêm `/deploy/`, `/.wrangler/`; README cập nhật):
  - Mô hình: **Worker static assets** giữ shell nhỏ (`index.html`, `game.js`, `favicon.ico`, `_headers` COOP/COEP) + **R2 bucket public `r2.dev`** giữ file nặng (`wasm/game.wasm.0..24`, `data/*`), CORS `GET/HEAD` + `Range` + `ExposeHeaders` + origin `*`, có `Cache-Control` (wasm immutable, data 1 ngày). `uew_files.js` nhận `Module.uewDataUrl` = `[redacted-url]data/`; `index.html` được sinh lại với parts trỏ R2 kèm `?v=<buildtag>` (hash `game.js` + `data/index.txt` + size/mtime wasm) để rebuild không trộn part cũ.
  - R2: bucket `pukey-goddess-data`, URL `[redacted-url]`; đã upload 112 file / 1687.4 MB (87 data + 25 wasm), probe `Range` → **206**, `Access-Control-Allow-Origin: *`, `Content-Range`, wasm query `?v=` vẫn trả đúng part `application/wasm`; `data/index.txt` 206 bytes 0-9/2469.
  - Wrangler 4.177 tự "delegate" Pages project mới sang Workers static assets khi phát hiện agent; đã **xoá project Pages** `pukey-goddess-shot-trick` (`wrangler pages project delete`) và chuyển hẳn sang Worker: `wrangler deploy --name pukey-goddess-shot-trick --assets deploy/cloudflare --compatibility-date 2026-12-25` → **[redacted-url]** (upload 3 file, ~2.5 s; curl kiểm tra có `cross-origin-opener-policy: same-origin`, `cross-origin-embedder-policy: require-corp`, HTML trỏ R2, credit `Ported by Hikari (@longurara)`; `*.pages.dev` cũ trả 530).
  - Upload R2 incremental theo md5 (`deploy/r2-upload.json`), `--force` để up lại tất cả; `node scripts/cloudflare.js r2|site|all|prepare`.
  - Test local với mock R2 CORS+Range (`reports/cf-local-1`, 75 s, `lowq=1`): `passed=true`, fps 56.6, `coi=true`, `base=http://127.0.0.1:8931/data/`, tải 753 MB cross-origin, 0 MB refetched, màn chọn ngôn ngữ hiển thị đúng.
  - Test R2 thật qua trình duyệt local (`reports/cf-r2-2`, 120 s, `lowq=1`, `deploy/cloudflare` trỏ R2 thật): `passed=true`, fps 56.3, `coi=true`, `touch=off` (desktop), tải 753 MB từ `[redacted-url]`, 0 MB refetched, 0 page error; R2 + CORS + Range + COOP/COEP chạy đúng end-to-end.

## iOS đen màn hình + bản "lite" wasm32 (memory32) cho máy yếu

- **Nguyên nhân iOS đen thui**: bản chính build bằng wasm64 (`mem64: true`, `UEW_MEM64`, guest 4096 MB) nên cần WebAssembly **Memory64**. Safari iOS chỉ hỗ trợ Memory64 từ **iOS 27.3 / Safari 27.3 (14/12/2026)** (WebGPU thì có từ iOS 26). Trên iOS cũ hơn, tải xong code wasm thì compile/instantiate lỗi; trước đây lỗi chỉ hiện dòng chữ 13px góc dưới trái nên trông như màn hình đen. Ngoài ra game cần ~4–4,5 GB bộ nhớ wasm nên Safari iOS còn có thể tự kill tab nếu thiếu RAM.
- **Sửa chẩn đoán trong shell** (`shell.html`, `mem64-check.html`, `uew_webgpu.js`; đã build lại `uewbuild.exe`):
  - Preflight trước khi tải wasm: kiểm tra WebGPU (`navigator.gpu`) + Memory64 (`WebAssembly.validate` đoạn wasm memory64) → thiếu thì hiện overlay lỗi toàn màn hình, chữ to, tiếng Việt, kèm UA, **không tải 600 MB vô ích**. Thiếu Memory64 mà có WebGPU → hiện nút "Mở bản nhẹ (wasm32) →" trỏ sang Worker lite.
  - Lỗi tải/khởi động wasm (`instantiateStreaming` catch), lỗi WebGPU (`requestAdapter` null, `requestDevice` fail, không tạo được canvas), lỗi JS trước khi có frame đầu đều hiện overlay thay vì màn hình đen. `#status` chuyển ra giữa-dưới, nền tối, tự ẩn khi rỗng.
  - Test overlay: `reports/preflight-nogpu-1` (giả `navigator.gpu` undefined → overlay WebGPU, không tải game.js/wasm), `reports/preflight-nomem64-1` (giả `WebAssembly.validate` false → overlay Memory64), `reports/preflight-local-1` (mock R2, preflight qua, boot bình thường 55 fps, passed=true).
- **Bản lite wasm32** (`scripts/build-lite.js` → `builds/PUKEY_GODDESS_SHOT_TRICK/web32`):
  - Dùng lại `gen/` đã lift, `uewbuild compile` với `mem64:false`, `web_name:"web32"`, tạm đổi `gen/meta.c` `GUEST_MEM_MB = 4096ull` → `3584ull` rồi khôi phục nội dung + mtime để build chính (4096, wasm64) không bị ảnh hưởng. Emscripten wasm32 với `-sMAXIMUM_MEMORY=4GB` link OK. Compile 44 s (71 file), wasm32 **531,2 MB (506,6 MiB) / 22 parts** (main: 624,9 MB / 25 parts). `web32/index.html` lấy từ main, thay parts và thêm `window.uewMem32 = true` để bỏ điều kiện Memory64 (vẫn bắt buộc WebGPU). Data dùng chung với main.
  - Test local mock R2 (`reports/lite-local-1`, 140 s, `lowq=1`): `passed=true`, fps 59.1, `coi=true`, wasm before/after MEM **64/3625 MB**, runtime heap **388 MB** (còn ~130 MB trần 4 GiB), 34 green ctx / 34 MB stacks, 67 shader, 0 page error; ảnh chụp màn hình chọn ngôn ngữ hiển thị đúng.
  - Giới hạn: guest 3584 MB thay vì 4096 MB (play-13 từng dùng tới 3758 MB guest ở bản 4096) → chơi rất lâu/nặng có thể hết bộ nhớ; máy yếu vẫn cần ~3,9 GB wasm + WebGPU. Trên iOS 26–27.2 bản lite bỏ được điều kiện Memory64 nhưng Safari iOS vẫn có thể kill tab nếu thiếu RAM.
  - Deploy: R2 thêm prefix `wasm32/` (22 object, 506,6 MB, cùng bucket `pukey-goddess-data`/CORS), Worker `pukey-goddess-lite` (static assets) → **[redacted-url]**; Worker chính `pukey-goddess-shot-trick` được deploy lại với preflight/overlay mới. `scripts/cloudflare.js` thêm `--lite`; thêm `deploy-cloudflare-lite.bat`.
  - Test R2 thật cho bản lite (`reports/lite-r2-1`, 130 s, `lowq=1`, `deploy/cloudflare-lite` trỏ R2 thật): `passed=true`, fps 59.4, `coi=true`, `mem32=1`, `env=1`, parts từ `wasm32/...?v=cecfa2652d`, data `r2.dev/data/`, 0 page error; curl Worker lite có COOP/COEP, R2 `wasm32/game.wasm.0` trả 206 + `application/wasm` + CORS `*`.
