"""Airレジ「商品一括編集」ファイル（.xls）の読み込み。

Airレジのバックオフィス「商品 → 商品一括編集」でダウンロードできるファイル。
2026年12月にきむらフローリスト様から受け取った実ファイル（バージョン 14.0.0）で確認した形式:

  シート「商品情報一括編集」
    1〜3行目 : タイトル・バージョンなど
    4行目    : 項目名（No. / チェック結果 / 商品ID / バリエーションID / 削除設定 /
               カテゴリー / 【必須】商品名 / … / 商品コード / … / バーコード / … / 備考 …）
    5行目    : 空行
    6行目以降: 商品・バリエーションごとに1行

項目名には「※49文字」のような説明が改行付きで続くため、改行の前だけを見て列を探す。
カテゴリーは「0001:切花」の形なので、コロンより後ろだけを使う。
価格は在庫管理では使わないため読まない。
"""

from __future__ import annotations

import unicodedata
from dataclasses import dataclass

SHEET_NAME = "商品情報一括編集"

# 列名（改行より前、空白なし）→ 項目
COLUMNS = {
    "商品ID": "product_id",
    "バリエーションID": "variation_id",
    "削除設定": "delete",
    "カテゴリー": "category",
    "【必須】商品名": "name",
    "バリエーション（種別1）": "variation1",
    "バリエーション（種別2）": "variation2",
    "商品コード": "code",
    "バーコード": "barcode",
    "表示/非表示": "visible",
    "備考": "memo",
}
REQUIRED = ("product_id", "name")


class AirregiProductFileError(ValueError):
    """ファイルがAirレジの商品一括編集ファイルとして読めないとき。"""


@dataclass
class AirregiProduct:
    product_id: str
    variation_id: str
    name: str
    variation1: str
    variation2: str
    category: str
    code: str
    barcode: str
    visible: bool
    memo: str

    @property
    def key(self) -> tuple[str, str]:
        return (self.product_id, self.variation_id)

    @property
    def display_name(self) -> str:
        return " ".join([self.name] + [v for v in (self.variation1, self.variation2) if v])


def _norm(cell) -> str:
    text = unicodedata.normalize("NFKC", str(cell))
    return text.split("\n")[0].replace(" ", "").replace("　", "").strip()


def _text(cell) -> str:
    """セルの値を文字列にする。数値で入っている ID（10002.0）は整数に直す。"""
    if isinstance(cell, float):
        return str(int(cell)) if cell.is_integer() else str(cell)
    return str(cell).strip()


def _category(value: str) -> str:
    # 「0001:切花」→「切花」
    head, sep, tail = value.partition(":")
    return tail.strip() if sep and head.strip().isdigit() else value.strip()


def parse_rows(rows: list[list]) -> list[AirregiProduct]:
    """シートの全行（セルの値のリスト）から商品を取り出す。"""
    header_at, cols = None, {}
    for i, row in enumerate(rows[:20]):
        found = {}
        for j, cell in enumerate(row):
            key = COLUMNS.get(_norm(cell))
            if key and key not in found:
                found[key] = j
        if all(k in found for k in REQUIRED):
            header_at, cols = i, found
            break
    if header_at is None:
        raise AirregiProductFileError(
            "「商品ID」「【必須】商品名」の項目名が見つかりません。Airレジの「商品一括編集」で"
            "ダウンロードしたファイルを選んでください。"
        )

    def get(row, key):
        j = cols.get(key)
        return _text(row[j]) if j is not None and j < len(row) else ""

    items, seen = [], set()
    for row in rows[header_at + 1 :]:
        name = get(row, "name")
        pid = get(row, "product_id")
        if not name and not pid:
            continue
        if get(row, "delete"):
            continue  # Airレジで削除する予定の行
        if not pid:
            # 商品IDがない行は、Airレジにまだ登録されていない新しい商品なので対象外
            continue
        vid = get(row, "variation_id")
        if vid == "0":
            vid = ""
        item = AirregiProduct(
            product_id=pid,
            variation_id=vid,
            name=name,
            variation1=get(row, "variation1"),
            variation2=get(row, "variation2"),
            category=_category(get(row, "category")),
            code=get(row, "code"),
            barcode=get(row, "barcode"),
            visible=get(row, "visible") != "非表示",
            memo=get(row, "memo"),
        )
        if item.key in seen:
            raise AirregiProductFileError(f"商品ID {pid} の行が重複しています。")
        seen.add(item.key)
        items.append(item)
    if not items:
        raise AirregiProductFileError("ファイルに商品が1件もありません。")
    return items


def parse(data: bytes) -> list[AirregiProduct]:
    try:
        import xlrd
    except ImportError as e:  # pragma: no cover
        raise AirregiProductFileError("xls を読むための部品（xlrd）が入っていません。") from e
    try:
        book = xlrd.open_workbook(file_contents=data)
    except Exception as e:
        raise AirregiProductFileError(
            "ファイルを開けませんでした。Airレジの「商品一括編集」でダウンロードした .xls ファイルを選んでください。"
        ) from e
    names = book.sheet_names()
    sheet = book.sheet_by_name(SHEET_NAME) if SHEET_NAME in names else book.sheet_by_index(0)
    return parse_rows([sheet.row_values(r) for r in range(sheet.nrows)])
