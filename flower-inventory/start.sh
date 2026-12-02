#!/usr/bin/env bash
# お試し用の起動スクリプト（Mac / Linux）。初回は部品のインストールがあるため数分かかります。
set -e
cd "$(dirname "$0")"
PY=$(command -v python3 || command -v python) || { echo "Python 3.12以上が必要です。https://www.python.org/downloads/ から入れてください。"; exit 1; }
[ -d .venv ] || "$PY" -m venv .venv
. .venv/bin/activate
pip install -q -r requirements.txt
python manage.py migrate -v0
python manage.py setup_shop --demo-users
echo
echo "================================================"
echo " ブラウザで http://127.0.0.1:8000 を開いてください"
echo "   店長　　 ユーザー名 tencho / パスワード demo1234"
echo "   スタッフ ユーザー名 staff  / パスワード demo1234"
echo " 止めるときは、この画面で Ctrl+C を押します"
echo "================================================"
python manage.py runserver "${HOST:-127.0.0.1}:8000"
