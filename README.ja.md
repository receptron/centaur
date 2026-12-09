# Centaur（ケンタウロス）

**速く、しかも正確にソフトウェアを作る。人間と Claude と Codex が一つのチームとして。**

チェスで「ケンタウロス」とは、人間と AI が組んで指す形のことです。どちらが一人で指すより強くなります。
Centaur は、それをソフトウェア開発に持ち込む Claude Code のプラグインです。次の 3 つから成ります。

- **規則**: エージェントに、言葉で説明させるのではなく、作業の正しさを証明させる。
- **スキル**: 証明のやり方を手順にしたもの。
- **一つのコマンド**: 関門をすべて満たせば、issue を merge まで運ぶ。あなたにしか決められないことでは止まる。

```text
/godmode issue 124             # issue を読み、質問は一度だけ。あとは実装 → 証明 → PR → レビュー → merge
/godmode pr 88                 # 開いている PR を、指摘への回答と CI の合格まで運ぶ
/godmode "ログイン画面を直して"   # 依頼から issue を作り、そのまま運ぶ
/mortal issue 124              # 同じ流れを、段階ごとにあなたの了承を取りながら
```

## 入れ方

Claude Code と、ログイン済みの `gh` が要ります。全体は [必要なもの](#必要なもの) にあります。

```text
/plugin marketplace add receptron/centaur
/plugin install centaur@centaur
/centaur:setup
```

`/centaur:setup` は、使う規則を選ばせてから、選んだものを `~/.claude/rules/` に写します。Claude Code は毎回ここを読み込みます。

- **選び直す**: もう一度 `/centaur:setup` を実行する。
- **外す**: `/centaur:setup remove` を実行する。
- **あなた自身の `CLAUDE.md`**: どの操作でも触りません。

| 規則 | エージェントに求めること |
|---|---|
| `core` | 「直った」の前に証拠。両方を走らせる、外部の正本と比べる、直す前に再現する |
| `git` | 最新の土台から機能ブランチを切る、merge commit、強制 push しない、`git add .` しない |
| `issues-prs` | issue → 計画 → PR、レビューする人が動ける PR 本文、すべてのボットの指摘に対応 |
| `testing` | 外部 API はモック、テストしやすい設計、CI は 10 分以内を目指す |
| `code-style` | 短い関数、中身を語る名前、コメントは「なぜ」だけ |
| `learning` | 繰り返された指摘を、検査・規則・スキルに変える |
| `docs-maintenance` | README と文書をコードと一緒に直す |
| `typescript`、`vue` | 言語と枠組みの規則 |
| `package-manager` | npm・yarn・pnpm・bun から選ぶ |
| `japanese-prose` | 日本語の文の途中に英単語を混ぜない |

**推奨**: [Codex CLI](https://github.com/openai/codex) を入れると（`npm i -g @openai/codex` のあと `codex login`）、二つのモデルでのレビューの往復が使えます。入れない場合、`/godmode` は新しい Claude のサブエージェントにレビューさせます。エージェントから `codex` を動かすときの落とし穴（応答が返ってこない、何も返さずに終わる）は [`docs/codex-cli.md`](docs/codex-cli.md) にまとめてあります。

### 更新と削除

```text
/plugin marketplace update centaur           # Claude Code の中で: 新しい版の一覧を取ってくる
! claude plugin update centaur@centaur       # それを入れる（先頭の ! で端末のコマンドになる）。そのあと Claude Code を起動し直す
/centaur:setup update                        # setup が写した規則を新しくする。規則はひとりでには変わらない
```

外すときは、先に `/centaur:setup remove` を実行します（setup が書いたファイルだけを、一覧を見せてから消します）。そのあと `! claude plugin uninstall centaur@centaur` です。`/skill-gepa` を使うなら、更新のたびに最初の一度だけのインストールをやり直してください。更新でプラグインのフォルダが入れ替わるためです。

## 神だけど、慎重

速さは止まらないことから生まれます。正確さは関門から生まれ、`/godmode` はそれを飛ばしません。

- **「同じ動き」は、走らせて示す。言葉で言い張らない。** 古いコードを写して、新しいコードの横で、作った入力に対して走らせる（`/refactor-safely`）。
- **判断はすべて一度壊す。** 条件を反転し、呼び出しを外して、テストが赤くなることを確かめる（`/mutation-check`）。
- **レビューの指摘には証拠が要る。** 二人目のレビュー役が PR を確かめる（`/codex-cross-review`）。Codex を入れていれば Codex、入れていなければ新しく立てた Claude のサブエージェント。merge を止められるのは、証拠のある指摘だけ。証拠とは、走らせた結果、何が間違っているかの証明、破っている規則の引用のどれか。
- **merge する PR の最新の commit で、CI が全部合格している。** 通ったレビューの回も、その同じ commit に対するもの。その間に何かが push されたら、merge は拒まれる。merge commit で取り込み、強制 push はしない。
- **あなたにしか決められないことでは止まる。** 見た目、取り返しのつかない操作、認証や秘密情報。リポジトリに [gatecrasher](https://github.com/receptron/gatecrasher) のアクセス方針があり、gatecrasher プラグインが入っていて Node が 24 以上なら、方針を守る認証の変更はそのまま進み、アクセスを広げる変更だけが止まる。

## 必要なもの

| | 何 | 何のため |
|---|---|---|
| **必須** | [Claude Code](https://docs.claude.com/en/docs/claude-code/overview)（Claude のアカウント。契約か API） | Centaur は Claude Code のプラグインで、作業するのは Claude |
| **必須** | [GitHub CLI](https://cli.github.com/) の `gh`（ログイン済み）と、push できる GitHub のリポジトリ | issue → PR → merge の流れ |
| **推奨** | [Codex CLI](https://github.com/openai/codex)（ChatGPT か OpenAI のアカウント）と GNU の `timeout`（macOS では `brew install coreutils`） | 二人目の、別のモデルが変更をレビューする。ない場合は新しく立てた Claude のサブエージェントがレビューする。書いた本人からは独立しているが、Claude と同じ見落としを持つ |
| **任意** | [gatecrasher](https://github.com/receptron/gatecrasher) プラグインと Node 24 以上（ログインや役割のあるアプリ向け） | `/gatecrasher:init` が、誰が何をしてよいかという意図をリポジトリに書き残す。プラグイン、Node 24 以上、その方針の三つが揃えば `/godmode` は認証や権限の変更をその方針と突き合わせ、アクセスが広がるときだけ止まる。一つでも欠ければ、そうした変更のたびに止まる |
| **任意** | Node 22.18 以上 | `/ever-better*` の skill だけが使う。その CLI は TypeScript のソースのまま動く |
| **任意** | Node 22.18 以上と `yarn` か `npm` | `/skill-gepa` だけが使う。その仕組みは TypeScript のソースのまま動き、一度だけパッケージを一つ入れる |
| **任意** | Node 24 以上 | `/chaff` と、`/godmode` が変更した文書を確かめるときだけ使う |

## スキル

| スキル | すること |
|---|---|
| `/centaur:help` | どこから始めればよいか分からないとき。準備ができているかを確かめ、何をしたいかを聞いて、合うスキルに渡す |
| `/godmode`、`/mortal` | issue や PR を取り込みまで運ぶ。`/godmode` はあなたが決めることでだけ止まり、`/mortal` は一歩ごとに止まる |
| `/refactor-safely` | 新旧を並べて走らせ、リファクタで挙動が変わっていないことを証明する |
| `/mutation-check` | 判断を壊したら、テストが気づくことを証明する |
| `/blast-radius` | 変更が差分の外で何を壊しうるかを洗い出し、安全だと言える根拠の事実を実行で証明する |
| `/ui-review` | 動いている画面を開いて操作し、コードも読んで、UI 設計の八つの観点で確かめる。指摘にはスクリーンショットを添え、繰り返す指摘はルールにする案を出す |
| `/data-design` | 画面と後で知りたいことから保存するデータの形を決める（`docs/data-model.md`、ER 図、`CLAUDE.md` のデータの節）。または変更をその形に照らして確かめ、データを七つの問いで点検する |
| `/decompose-function` | 長い関数を安全に分ける |
| `/harden-pure-logic` | 判断を純粋な関数に切り出し、両方向で網羅する |
| `/codex-cross-review` | Claude が実装し Codex がレビューする。merge する commit で指摘なしの回が出るまで（Codex CLI が要る。ない場合、`/godmode` は新しく立てた Claude のサブエージェントを使う） |
| `/ci-parity`、`/ci-fix` | push 前に CI と同じものを走らせる。赤い CI を直す |
| `/ci-speedup` | PR の CI を10分以内にする。待ち時間と実行時間を分け、最後に終わるジョブを見つけ、手間と危険の小さい順に直し、変更ごとに前後の実行で効果を示す |
| `/issue-draft` | ざっくりした案を、実装に値する issue にする。頼めば、すべての判断が決まるか、あなたが保留にするまで、何回かに分けて質問する |
| `/pr-merge-tidy`、`/pr-babysit`、`/pr-quality-sweep` | merge 後の片付け、開いている PR の一掃、放置されたボットの指摘 |
| `/repo-protect` | 既定のブランチを PR からしか変えられないようにする。force push と直接の push を止め、必要ならレビューと CI を必須にする。締めるだけで緩めない。一人で取り込むリポジトリではレビューを必須にすると誰も取り込めなくなるので、誰がレビューするかを先に聞く |
| `/dep-upgrade-safe` | 破壊的変更を調べたうえで依存を上げる |
| `/js-worktree-setup` | 数秒でビルドとテストができる JS/TS の作業ツリー |
| `/ever-better` と `/ever-better-*` | 品質の道具がほとんど無いリポジトリを、品質が上がる方向にしか動かない状態へ持っていく。足りないものを調べ、道具を入れ、今ある違反を上限として固定し、規則ごとに減らす（[ever-better](https://github.com/isamu/ever-better) から。Node 22.18 以上が必要） |
| `/chaff` | 文章を確かめる。長すぎる文、水増し、文体の混在、合わない合計や日付。`/godmode` は変更した文書にかける（[chaff](https://www.npmjs.com/package/chaffjs) の版を固定して使う。Node 24 以上が必要） |
| `/skill-fixtures`、`/skill-gepa` | skill の試験の見本を書き、その見本で GEPA を回して skill を良くする。強いモデルが落ちた見本から書き直し、見せていない見本で元に勝ったときだけ採る。skill を上書きしない（Node 22.18 以上が必要） |

## どこから来たか

ここにある規則とスキルは、どれも実際のリポジトリで何かが壊れたあとに書かれました。[`docs/`](docs/) の文書には、その実例を残しています。

- 緑に見えて、実は壊れていたリファクタ。
- 30 往復続いたレビュー。
- ほかの環境では全部通ったのに、Windows でだけ落ちたパス。

文書サイト: https://receptron.github.io/centaur/ja/ · [English](README.md) · ライセンス: MIT
