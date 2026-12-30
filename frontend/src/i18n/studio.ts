import type { SiteLang } from './translations'

const ko = {
  projects: '내 워크스페이스', views: '작업 목록', active: '작업 중', creating: '생성 중', search: '이름으로 찾기',
  lastWork: '마지막으로 하던 작업',
  emptyTitle: '아직 만든 작업이 없어요', emptyHint: '위에서 하나를 골라 시작해 보세요.',
  loginTitle: '로그인하면 작업이 저장돼요', loginHint: '워크스페이스를 클라우드에 저장하고 다른 기기에서도 이어서 할 수 있어요.',
  failedHint: '저장된 작업은 그대로 있어요.',
}

export const studioCopy: Record<SiteLang, typeof ko> = {
  ko,
  en: {
    projects: 'My workspace', views: 'Project lists', active: 'In progress', creating: 'Creating', search: 'Search by name',
    lastWork: 'Last opened work',
    emptyTitle: 'No work yet', emptyHint: 'Pick one of the options above to get started.',
    loginTitle: 'Log in to save your work', loginHint: 'Keep your workspace in the cloud and continue on another device.',
    failedHint: 'Your saved work is still there.',
  },
  ja: {
    projects: 'マイワークスペース', views: '作業一覧', active: '作業中', creating: '生成中', search: '名前で検索',
    lastWork: '最後に開いた作業',
    emptyTitle: 'まだ作業がありません', emptyHint: '上から1つ選んで始めましょう。',
    loginTitle: 'ログインすると作業が保存されます', loginHint: 'ワークスペースをクラウドに保存し、別の端末でも続きから作業できます。',
    failedHint: '保存した作業はそのまま残っています。',
  },
  zh: {
    projects: '我的工作空间', views: '项目列表', active: '进行中', creating: '生成中', search: '按名称搜索',
    lastWork: '上次打开的任务',
    emptyTitle: '还没有任务', emptyHint: '从上方选择一项开始吧。',
    loginTitle: '登录后即可保存任务', loginHint: '将工作空间保存到云端，在其他设备上继续。',
    failedHint: '已保存的任务仍然保留。',
  },
}
