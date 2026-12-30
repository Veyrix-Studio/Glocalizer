import type { SiteLang } from './translations'

const copy = {
  dropTouch: ['이모티콘 그림을 골라 주세요', 'Choose your sticker images', 'スタンプの画像を選んでください', '请选择表情图片'],
  removeFile: ['{name} 삭제', 'Remove {name}', '{name}を削除', '删除{name}'],
} satisfies Record<string, [string, string, string, string]>

export function localizeCopy(lang: SiteLang) {
  const index = ({ ko: 0, en: 1, ja: 2, zh: 3 })[lang]
  return Object.fromEntries(Object.entries(copy).map(([key, values]) => [key, values[index]])) as Record<keyof typeof copy, string>
}
