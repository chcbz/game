# 像素街机 · CHCBZ GAME

[game.chcbz.net](https://game.chcbz.net/) 是一个免下载的静态游戏站，包含贪吃蛇、2048 和熄灯谜题。支持键盘和触屏。最高分只保存在当前浏览器，不需要账户或后端。

## 本地开发

```sh
npm test
python3.11 -m http.server 8080 --bind 127.0.0.1 --directory public
```

打开 <http://127.0.0.1:8080/>。直接修改 `public/`，没有构建步骤或运行时依赖；游戏逻辑的单元测试位于 `test/`。

## 生产发布

在生产服务器上只发布从 Git 提交提取的 `public/`，不要指向工作树或暴露 `.git`。Nginx 站点配置保存在 `deploy/`；它使用服务器已有的泛域名证书，证书不入库。普通内容更新不需要重载 Nginx。

从包含目标提交的仓库执行：

```sh
set -eu
set -o pipefail  # Bash
npm test
revision=$(git rev-parse origin/main)
site_dir=/home/isp/apps/game-site
mkdir -p "$site_dir/releases"
release=$(mktemp -d "$site_dir/releases/${revision:0:12}.XXXXXX")
git archive "$revision" public | tar -x -C "$release"
chmod 755 "$release"
ln -s "$release" "$release.next"
mv -Tf "$release.next" "$site_dir/current"
curl -fsS https://game.chcbz.net/ > /dev/null
```

请先 `git fetch origin`，并在目标版本的工作树中运行测试。回滚时以同样的方式将 `current` 指回上一个发布目录。只有站点配置变动时才需要安装该配置、校验 Nginx 并重载。
