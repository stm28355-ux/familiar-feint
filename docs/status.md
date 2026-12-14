# 状況

新しい会話でも、ここと docs/decisions.md・docs/plan.md から続けられるようにする。時刻は日本時間。

## 今（12/15 07:55）

- 工程1〜4 済（0.4.0）、工程5 の大半 済（0.5.0）。②は 12/15 に答え → 0.2.0。次の人の確かめは ③（1.0.0 の前）だけ
- 工程4：10体（新しい動き：盾進み・根張り guardAct、鏡返し reflect、落雷 proj.at='opp'、種まき proj.life、突進 hits.wall）、物語（稽古6・メイン6・サイド8・クリアの後の本気の再戦14）、対戦（文字列2つ・通常／アンリミテッド）、図鑑、記録、用語集
- 中身の置き場所：`src/core/story.js`（召喚術師・紋の開き方・試合・本気の再戦 rematchOf）、`src/core/story-answers.js`（メインとサイドのお手本）、`src/core/strong.js`（本気の術式＝探すボットの上位）、`src/ui/story-ui.js`（地図・ひとこと・この試合の札・結果）、`src/ui/extra.js`（対戦・図鑑・記録）
- 釣り合い（決めたことの 12/15 07:45）：手書きの総当たり `node tools/measure.mjs` と探すボットの上位どうし `node tools/search.mjs --iters 250 --rounds 1 --seeds 3`（約1分）。物語の確かめ `node tools/story.mjs`（問題なし）
- 確かめ用：`?scene=arena&me=<ボット>&opp=<ボット>&ticks=300`、`?modal=glossary|settings`、`?fam=<id>&sel=<マス>`、`?stars=all|<id>`（そこまで勝った所）、`?match=<id>`、`?screen=map|desk|versus|book|records`、`?vsb=<文字列>`、`window.__ff`
- 写真：scratchpad の `shot.sh 名前 'クエリ' [幅] [高さ]`（画面なしの Chrome）。サーバーは `node tools/serve.mjs 5241`

## 工程5 絵と演出（0.5.0）

- 済：技ごとの見せ方 `drawMoveFx`（art.js。火の息・槍・払い・ひっかき・突進・踏みつけ・急降下・鏡返し・構え・またたき・盾進み・根張り・つる鞭・羽ばたき・浮く・ふつうの打撃）、試合の場11（`PLACE_OF` 召喚術師→場、`?place=` で確かめ）、技ごとの始まりの音（arena.js の MOVE_SND）、地図の札に場と相手の絵、結果の絵（勝った方が立ち負けた方が倒れる）、試合の終わりの大きな文字
- 残り：タイトルの飾り（今は5体の並び）、図鑑の使い魔の動く見本（任意）

## 次（工程6 仕上げ）

1. game-ui の採点（画面ごと・タブごと）と直し
2. 言葉と数字の書き方をそろえる
3. 下請けの確かめ2回目（初めての人の目で物語を通す）
4. README → ③（人）→ 1.0.0 → ふり返り

## 人の確かめ（3か所）

| # | いつ | 見る物 | 状況 |
|---|---|---|---|
| ① | 12/14 09:30 | 未決事項のタブ | 済（全部推し） |
| ② | 12/14 19:00〜 | 試作：4体の試合・紋を置く・D1〜D4・絵の見本2方向 | 済（12/15、0.2.0） |
| ③ | 1.0.0 の前 | 最後の確かめ | まだ |

## 正の文書

- 企画まとめ：https://claude.ai/artifact/XKphcV3T8BNTiSKspbt3Ni
- 未決事項を決める：https://claude.ai/artifact/XKphcV3T8BNTiSKspbt3Ni#ec08a094-4a14
- 手順：phantom-parry/docs/retrospective.md（手順 1〜53）

## 量

- 期限 12/19 22:00。週の上限 95%、5時間枠の上限 95%
- 12/14 09:51：5時間枠 39%（12:20 に戻る）、週 8%
