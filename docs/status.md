# 状況

新しい会話でも、ここと docs/decisions.md・docs/plan.md から続けられるようにする。時刻は日本時間。

## 今（12/15 07:50）

- 工程1〜4 済（0.4.0）。②は 12/15 に答え → 0.2.0。次の人の確かめは ③（1.0.0 の前）だけ
- 工程4：10体（新しい動き：盾進み・根張り guardAct、鏡返し reflect、落雷 proj.at='opp'、種まき proj.life、突進 hits.wall）、物語（稽古6・メイン6・サイド8・クリアの後の本気の再戦14）、対戦（文字列2つ・通常／アンリミテッド）、図鑑、記録、用語集
- 中身の置き場所：`src/core/story.js`（召喚術師・紋の開き方・試合・本気の再戦 rematchOf）、`src/core/story-answers.js`（メインとサイドのお手本）、`src/core/strong.js`（本気の術式＝探すボットの上位）、`src/ui/story-ui.js`（地図・ひとこと・この試合の札・結果）、`src/ui/extra.js`（対戦・図鑑・記録）
- 釣り合い（決めたことの 12/15 07:45）：手書きの総当たり `node tools/measure.mjs` と探すボットの上位どうし `node tools/search.mjs --iters 250 --rounds 1 --seeds 3`（約1分）。物語の確かめ `node tools/story.mjs`（問題なし）
- 確かめ用：`?scene=arena&me=<ボット>&opp=<ボット>&ticks=300`、`?modal=glossary|settings`、`?fam=<id>&sel=<マス>`、`?stars=all|<id>`（そこまで勝った所）、`?match=<id>`、`?screen=map|desk|versus|book|records`、`?vsb=<文字列>`、`window.__ff`
- 写真：scratchpad の `shot.sh 名前 'クエリ' [幅] [高さ]`（画面なしの Chrome）。サーバーは `node tools/serve.mjs 5241`

## 次（工程5 絵と演出）

1. 技ごとの見せ方（火の息・雷・種・鏡返し・盾・根張り・突進・ガード・当たり・崩れ）
2. 試合の場を召喚術師ごとに（学院・森・崖・工房・猟場など）
3. 地図・タイトル・結果の飾り
4. 音を技ごとに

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
