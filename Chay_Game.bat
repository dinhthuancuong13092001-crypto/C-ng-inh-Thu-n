@echo off
chcp 65001 > nul
title Khởi Động Nhanh - Math Arena Game Studio
cls

echo =========================================================================
echo               MỞ GAME NHANH - MATH ARENA GAME STUDIO (DESKTOP APP)
echo =========================================================================
echo.
echo Hệ thống đang chuẩn bị môi trường chạy game tự động...
echo Vui lòng đợi trong giây lát...
echo.

:: Thiết lập biến môi trường tải siêu nhanh đề phòng cần thiết
set ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/
set ELECTRON_BUILDER_BINARIES_MIRROR=https://npmmirror.com/mirrors/electron-builder-binaries/

:: Kiểm tra nếu thư mục node_modules chưa tồn tại
if not exist node_modules (
    echo [THÔNG BÁO] Phát hiện chưa cài đặt thư viện! Đang tiến hành cài đặt tự động...
    echo Lần đầu cài đặt có thể mất 30-60 giây, vui lòng giữ kết nối mạng.
    call npm install --foreground-scripts
)

:: Kiểm tra nếu chưa build mã nguồn (thiếu thư mục dist)
if not exist dist (
    echo [THÔNG BÁO] Đang biên dịch mã nguồn trò chơi...
    call npm run build
)

echo.
echo =========================================================================
echo ĐÃ SẴN SÀNG! ĐANG KHỞI ĐỘNG CỬA SỔ TRÒ CHƠI...
echo =========================================================================
echo.

:: Khởi động trò chơi trực tiếp bằng Electron
call npm run electron:dev

pause
