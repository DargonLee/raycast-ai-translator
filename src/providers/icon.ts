import { Icon, Image } from "@raycast/api";

/**
 * 每个 provider 一个 `assets/ic_<type>.png` 图标；尚未提供图标的类型回退到一个通用图标，
 * 避免引用不存在的资源导致图标缺失。
 */
export function providerIcon(type: string): Image.ImageLike {
  return { source: `ic_${type}.png`, fallback: Icon.Box };
}
