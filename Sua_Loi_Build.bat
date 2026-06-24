@echo off
chcp 65001 > nul
title Hướng dẫn sửa lỗi cài đặt Electron - Math Arena Game Studio
cls

echo =========================================================================
echo       HƯỚNG DẪN SỬA LỖI VÀ TẠO FILE EXE CHO MATH ARENA GAME STUDIO
echo =========================================================================
echo.
echo LỖI BẠN GẶP PHẢI: "Electron failed to install correctly..."
echo.
echo NGUYÊN NHÂN CHÍNH:
echo 1. Thư mục chứa game nằm trong đường dẫn có dấu tiếng Việt và dấu cách:
echo    "K:\tải xuống\C-ng-inh-Thu-n-main..."
echo    =^> Điều này khiến script tải file .exe của Electron bị lỗi đường dẫn trên Windows!
echo 2. Kết nối mạng tải gói cài đặt từ GitHub bị gián đoạn.
echo.
echo =========================================================================
echo BƯỚC 1: DI CHUYỂN THƯ MỤC CÀI ĐẶT (QUAN TRỌNG NHẤT!)
echo =========================================================================
echo Bạn hãy sao chép (copy) hoặc di chuyển nguyên thư mục:
echo "C-ng-inh-Thu-n-main"
echo Sang một đường dẫn đơn giản, KHÔNG CÓ DẤU TIẾNG VIỆT và KHÔNG CÓ DẤU CÁCH.
echo.
echo Ví dụ đề xuất:
echo - Di chuyển sang ổ C:   C:\MathGame
echo - Hoặc sang ổ K:        K:\MathGame
echo.
echo =========================================================================
echo BƯỚC 2: CÁC LỰA CHỌN SỬA LỖI TỰ ĐỘNG
echo =========================================================================
echo Hãy chọn một trong các phím sau để hệ thống tự động xử lý:
echo.
echo [1] Tự động xoá node_modules cũ, cấu hình Mirror tải nhanh, cài lại Electron và Build
echo [2] Chỉ chạy lệnh Build và Đóng gói tạo file EXE cài đặt (Chạy sau khi đã cài đặt thành công)
echo [3] Kiểm tra thử phiên bản Node.js hiện tại của máy bạn
echo [4] Thoát
echo.

set /p choice="Nhập lựa chọn của bạn (1-4) rồi ấn Enter: "

if "%choice%"=="1" goto clean_install
if "%choice%"=="2" goto build_exe
if "%choice%"=="3" goto check_node
if "%choice%"=="4" goto exit

:clean_install
cls
echo -------------------------------------------------------------------------
echo Đang tiến hành xoá sạch và cài đặt lại với máy chủ tối ưu tải nhanh...
echo -------------------------------------------------------------------------
echo.
echo 1. Đang xoá thư mục node_modules cũ...
if exist node_modules (
    rd /s /q node_modules
)
if exist package-lock.json (
    del /q package-lock.json
)

echo 2. Cấu hình biến môi trường Mirror tải nhanh (Tránh lỗi chặn tải file từ GitHub)...
set ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/

echo 3. Tiến hành chạy lệnh cài đặt sạch với NPM...
call npm install --foreground-scripts

echo.
echo 4. Biên dịch mã nguồn Frontend và Backend...
call npm run build

echo.
echo 5. Khởi động thử game ở chế độ ứng dụng cửa sổ (Electron)...
call npm run electron:dev
pause
goto exit

:build_exe
cls
echo -------------------------------------------------------------------------
echo Đang tiến hành đóng gói ứng dụng thành file cài đặt .EXE duy nhất...
echo -------------------------------------------------------------------------
echo.
echo Cấu hình biến môi trường Mirror đề phòng:
set ELECTRON_BUILDER_BINARIES_MIRROR=https://npmmirror.com/mirrors/electron-builder-binaries/
set ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/

echo 1. Đang build code mới nhất...
call npm run build

echo 2. Tiến hành đóng gói tạo file EXE cài đặt cho Windows (64-bit)...
call npm run electron:build

echo.
echo -------------------------------------------------------------------------
echo HOÀN THÀNH ĐÓNG GÓI!
echo -------------------------------------------------------------------------
echo Thư mục chứa file cài đặt .EXE của bạn là:
echo =^> [Thư mục game]\dist-electron\
echo.
echo Hãy mở thư mục "dist-electron" để lấy file setup "Math Arena Game Studio Setup.exe" nhé!
pause
goto exit

:check_node
cls
echo Phiên bản Node.js hiện tại:
call node -v
echo.
echo Phiên bản NPM hiện tại:
call npm -v
echo.
pause
goto exit

:exit
echo Cảm ơn bạn đã trải nghiệm sản phẩm! Tắt cửa sổ này để tiếp tục.
exit
