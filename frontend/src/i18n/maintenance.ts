import type { SiteLang } from './translations'

const ko = {
  banner: '지금 점검 중이라 새 작업과 결제가 잠시 멈춰 있어요.',
  adminBanner: '점검 모드가 켜져 있어요. 관리자는 평소처럼 쓸 수 있어요.',
  title: '지금은 점검 중이에요',
  description: '점검하는 동안에는 업로드, 번역, 편집, 결제를 쓸 수 없어요. 저장된 작업은 그대로 있어요.',
  closedDescription: '점검하는 동안에는 사이트를 이용할 수 없어요. 저장된 작업은 그대로 있어요.',
  archive: '보관함에서 완성본 받기',
  intro: '서비스 소개 보기',
  recheck: '다시 확인',
  checking: '확인 중',
  requestBlocked: '지금은 점검 중이에요. 점검이 끝난 뒤 다시 시도해주세요.',
}

export const maintenanceCopy: Record<SiteLang, typeof ko> = {
  ko,
  en: {
    banner: 'We\'re under maintenance. New work and payments are paused.',
    adminBanner: 'Maintenance mode is on. Admins can work as usual.',
    title: 'We\'re under maintenance',
    description: 'Uploads, translation, editing and payments are unavailable during maintenance. Your saved work is safe.',
    closedDescription: 'The site is unavailable during maintenance. Your saved work is safe.',
    archive: 'Get finished work from the archive',
    intro: 'About the service',
    recheck: 'Check again',
    checking: 'Checking',
    requestBlocked: 'We\'re under maintenance. Please try again once it\'s finished.',
  },
  ja: {
    banner: 'メンテナンス中のため、新しい作業と決済を一時停止しています。',
    adminBanner: 'メンテナンスモードがオンです。管理者は通常どおり使えます。',
    title: 'ただいまメンテナンス中です',
    description: 'メンテナンス中は、アップロード、翻訳、編集、決済を利用できません。保存した作業はそのまま残っています。',
    closedDescription: 'メンテナンス中はサイトを利用できません。保存した作業はそのまま残っています。',
    archive: '保管庫で完成品を受け取る',
    intro: 'サービス紹介を見る',
    recheck: 'もう一度確認',
    checking: '確認中',
    requestBlocked: 'ただいまメンテナンス中です。終了後にもう一度お試しください。',
  },
  zh: {
    banner: '正在维护，新的操作和付款已暂停。',
    adminBanner: '维护模式已开启，管理员可照常使用。',
    title: '正在维护',
    description: '维护期间无法使用上传、翻译、编辑和付款。已保存的作品不受影响。',
    closedDescription: '维护期间无法使用本网站。已保存的作品不受影响。',
    archive: '在作品库下载成品',
    intro: '查看服务介绍',
    recheck: '重新检查',
    checking: '检查中',
    requestBlocked: '正在维护，请在维护结束后重试。',
  },
}
