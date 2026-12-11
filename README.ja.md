# epub-forge

[English](./README.en.md) · [한국어](./README.ko.md) · [简体中文](./README.zh.md) · [日本語](./README.ja.md)

**epub-forge** は、ブラウザだけで動く文書→EPUB 変換ツールです。文書をページに入れ、書名・著者・表紙・組版を調整して、完成した EPUB をダウンロードできます。ファイルは手元の端末内で処理され、サーバーへアップロードされません。

公開サイト: https://jhste102lab.github.io/epub-forge/  
リポジトリ: https://github.com/jhste102lab/epub-forge

## 主な機能

- `.txt`、`.docx`、`.hwpx`、ベストエフォート対応の `.hwp`、およびそれらを含む `.zip` を変換。
- 入力文書 1 つ、または画像専用 ZIP 1 つにつき EPUB 1 冊を生成。複数の ZIP は別々の EPUB になります。
- 書名・著者・表紙を編集。表紙をタップすると、ファイル選択、クリップボードから貼り付け、表紙の削除ができます。表紙への画像ドロップや Cmd/Ctrl+V での貼り付けにも対応。
- フォント、文字サイズ、左右余白、段落間隔、行間、字下げ、改行の整形ルールを一括設定。
- 不自然に改行された本文を読みやすい段落に整え、空行は保持。
- 選択した同梱フォントを必要な文字だけに絞って EPUB に埋め込み、リーダー端末でも表示をできるだけ揃える。
- EPUB を個別にダウンロード、または全件を ZIP でまとめてダウンロード。削除した本は元に戻せ、ZIP には含まれません。
- PC とモバイルそれぞれに合わせた画面構成。
- 英語、韓国語、簡体字中国語、日本語 UI に対応。
- ライト/ダークテーマに対応。

### 画像 ZIP

JPEG、PNG、WebP に対応。ZIP 内の完全なパスを自然順（`1`、`2`、`10`）で並べ、元のバイトと解像度を保持します。画像形式は拡張子ではなく実データから判定します。画像本文にはテキストの組版やフォント埋め込みを適用しません。画像の本は固定レイアウトで、縦向きでは 1 ページ、横向きでは見開き 2 ページで表示されます（見開き対応リーダーの場合）。

対応文書を含む ZIP は従来どおり文書ごとに書籍を作成し、除外した画像を通知します。他の画像形式はページ欠落を防ぐためエラーになります。WebP は EPUB の標準画像形式ですが、古いリーダーでは表示できない場合があります。指定または自動生成した表紙の後に元の画像をすべて収録するため、ZIP 内の表紙も本文に残ります。

## プライバシー

文書の解析、表紙処理、フォント処理、EPUB 生成はすべてブラウザ内で実行されます。このアプリは静的サイトとして配信され、アカウント、クラウド保存、アクセス解析、サーバー側変換機能はありません。画面表示用のフォントは Google Fonts と jsDelivr から読み込みますが、文書がどこかへ送信されることはありません。

## 同梱フォント

このリポジトリには、変換に使用する 4 つのフォントファイルが含まれています。

- Noto Serif KR
- Noto Sans KR
- Pretendard
- RIDIBatang

各フォントは、それぞれのライセンスに従って商用利用できます。アプリのソースコードは MIT ライセンスですが、同梱フォントとサードパーティパッケージは各自のライセンスに従います。詳しくは [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) を確認してください。

## 開発

必要な環境:

- Node.js 22 以上
- npm

```bash
npm ci
npm run dev
```

よく使うコマンド:

```bash
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
npm run preview
```

## デプロイ

GitHub Pages のデプロイ設定は [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) にあります。

このリポジトリの公開サイトは次の URL を想定しています。

https://jhste102lab.github.io/epub-forge/

GitHub でデプロイする手順:

1. リポジトリを public にします。
2. GitHub の **Settings → Pages** で **Source** を **GitHub Actions** に設定します。
3. `master` ブランチへ push するか、Actions タブから **Deploy to GitHub Pages** ワークフローを手動実行します。

リポジトリの所有者、リポジトリ名、カスタムドメインが変わる場合は、次も更新してください。

- `package.json` の `homepage`
- `vite.config.ts` の `base`
- `scripts/prerender.mjs` で使う `SITE_URL` または既定 URL
- README ファイル内の公開サイト URL

## ライセンス

アプリのソースコードは MIT ライセンスです。[LICENSE](./LICENSE) を確認してください。サードパーティ構成要素は [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) にまとめています。
