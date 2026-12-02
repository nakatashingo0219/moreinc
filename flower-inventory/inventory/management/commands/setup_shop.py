"""保管場所と商品を登録する。

  python manage.py setup_shop                # 保管場所＋Airレジに登録されている30商品
  python manage.py setup_shop --sample       # 保管場所＋動作確認用の仮の20品目（テスト用）
  python manage.py setup_shop --demo-users   # 動作確認用のユーザーも作る（開発環境のみ）

Airレジの商品が増えたときは、画面の「商品」→「Airレジの商品一括編集ファイルから登録」で
最新のファイルを取り込む。
"""

from django.conf import settings
from django.contrib.auth.models import User
from django.core.management.base import BaseCommand, CommandError

from inventory.models import Location, Product
from inventory.services import CATEGORY_LOCATION

LOCATIONS = [
    ("店頭", True),
    ("フラワーキーパー（冷蔵ケース）", False),
    ("バックヤード", False),
    ("資材棚", False),
    ("倉庫", False),
]

# Airレジに登録されている商品（2026-12-01 ダウンロードの「商品一括編集」ファイルより）
# （Airレジ商品ID, 商品名, カテゴリ）。商品コードは「AR＋商品ID」にする
AIRREGI_PRODUCTS = [
    ("10002", "小花", "切花"),
    ("10003", "小花セット", "切花"),
    ("10004", "祝フラワーアレンジ", "切花"),
    ("10005", "供フラワーアレンジ", "切花"),
    ("10006", "花束", "切花"),
    ("10007", "観葉植物", "鉢物"),
    ("10008", "花鉢", "鉢物"),
    ("10009", "パン", "食品"),
    ("10010", "コーヒー", "食品"),
    ("10011", "ガム", "食品"),
    ("10012", "花ギフト券", "花ギフト券"),
    ("10013", "JFN委託商品", "JFN"),
    ("10014", "JFN手数料", "JFN"),
    ("10015", "ラッピング代", "ラッピング"),
    ("10016", "延命剤", "延命剤"),
    ("10017", "種", "種"),
    ("10018", "仏花", "切花"),
    ("10019", "墓花", "切花"),
    ("10020", "榊", "切花"),
    ("10021", "チェアパット", "雑貨"),
    ("10022", "盛花", "切花"),
    ("10023", "生花", "切花"),
    ("10024", "生花セット", "切花"),
    ("10025", "袋代", "ラッピング"),
    ("10026", "ドライフラワー", "ドライフラワー"),
    ("10027", "プリザーブドフラワー", "プリザーブドフラワー"),
    ("10028", "シャボンフラワー", "シャボンフラワー"),
    ("10029", "造花", "造花"),
    ("10030", "その他", "その他"),
    ("10031", "多肉植物", "多肉植物"),
]

# 動作確認・テスト用の仮の20品目（--sample）
PRODUCTS = [
    ("P001", "パキラ 3号", "ぱきら", "観葉植物", "鉢", "店頭", 5),
    ("P002", "パキラ 6号", "ぱきら", "観葉植物", "鉢", "店頭", 2),
    ("P003", "ガジュマル 4号", "がじゅまる", "観葉植物", "鉢", "店頭", 3),
    ("P004", "モンステラ 6号", "もんすてら", "観葉植物", "鉢", "店頭", 2),
    ("P005", "サンスベリア 5号", "さんすべりあ", "観葉植物", "鉢", "店頭", 2),
    ("P006", "ポトス 3.5号", "ぽとす", "観葉植物", "鉢", "店頭", 5),
    ("P007", "ドラセナ（幸福の木） 7号", "どらせな こうふくのき", "観葉植物", "鉢", "バックヤード", 1),
    ("P008", "エバーフレッシュ 6号", "えばーふれっしゅ", "観葉植物", "鉢", "店頭", 1),
    ("P009", "フィカス・ウンベラータ 7号", "ふぃかす うんべらーた", "観葉植物", "鉢", "バックヤード", 1),
    ("P010", "オリーブ 6号", "おりーぶ", "観葉植物", "鉢", "店頭", 2),
    ("P011", "多肉植物 2.5号", "たにくしょくぶつ", "鉢物", "鉢", "店頭", 10),
    ("P012", "胡蝶蘭 3本立ち", "こちょうらん", "鉢物", "鉢", "バックヤード", 1),
    ("P013", "シクラメン 5号", "しくらめん", "鉢物（季節）", "鉢", "店頭", 5),
    ("P014", "ポインセチア 5号", "ぽいんせちあ", "鉢物（季節）", "鉢", "店頭", 5),
    ("P015", "プリザーブドフラワー（ドーム型）", "ぷりざーぶどふらわー", "プリザーブド・ドライ", "個", "店頭", 3),
    ("P016", "鉢カバー 6号用", "はちかばー", "資材", "個", "資材棚", 5),
    ("P017", "鉢皿 6号用", "はちざら", "資材", "個", "資材棚", 10),
    ("P018", "ガラス花器（中）", "がらすかき", "資材", "個", "資材棚", 3),
    ("P019", "手提げ袋（中）", "てさげぶくろ", "資材", "枚", "資材棚", 30),
    ("P020", "観葉植物用の土 5L", "かんようしょくぶつようのつち", "資材", "袋", "倉庫", 3),
]

SEASON = {"P013": "クリスマス,年末", "P014": "クリスマス"}


class Command(BaseCommand):
    help = "保管場所と商品を登録します（すでにあるものは変更しません）。"

    def add_arguments(self, parser):
        parser.add_argument("--no-products", action="store_true", help="保管場所だけ登録する")
        parser.add_argument("--sample", action="store_true", help="Airレジの商品の代わりに仮の20品目を登録する（テスト用）")
        parser.add_argument("--demo-users", action="store_true", help="動作確認用ユーザー tencho / staff を作る（開発環境のみ）")

    def handle(self, *args, **opts):
        if opts["verbosity"] == 0:
            self.stdout.write = lambda *a, **k: None
        locs = {}
        for i, (name, default) in enumerate(LOCATIONS, start=1):
            loc, created = Location.objects.get_or_create(name=name, defaults={"sort_order": i * 10, "is_default": default})
            locs[name] = loc
            if created:
                self.stdout.write(f"保管場所を登録：{name}")
        if not Location.objects.filter(is_default=True).exists():
            first = Location.objects.first()
            first.is_default = True
            first.save()

        if opts["no_products"]:
            pass
        elif opts["sample"]:
            n = 0
            for code, name, kana, cat, unit, loc, rp in PRODUCTS:
                _, created = Product.objects.get_or_create(
                    code=code,
                    defaults=dict(
                        name=name, kana=kana, category=cat, unit=unit, default_location=locs.get(loc),
                        reorder_point=rp, season_tags=SEASON.get(code, ""),
                    ),
                )
                n += created
            self.stdout.write(f"仮の商品を {n}件 登録しました。")
        else:
            default_loc = Location.default()
            n = 0
            for pid, name, cat in AIRREGI_PRODUCTS:
                if Product.objects.filter(airregi_product_id=pid, airregi_variation_id="").exists():
                    continue
                Product.objects.create(
                    code=f"AR{pid}", name=name, category=cat,
                    default_location=locs.get(CATEGORY_LOCATION.get(cat, "")) or default_loc,
                    airregi_product_id=pid,
                )
                n += 1
            self.stdout.write(f"Airレジの商品を {n}件 登録しました。")

        if opts["demo_users"]:
            if not settings.DEBUG:
                raise CommandError("--demo-users は開発環境（DJANGO_DEBUG=1）でだけ使えます。")
            if not User.objects.filter(username="tencho").exists():
                User.objects.create_user("tencho", password="demo1234", is_staff=True, is_superuser=True)
            if not User.objects.filter(username="staff").exists():
                User.objects.create_user("staff", password="demo1234")
            self.stdout.write("動作確認用ユーザー：tencho（店長）/ staff（スタッフ）、パスワード demo1234")
