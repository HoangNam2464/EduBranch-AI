set -eu
cd "$(dirname "$0")"
base=https://huggingface.co/Xenova/multilingual-e5-base/resolve/1ec9243030a27d1a115d5c340572074c125b58b2
curl -fsSL --retry 2 "$base/onnx/model_quantized.onnx" -o model.onnx
curl -fsSL --retry 2 "$base/tokenizer.json" -o tokenizer.json
sha256sum -c <<'HASH'
df7a9a29309e3ad491e1783adf8baee710262cc06079c7cbab63c630277fac94  model.onnx
62c24cdc13d4c9952d63718d6c9fa4c287974249e16b7ade6d5a85e7bbb75626  tokenizer.json
HASH
