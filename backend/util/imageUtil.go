package util

import (
	"bytes"
	"encoding/base64"
	"fmt"
	"image"
	"image/jpeg"
	"strings"

	"golang.org/x/image/draw"
)

func CompressImage(b64 string, maxSize int) (string, error) {
	if maxSize <= 0 {
		return "", fmt.Errorf("maxSize must be > 0")
	}

	raw, err := decodeBase64(b64)
	if err != nil {
		return "", fmt.Errorf("decode base64: %w", err)
	}
	src, _, err := image.Decode(bytes.NewReader(raw))
	if err != nil {
		// 解码失败但原始体积已足够小，直接返回原图（可能非方，题意不允许，故仍报错）
		return "", fmt.Errorf("decode image: %w", err)
	}

	for side := src.Bounds().Dx(); side >= 256; { // 256 为保底分辨率，可按需调整
		// 质量从高到低尝试
		for q := 90; q >= 40; q -= 10 {
			buf := new(bytes.Buffer)
			if err := jpeg.Encode(buf, src, &jpeg.Options{Quality: q}); err != nil {
				return "", fmt.Errorf("jpeg encode: %w", err)
			}
			if buf.Len() <= maxSize {
				return base64.StdEncoding.EncodeToString(buf.Bytes()), nil
			}
		}
		// 缩小为原来的 ~85%（仍等比 → 仍是正方形）
		n := int(float64(side)*0.85 + 0.5)
		if n < 256 {
			n = 256
		}
		dst := image.NewRGBA(image.Rect(0, 0, n, n))
		draw.ApproxBiLinear.Scale(dst, dst.Bounds(), src, src.Bounds(), draw.Over, nil)
		src = dst
		side = n
	}

	buf := new(bytes.Buffer)
	if err := jpeg.Encode(buf, src, &jpeg.Options{Quality: 30}); err != nil {
		return "", fmt.Errorf("jpeg encode(final): %w", err)
	}
	if buf.Len() > maxSize {
		return "", fmt.Errorf("cannot compress under %d bytes (final=%d)", maxSize, buf.Len())
	}
	return base64.StdEncoding.EncodeToString(buf.Bytes()), nil
}

// —— 辅助函数（保持简短）——

func decodeBase64(s string) ([]byte, error) {
	// 允许 dataURI 前缀
	if i := strings.Index(s, ","); i != -1 && strings.Contains(strings.ToLower(s[:i]), "base64") {
		return base64.StdEncoding.DecodeString(s[i+1:])
	}
	return base64.StdEncoding.DecodeString(s)
}