
@echo off
echo Starting RightGuide...

set DB_HOST=127.0.0.1
set DB_NAME=rightGuideDB
set DB_USER=root

set /p DB_PASS=Enter MySQL password: 

C:\DevTools\php\php.exe -d log_errors=1 -d error_log=php-errors.log -S localhost:8000 -t . router.php

pause