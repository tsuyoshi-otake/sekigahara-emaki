# 関ヶ原　動く合戦図屏風

[合戦を始める](https://tsuyoshi-otake.github.io/sekigahara-emaki/)

東軍か西軍を選び、味方の兵や武将名を押してから、移動先の地面か敵部隊を指定します。敵大将を敗走させるか、日暮れまでに兵力で上回れば勝利です。布陣と参戦条件はゲーム用に調整しています。

両軍とも総兵力は32,000人で、本陣に10,500人、前線の4隊に計21,500人を配しています。新しい合戦ごとに、井伊隊と島隊に続く各隊の出発時刻が最大4秒ずれます。手動の進軍や攻撃は即座に受け付けます。指揮と観戦を切り替えても、進行中の合戦はそのまま続きます。

初期の画風は「金屏風」です。右下の画風ボタンで「群像図」に切り替えられます。「絵巻で観戦」からでも途中で指揮を引き継げます。スペースで一時停止、Vで観戦、Mで消音。「軍議」で音楽と効果音の音量を調整できます。

F キーで戦場の描画回数を毎秒表示します。戦況の計算は毎秒30回、合戦中の描画は兵の位置を補間して最大毎秒60回です。開戦前は毎秒15回に抑え、一時停止中は操作や演出に応じて描き直します。

## 戦場での見どころ

- 「軍議」から「兵種と武将の図鑑」を開くと、兵種・支援役・武将の全19項目を上下・斜めを含む8方向から見られます。スライダーを動かすと一時停止し、1コマずつ確認できます。
- 交戦中、弓足軽は鉄砲足軽より後ろに展開し、敵の前衛が迫ると間を取ります。これは隊内の兵の動きです。命令、射程や損害の判定は引き続き部隊単位で行います。
- 井伊直政の隊は騎馬、島左近の隊は槍足軽が中心です。旗手・使番・陣太鼓は部隊の動きや号令に応じて動きます。
- 旗の初期設定は「絵巻」です。島津の斜めの染め分けや、同じ隊で色を反転した幟が並びます。表題・観戦の左上か「軍議」の「旗・絵巻」で「旗・考証」に切り替えると、井伊隊の朱地に金の井桁、黒田隊の「中白」、家康の金扇が見られます。図鑑の武将欄には考証版の見本と甲冑の解説があります。所蔵品、伝承、推定の区別や出典は[甲冑と装束](docs/armor.md)と[幟と馬印](docs/standards.md)にまとめています。
- 「絵巻で観戦」では画面に触れると隠れた操作欄が戻ります。金屏風の遠景から手前に重なる雲は「金雲」で切り替えられます。Vで観戦に入り、Escで指揮に戻ると、元の拡大率と場所に戻ります。
- 被弾や近接戦で兵力が減ると、該当する歩兵が向きを保ったままその場に倒れます。騎馬、旗手、隊全体が敗走したときの兵は退却します。表示人数は兵力に応じて変わり、戦闘中の隊には大将と弓・鉄砲の代表を最低1人ずつ残します。
- 歩兵の足と馬の蹄は、障害物や混雑の影響を含む実際の移動距離に合わせて動きます。移動しながら号令を出すときも歩調を保ち、待機中の馬は蹄を止めて耳や尾を動かします。混み合う場所では周囲からの押し戻しをまとめて計算し、一瞬の速度変化で歩きと停止が入れ替わるのを抑えています。林では兵が幹を回り込み、木の奥に入ると枝葉に隠れます。画面端の背景画の樹木は重なりだけを表現しています。
- 部隊を選ぶと命令した経路が見えます。橋で列が細くなり、浅瀬や坂で足が遅くなります。林では見通しが悪くなり、岩や柵は迂回します。
- 渡る場所を決めるには、味方を選んで「進軍」を押し、橋か浅瀬、次に目的地か敵を指定します。開戦前や一時停止中でも指示できます。

| 兵種 | 待機 | 攻撃 | 反応 | 合計コマ数 |
| --- | ---: | ---: | ---: | ---: |
| 弓足軽 | 4 | 3 | 3 | 52 |
| 鉄砲足軽 | 4 | 3 | 3 | 52 |
| 騎馬武者 | 5 | 4 | 3 | 88 |
| 槍足軽 | 3 | 3 | 3 | 48 |
| 刀武者 | 3 | 3 | 3 | 48 |
| 合計 | 19 | 16 | 15 | 288 |

向き、配色、画風による差分は集計に含めていません。歩行・転倒・敗走・支援役・11武将の所作も別に描いています。

## 武将の肖像

「軍議」から「武将の肖像」を選ぶと、11人の絵と出典を閲覧できます。絵を押すたびに全体と顔の拡大を切り替えます。「兵種と武将の図鑑」で武将を選び、左上の顔を押しても開きます。陣営選択、部隊一覧、指揮欄には同じ図版の一部を表示します。

| 武将 | 収録図版と出典 | 所蔵・備考 |
| --- | --- | --- |
| 徳川家康 | [狩野探幽筆 東照大権現像](https://commons.wikimedia.org/wiki/File:Tokugawa_Ieyasu2_full.JPG) | 大阪城天守閣蔵。提供図版は中央部分。リンク先は全図 |
| 井伊直政 | [井伊直政画像](https://commons.wikimedia.org/wiki/File:Ii_Naomasa.jpg) | [彦根城博物館](https://hikone-castle-museum.jp/collection/342.html)蔵 |
| 福島正則 | [福島正則像](https://commons.wikimedia.org/wiki/File:Fukushima_Masanori.jpg) | 岩松院蔵 |
| 黒田長政 | [黒田長政甲冑騎馬像](https://commons.wikimedia.org/wiki/File:Kuroda_Nagamasa.jpg) | [福岡市博物館](https://museum.city.fukuoka.jp/sp/exhibition/587/)蔵 |
| 本多忠勝 | [紙本著色本多忠勝像](https://commons.wikimedia.org/wiki/File:Portrait-Honda-Tadakatsu.jpg) | 良玄寺蔵。[千葉県の解説](https://www.pref.chiba.lg.jp/kyouiku/bunkazai/bunkazai/p121-013.html)によると元禄4年の写し |
| 石田三成 | [絹本著色 石田三成像（模本）](https://commons.wikimedia.org/wiki/File:Ishida_Mitsunari.jpg) | 東京大学史料編纂所蔵 |
| 島左近 | [歌川国芳筆「品之左近朝行」](https://commons.wikimedia.org/wiki/File:Shinano_Sakon_Tomoyuki_LACMA_AC1995.50.8.jpg) | ロサンゼルス郡立美術館蔵 AC1995.50.8。後世の武者絵 |
| 宇喜多秀家 | [落合芳幾筆『太平記英勇伝』九十三「浮田中納言秀家」](https://archive.library.metro.tokyo.lg.jp/da/detail?tilcod=0000000003-00020727) | 東京都立中央図書館蔵、東5264-009(043)。後世の武者絵。[掲載図版](https://ja.ukiyo-e.org/image/metro/5264-009-043) |
| 大谷吉継 | [落合芳幾筆『太平記英勇伝』七十九「大谷刑部少輔吉隆」](https://archive.library.metro.tokyo.lg.jp/da/detail?tilcod=0000000003-00020710) | 東京都立中央図書館蔵、東5264-009(040)。後世の武者絵。[掲載図版](https://commons.wikimedia.org/wiki/File:%C5%8Ctani_Yoshitsugu.jpg) |
| 島津義弘 | [島津義弘像](https://commons.wikimedia.org/wiki/File:Shimazu_Yoshihiro.jpg) | 尚古集成館蔵 |
| 小早川秀秋 | [小早川秀秋像（部分）](https://commons.wikimedia.org/wiki/File:Kobayakawa_Hideaki_cropped.jpg) | 高台寺蔵 |

武者絵は江戸時代の絵師による表現です。家康の提供図版はそのまま収録し、ほかの10点は上記の公開資料でパブリックドメインの表示を確認し、ゲーム用に縮小・WebP化しました。顔の切り出しは表示時に行います。単体版は図版を内蔵しており、出典を開くときだけ通信が必要です。

## 開発

ブラウザで index.html を開くと遊べます。GitHub Pages は main のルートから配信します。Python 3.9 以降で単体版を作成できます。

```sh
python build.py
node tests/run.js
```

Node.js 18 以降で、経路探索・守備中の静止・樹木の回避・攻撃のタイミング・50動作の出現・全8方向の向き・転倒時の姿勢・観戦カメラの追従・両軍の合戦30通りを検証します。各コマの描き分け、騎馬の待機中の足元、縦横の画面での描画順を確認する場合は、テスト用の Canvas を追加します。

```sh
npm install --no-save --no-package-lock @napi-rs/canvas@0.1.100
node tests/run.js --render
```

単体版を生成後、Chromiumで縦画面のタップ、金雲の切り替え、勝敗表示、一時停止中の描画、指揮への復帰を確認できます。引数を省くと通常版を検証します。

```sh
npm install --no-save --no-package-lock playwright
npx playwright install chromium
node tests/watch-ui.cjs sekigahara-emaki.html
```

## 音楽・素材

- BGM は伊藤ケイスケ「[龍太鼓](https://opentracks.com/bgm/detail/23222/track/2)」のループ版です。[OpenTracksの音源利用ライセンス](https://opentracks.com/help/articles/license/)に従い、ゲーム内の音源を抽出して他の用途に使うことや再配布することを禁じます。この条件をお守りください。
- 時代劇の効果音は [VSQ plus+](https://vsq.co.jp/plus/) の素材を加工しています。
- [OpenGameArt](https://opengameart.org/) の CC0 素材を使用しています。蹄は congusbongus 編のうち StephenSaldanha、D4XX、MrFizzywig の音源、足音は HaelDB、交戦音は StarNinjas です。
- 題字脇の見出しや観戦字幕には [Yuji Syuku](https://github.com/Kinutafontfactory/Yuji)、説明文には Noto Serif CJK JP の標準・太字を使用しています。いずれもゲーム用のサブセットです。[Yuji のライセンス](assets/Yuji-OFL.txt) ／ [Noto のライセンス](assets/OFL.txt)
- 屏風画像および収録素材の権利はそれぞれの権利者に帰属します。
