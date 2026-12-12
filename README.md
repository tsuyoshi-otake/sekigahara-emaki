# 関ヶ原　動く合戦図屏風

[合戦を始める](https://tsuyoshi-otake.github.io/sekigahara-emaki/)

東軍か西軍を選び、味方の兵や武将名を押してから、移動先の地面か敵部隊を指定します。敵大将を敗走させるか、日暮れまでに兵力で上回れば勝利です。布陣と参戦条件はゲーム用に調整しています。

「絵巻で観戦」からでも途中で指揮を引き継げます。スペースで一時停止、Vで観戦、Mで消音。「軍議」で音楽と効果音の音量を調整できます。

## 開発

ブラウザで index.html を開くと遊べます。GitHub Pages は main のルートから配信します。Python 3.9 以降で単体版を作成できます。

```sh
python build.py
node -e "eval(['src/engine.js','tests/battle.js'].map(f=>require('fs').readFileSync(f,'utf8')).join('\\n'))"
```

## 音楽・素材

- BGM は伊藤ケイスケ「[龍太鼓](https://opentracks.com/bgm/detail/23222/track/2)」のループ版です。[OpenTracksの音源利用ライセンス](https://opentracks.com/help/articles/license/)に従い、ゲーム内の音源を抽出して他の用途に使うことや再配布することを禁じます。この条件をお守りください。
- 時代劇の効果音は [VSQ plus+](https://vsq.co.jp/plus/) の素材を加工しています。
- [OpenGameArt](https://opengameart.org/) の CC0 素材を使用しています。蹄は congusbongus 編のうち StephenSaldanha、D4XX、MrFizzywig の音源、足音は HaelDB、交戦音は StarNinjas です。
- フォントは Noto Serif CJK JP のサブセットです。[SIL OFL](assets/OFL.txt)
- 屏風画像および収録素材の権利はそれぞれの権利者に帰属します。
