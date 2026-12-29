@echo off
chcp 65001 >nul
set GIT="C:\Program Files\Git\cmd\git.exe"
if not exist %GIT% set GIT=git
%GIT% add .
%GIT% commit -m "auto update"
%GIT% push
pause
