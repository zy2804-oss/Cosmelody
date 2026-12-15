#!/bin/zsh -f
# Only the local server process receives the credential. Do not echo or save it.
set -eu
cd -- "${0:A:h}"
node_path="$(command -v node || true)"
if [[ -z "$node_path" && -x /Applications/ChatGPT.app/Contents/Resources/node ]]; then
  node_path=/Applications/ChatGPT.app/Contents/Resources/node
fi
if [[ -z "$node_path" ]]; then
  print '运行本项目需要 Node.js 22 或更高版本。'
  exit 1
fi
print 'My Universe · zy2804-oss/My-Universe'
print '请输入你的 OpenAI API 密钥。输入时不会显示，也不会保存到文件。'
print '直接回车可使用本地模式。按 Control-C 可关闭服务。'
IFS= read -rs 'key?OpenAI API key > '
print
export OPENAI_API_KEY="$key"
unset key
exec "$node_path" backend/local.mjs
