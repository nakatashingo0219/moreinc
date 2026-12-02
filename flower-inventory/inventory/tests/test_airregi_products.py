from pathlib import Path

from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import TestCase
from django.urls import reverse

from inventory import airregi_products, services
from inventory.models import Location, Product

# Airレジ「商品一括編集」ファイルと同じ形式で、中身は仮のデータ
SAMPLE = Path(__file__).resolve().parents[2] / "samples" / "airregi_products_sample.xls"


class ParseTests(TestCase):
    def test_parse_sample_file(self):
        items = airregi_products.parse(SAMPLE.read_bytes())
        # 削除予定の行と、商品IDのない行（Airレジ未登録）は読まない
        self.assertEqual([i.product_id for i in items], ["90001", "90002", "90003"])
        rose, pothos, vase = items
        self.assertEqual((rose.name, rose.category, rose.variation_id), ("バラ", "切花", ""))
        self.assertTrue(rose.visible)
        self.assertFalse(pothos.visible)
        self.assertEqual(vase.code, "P001")

    def test_not_a_product_file(self):
        with self.assertRaises(airregi_products.AirregiProductFileError):
            airregi_products.parse(b"not an excel file")
        with self.assertRaises(airregi_products.AirregiProductFileError):
            airregi_products.parse_rows([["商品ID", "商品名", "現在在庫数"], ["1", "a", "3"]])

    def test_duplicate_rows(self):
        rows = [["商品ID", "【必須】商品名\n※49文字"], [10002.0, "小花"], [10002.0, "小花"]]
        with self.assertRaises(airregi_products.AirregiProductFileError):
            airregi_products.parse_rows(rows)


class ImportTests(TestCase):
    def setUp(self):
        call_command("setup_shop", no_products=True, verbosity=0)
        self.keeper = Location.objects.get(name="フラワーキーパー（冷蔵ケース）")
        self.front = Location.objects.get(name="店頭")

    def test_import_creates_and_links(self):
        existing = Product.objects.create(code="P001", name="花瓶（旧名）", unit="個")
        result = services.import_airregi_products(SAMPLE.read_bytes())
        self.assertEqual((result["rows"], result["created"], result["updated"]), (3, 2, 1))

        rose = Product.objects.get(airregi_product_id="90001")
        self.assertEqual((rose.code, rose.category), ("AR90001", "切花"))
        self.assertEqual(rose.default_location, self.keeper)  # 切り花は冷蔵ケース
        self.assertIsNone(rose.airregi_baseline)  # 在庫数は次のAirレジ同期から
        self.assertFalse(Product.objects.get(airregi_product_id="90002").is_active)  # Airレジで非表示

        existing.refresh_from_db()  # 商品コードが同じ商品はひも付けて名前をそろえる
        self.assertEqual((existing.airregi_product_id, existing.name, existing.unit), ("90003", "花瓶", "個"))

    def test_import_twice_does_not_duplicate(self):
        services.import_airregi_products(SAMPLE.read_bytes())
        result = services.import_airregi_products(SAMPLE.read_bytes())
        self.assertEqual((result["created"], result["updated"]), (0, 3))
        self.assertEqual(Product.objects.count(), 3)

    def test_upload_from_screen(self):
        manager = User.objects.create_user("tencho", password="x", is_staff=True, is_superuser=True)
        self.client.force_login(manager)
        r = self.client.post(
            reverse("product_airregi_import"),
            {"file": SimpleUploadedFile("商品一括編集.xls", SAMPLE.read_bytes())},
            follow=True,
        )
        self.assertContains(r, "3件 追加")
        self.assertContains(r, "バラ")
        r = self.client.post(
            reverse("product_airregi_import"), {"file": SimpleUploadedFile("x.xls", b"broken")}, follow=True
        )
        self.assertContains(r, "ファイルを開けませんでした")

    def test_staff_cannot_import(self):
        staff = User.objects.create_user("staff", password="x")
        self.client.force_login(staff)
        self.client.post(reverse("product_airregi_import"), {"file": SimpleUploadedFile("a.xls", SAMPLE.read_bytes())})
        self.assertEqual(Product.objects.count(), 0)


class SetupShopTests(TestCase):
    def test_registers_airregi_products(self):
        call_command("setup_shop", verbosity=0)
        self.assertEqual(Product.objects.count(), 30)
        p = Product.objects.get(airregi_product_id="10018")
        self.assertEqual((p.code, p.name, p.category), ("AR10018", "仏花", "切花"))
        self.assertEqual(p.default_location.name, "フラワーキーパー（冷蔵ケース）")
        call_command("setup_shop", verbosity=0)  # 2回目は増えない
        self.assertEqual(Product.objects.count(), 30)


class StockSyncAfterProductImportTests(TestCase):
    def test_stock_csv_links_to_imported_products(self):
        # 在庫CSVではバリエーションなしが「0」、商品一括編集ファイルでは空欄。同じ商品として扱う
        call_command("setup_shop", verbosity=0)
        demo = Path(__file__).resolve().parents[2] / "samples" / "airregi_stock_demo.csv"
        sync = services.import_airregi(demo.read_bytes(), demo.name)
        self.assertEqual(sync.summary["unmatched"], [])
        self.assertEqual(sync.summary["rows"], 30)
        self.assertEqual(Product.objects.get(code="AR10018").total_qty(), 9)  # 仏花
