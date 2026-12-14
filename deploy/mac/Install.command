#!/bin/bash
set -eu
set -o pipefail
cd "$(dirname "$0")"
umask 077
export WRANGLER_SEND_METRICS=false WRANGLER_HIDE_BANNER=true
trap 'echo "未完成。请查看上方提示。不要分享密钥或授权链接。"' ERR

echo 'Gym Sport 个人版 · 安装或更新到你的 Cloudflare 账户'
echo '只上传网页程序，保留同名 Worker 的数据库与密钥。不会上传 Mac 上的训练备份。'
if [ "$(uname -s)" != Darwin ]; then echo '此启动器仅供 Mac 使用。'; exit 1; fi
if ! command -v node >/dev/null || ! command -v npm >/dev/null || ! node -e 'process.exit(Number(process.versions.node.split(".")[0])>=22?0:1)' ; then
  case "$(uname -m)" in
    arm64) arch=arm64; sha=ff6e17d4874b76d272212b908cc020d6e815fba5a6c7eaaa06add725840307fd ;;
    x86_64) arch=x64; sha=977614af0504c81045e7fd85596dbca0e5f951b96681516dadafedcca8c447f7 ;;
    *) echo '无法识别处理器。请从 nodejs.org 安装 Node 24。'; exit 1 ;;
  esac
  echo '正在从 nodejs.org 下载并校验 Node 24，仅在本次部署使用。'
  runtime="$(mktemp -d)"
  name="node-v24.22.3-darwin-$arch"
  (cd "$runtime"
   curl -fSL --retry 2 --proto '=https' --proto-redir '=https' "https://nodejs.org/dist/v24.22.3/$name.tar.gz" -o node.tar.gz
   printf '%s  node.tar.gz\n' "$sha" | shasum -a 256 -c -
   tar xzf node.tar.gz)
  export PATH="$runtime/$name/bin:$PATH"
fi
echo '安装锁定版本的 Cloudflare 官方工具，首次下载需要几分钟。'
npm ci --no-audit --no-fund --ignore-scripts
node launch.mjs "$@"
