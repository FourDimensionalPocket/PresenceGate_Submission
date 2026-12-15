# プレゼンスゲート 最終発表動画

今回共有された実装機能を元にした発表動画です。ブラウザ確認版は8分46秒（本編8分43秒＋クレジット3秒）、全20シーンです。
ナレーションはVOICEVOX:ナースロボ＿タイプＴ（ノーマル）。BGMなし。3枚目（0:48〜1:56）に天気取得の実機動作映像を1倍速で配置し、その後に操作や技術を解説します。天気の実機動画は元の録音音声を再生し、TobiraKnockの実機動画は元音声を約12 dB増幅しています。
実機映像は `documents/実機の動画_天気情報.mp4`（約67.68秒）から作成。速度変更・内容のカットはせず、68秒枠の最後に約0.33秒だけ最終フレームを保持します。縦映像の全体を表示するため左右は黒帯です。

## TobiraKnockの追加

「最小のSNSで、最大限『存在』を感じる」という、ほこほこ氏のアイディアソン原案をいただいた経緯と、今回の実装・技術・実機映像・今後の課題を追加しました。

- 5:22〜：コンセプトと原案へのクレジット
- 5:46〜：アイコン選択とノック操作（現在は開発者が設定した接続先のみ）
- 6:07〜：ブラウザ → PCのFlask → AWS IoT Core（MQTT/TLS）→ Piの通信図解
- 6:41〜：送信する時間情報と、Python/lgpioによる振動モーターの制御
- 7:04〜7:21：TobiraKnockの実機動画全編を1倍速で再生
- 7:21〜：ノックの仕方、トビラのイラストとカスタマイズ、将来の認証・SNSのような運用

動画は元ファイルを `public/demo/tobira-knock.mp4` へコピーしたもので、書き出したMP4ではありません。末尾の短い余白は最終フレームを保持します。原案へのクレジットは説明シーンと末尾にも表示します。
技術の根拠と現行の制約は `documents/TobiraKnock_技術説明の根拠.md` を参照してください。既存MP4は以前の版です。現在の内容確認はStudioで行います。

## 中間報告からの構成

提供された `documents/PresenceGate.mp4`（約3分1秒）と `documents/読み上げ原稿_中間報告.md` を元に、冒頭のキャッチコピー・世界観・目的を継承しています。最初の6秒は提出済み中間報告の表紙の振り返りです。作品紹介・コンセプトの次の3枚目で実機動画を見せ、動作の振り返りから詳細解説へ進みます。

- 中間報告：機構・液晶・ファンを設計、天気取得を個別実装、VRワールドを制作中。
- 今回：友達・日付の選択、天気取得、開閉・映像・送風を一連の動作へ。
- 今後：風の温度調整の検証、地震通知やデバイス・センサー連携の拡張案。

## 2026-12-15 更新

くもり・雪の動画対応と、動画再生に連動するファン制御を反映しました。準備中OFF、初回映像表示後ON、終了操作・60秒無操作復帰・異常時OFFを図解とナレーションで説明します。くもり・雪を含め4種類の動画表示はPiでの動作確認完了という利用者の最新報告を反映しています。Windowsの確認用デモは発表内容から除外しました。

最新版は `out/PresenceGate_Final_WithDemo.mp4`、反映根拠は `documents/20261215_ファーム機能反映.md`。前版のMP4も保存しています。

## 環境構築

Node.js 24 LTSを推奨。このフォルダーで実行します。

```powershell
npm.cmd ci
```

## ブラウザでの内容確認

制作途中の内容確認はRemotion Studioで行い、MP4は書き出しません。動画完成後、必要になった時点で書き出します。

## 起動

`StartRemotion.bat`をダブルクリック、または以下を実行します。

```powershell
npm.cmd run dev
```

Compositionは `PresenceGateFinal` を選びます。

## 実機映像

`public/demo/presencegate-audible.mp4` を `src/Composition.tsx` の既定値とpropsファイルから参照します。
`src/scenes.json` のdemoシーンは68秒。`src/demoSettings.json` のlastFrame=2029で末尾の短い余白に最終フレームを保持します。元動画はそのままdocumentsに保存しています。

## ナレーション

- 現在の確認先：`http://localhost:3000` の `PresenceGateFinal`（1920×1080、30fps、8分46秒）
- 話者：VOICEVOX:ナースロボ＿タイプＴ、ノーマル（ローカルエンジンのspeaker ID 47）。
- `public/narration-final/` に18シーン分のWAVとAudioQueryを保存しました。
- `src/narrationTracks.json` が音声配置です。各シーン開始20フレーム後から再生します。
- `documents/最終発表_ナレーション台本.md` が台本、`documents/voicevox-narration.json` が実際の読み上げ文・話速・秒数です。
- `out/PresenceGate_NurseRobot_Narration.wav` は本編523秒に合わせた結合音声です。天気の68秒とTobiraKnockの17秒はナレーションなしです。
- Studioはナレーション有効を既定値にしています。`props.silent.json` では無効にできます。
- 音声版の末尾に3秒のクレジットを表示します。無音版には追加しません。
- 再生成はVOICEVOXエンジンを127.0.0.1:50021で起動した状態で `python scripts/generate-voicevox.py` を実行します。WAV・Query・音声配置を上書きします。
- 動画は既存の30fps出力 `out/PresenceGateFinal.mp4` の変更のないシーンを再利用し、変更シーンをRemotionで再生成して、生成音声とクレジットを結合しました。今後の通常出力では下記の `render:narrated` を使用できます。
- クレジット表記は[VOICEVOX音声ライブラリの案内](https://github.com/VOICEVOX/voicevox_vvm/blob/main/TERMS.txt)に従っています。

## 完成後の書き出し（必要になった場合のみ）

```powershell
npm.cmd run lint
npm.cmd run build
npx.cmd remotion render src/index.ts PresenceGateFinal out/PresenceGate_Final_WithDemo.mp4 --browser-executable="C:/Program Files/Google/Chrome/Application/chrome.exe" --concurrency=3
```

1920×1080、30fps。天気素材は既存の実機プロジェクト内のGIFから切り出した参考静止画です。
実機の動作は差し替え映像で紹介する構成です。地図の友達名と地点、日付、風の経路図は説明用です。
`documents/最終発表_構成と字幕.md` に時刻と画面文言を記録しています。
`documents/製作案.md` などの引き継ぎ資料と `public/narration/` の旧音声は中間発表時点のものです。

画面の編集元は `src/scenes.json` と `src/Composition.tsx` です。
`scripts/create-story.py` と `scripts/prepare-narration.py` は初期制作時の生成スクリプトです。再実行すると編集済みのデータを上書きするため、通常の編集では実行しないでください。

確認用MP4は1920×1080・15fpsで書き出しています（Studioと通常出力は30fps）。
`props.silent.json` と `props.narrated.json` でも実機動画のパスを指定できます。
`npm.cmd run render:review` は確認用の無音版、`npm.cmd run render:narrated` は音声設定後の30fps版を出力します。
Chromeの自動取得が失敗する場合は、各コマンドの末尾に `-- --browser-executable="C:/Program Files/Google/Chrome/Application/chrome.exe"` を付けてください。



## 実機動画のブラウザ再生修正

末尾保持用Freezeが全区間で有効だったため、ブラウザでは停止・シークを繰り返していました。現在は末尾の保持フレームを超えた短い余白だけFreezeを有効にし、通常区間は動画を再生します。
