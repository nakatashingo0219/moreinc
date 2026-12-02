@echo off
chcp 65001 >nul
cd /d "%~dp0"
where py >nul 2>nul && (set PY=py -3) || (set PY=python)
if not exist .venv (%PY% -m venv .venv || (echo Python 3.12以上が必要です。https://www.python.org/downloads/ から入れてください。& pause & exit /b 1))
call .venv\Scripts\activate.bat
pip install -q -r requirements.txt
python manage.py migrate -v0
python manage.py setup_shop --demo-users
echo.
echo ================================================
echo  ブラウザで http://127.0.0.1:8000 を開いてください
echo    店長     ユーザー名 tencho / パスワード demo1234
echo    スタッフ ユーザー名 staff  / パスワード demo1234
echo  止めるときは、この画面で Ctrl+C を押します
echo ================================================
python manage.py runserver 127.0.0.1:8000
