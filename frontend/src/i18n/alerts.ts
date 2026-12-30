import type { SiteLang } from './translations'

const ko = {
  title: '알림', unread: '읽지 않은 소식 {n}개', unreadOne: '읽지 않음', readAll: '모두 읽음',
  runningLocalization: '처리 중, 이미지 {n}개', runningGeneration: '생성 중, {n}/{total}',
  readyLocalization: '편집할 준비가 됐어요', readyGeneration: '이미지 {n}개를 만들었어요',
  attentionLocalization: '확인이 필요해요', attentionGeneration: '이미지 {n}개를 만들지 못했어요',
  completed: '완료했어요, 이미지 {n}개',
  empty: '아직 알림이 없어요', emptyHint: '작업이 끝나면 여기에서 알려 드려요.',
  failed: '소식을 불러오지 못했어요', menu: '메뉴',
}
export type AlertsCopy = typeof ko

export const alertsCopy: Record<SiteLang, AlertsCopy> = {
  ko,
  en: {
    title: 'Notifications', unread: '{n} unread', unreadOne: 'Unread', readAll: 'Mark all read',
    runningLocalization: 'Processing, {n} images', runningGeneration: 'Creating, {n}/{total}',
    readyLocalization: 'Ready to edit', readyGeneration: '{n} images created',
    attentionLocalization: 'Needs your attention', attentionGeneration: '{n} images could not be created',
    completed: 'Completed, {n} images',
    empty: 'No notifications yet', emptyHint: 'We’ll let you know here when your work is done.',
    failed: 'Could not load notifications', menu: 'Menu',
  },
  ja: {
    title: 'お知らせ', unread: '未読{n}件', unreadOne: '未読', readAll: 'すべて既読',
    runningLocalization: '処理中、画像{n}枚', runningGeneration: '生成中、{n}/{total}',
    readyLocalization: '編集できます', readyGeneration: '画像を{n}枚作成しました',
    attentionLocalization: '確認が必要です', attentionGeneration: '画像{n}枚を作成できませんでした',
    completed: '完了、画像{n}枚',
    empty: 'お知らせはまだありません', emptyHint: '作業が終わるとここでお知らせします。',
    failed: 'お知らせを読み込めませんでした', menu: 'メニュー',
  },
  zh: {
    title: '通知', unread: '{n}条未读', unreadOne: '未读', readAll: '全部已读',
    runningLocalization: '处理中，{n}张图片', runningGeneration: '生成中，{n}/{total}',
    readyLocalization: '可以开始编辑了', readyGeneration: '已生成{n}张图片',
    attentionLocalization: '需要检查', attentionGeneration: '{n}张图片未能生成',
    completed: '已完成，{n}张图片',
    empty: '暂无通知', emptyHint: '任务完成后会在这里通知您。',
    failed: '无法加载通知', menu: '菜单',
  },
}
