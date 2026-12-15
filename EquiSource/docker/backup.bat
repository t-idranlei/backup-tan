@echo off
set BACKUP_DIR=%~dp0..\backups
if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%"
set DUMP_FILE=%BACKUP_DIR%\all_%date:~-4%-%date:~3,2%-%date:~0,2%.sql
echo Starting backup at %date% %time%...
docker exec equisource-db mysqldump -u root -prootpass --all-databases --routines --triggers --events --single-transaction --skip-lock-tables > "%DUMP_FILE%"
if %ERRORLEVEL% EQU 0 (
    echo Backup succeeded: %DUMP_FILE%
) else (
    echo Backup FAILED with error code %ERRORLEVEL%
)
forfiles /P "%BACKUP_DIR%" /M all_*.sql /D -30 /C "cmd /c del @path" 2>nul