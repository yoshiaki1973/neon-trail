# NEON TRAIL

夜の都市を走る3Dバイク対戦ゲームです。光の壁で相手を追い込みます。ブラウザだけで遊べます。

## 操作

- ← → または A / D：曲がる（画面の左右タップも可）
- C：視点切替
- P：一時停止
- M：消音
- Enter：開始

動きが重い場合は、メニューの「画質」を「低」にしてください。

## ビルド

Node.js と Python 3 が必要です。

```
npm install
npm run build
```

`src/` の内容が `index.html` にまとめられます。

## 使用ライブラリ

- [three.js](https://threejs.org/)（MIT License）
