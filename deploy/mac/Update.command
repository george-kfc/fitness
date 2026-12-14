#!/bin/bash
set -eu
cd "$(dirname "$0")"
echo '更新个人版 Gym Sport。请使用原来的 Cloudflare 账号，无需重新输入手机同步密钥。'
exec /bin/bash Install.command --update
