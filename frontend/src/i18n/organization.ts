import type { SiteLang } from './translations'

const ko = {
  folders: '내 폴더', menu: '폴더 메뉴', add: '폴더 추가', unfiled: '미분류', name: '폴더 이름', rename: '폴더 이름 변경', remove: '폴더 삭제',
  deleteHint: '폴더를 삭제하면 안의 작업은 미분류로 이동합니다.', move: '폴더로 이동', order: '순서 변경', custom: '사용자 지정순',
  editing: '작업 순서 편집', hint: '핸들을 끌거나 앞·뒤 버튼으로 순서를 바꾸세요.', before: '앞으로 이동', after: '뒤로 이동', drag: '끌어서 이동',
  done: '완료', cancel: '취소', save: '저장', empty: '이 폴더에 작업이 없어요', emptyHint: '새 작업을 만들거나 카드 메뉴에서 작업을 옮겨보세요.',
  failed: '작업 정리를 불러오지 못했어요.', retry: '다시 시도', conflict: '다른 기기에서 목록이 변경되었어요. 최신 목록에서 다시 편집해주세요.',
  saveFailed: '저장하지 못했어요. 다시 시도해주세요.', folderGone: '폴더가 삭제되어 전체 작업으로 이동했어요.', position: '{name}, {n}/{total}',
}
const en: typeof ko = {
  folders: 'My folders', menu: 'Folder menu', add: 'Add folder', unfiled: 'Unfiled', name: 'Folder name', rename: 'Rename folder', remove: 'Delete folder',
  deleteHint: 'Projects in this folder will move to Unfiled.', move: 'Move to folder', order: 'Change order', custom: 'Custom order',
  editing: 'Edit project order', hint: 'Drag a handle or use the forward and back buttons.', before: 'Move earlier', after: 'Move later', drag: 'Drag to move',
  done: 'Done', cancel: 'Cancel', save: 'Save', empty: 'No projects in this folder', emptyHint: 'Create a project or move one here using its card menu.',
  failed: 'Could not load project organization.', retry: 'Try again', conflict: 'The list changed on another device. Edit the latest list again.',
  saveFailed: 'Could not save. Please try again.', folderGone: 'This folder was deleted. Showing all projects.', position: '{name}, {n}/{total}',
}
const ja: typeof ko = {
  folders: 'マイフォルダー', menu: 'フォルダーメニュー', add: 'フォルダーを追加', unfiled: '未分類', name: 'フォルダー名', rename: 'フォルダー名を変更', remove: 'フォルダーを削除',
  deleteHint: 'フォルダー内の作業は未分類に移動します。', move: 'フォルダーに移動', order: '並び順を変更', custom: 'カスタム順',
  editing: '作業の並び順を編集', hint: 'ハンドルをドラッグするか、前後の移動ボタンを使ってください。', before: '前に移動', after: '後ろに移動', drag: 'ドラッグして移動',
  done: '完了', cancel: 'キャンセル', save: '保存', empty: 'このフォルダーには作業がありません', emptyHint: '新しい作業を作成するか、カードのメニューから移動してください。',
  failed: '作業の整理情報を読み込めませんでした。', retry: '再試行', conflict: '別の端末で一覧が変更されました。最新の一覧で再編集してください。',
  saveFailed: '保存できませんでした。もう一度お試しください。', folderGone: 'フォルダーが削除されたため、すべての作業を表示します。', position: '{name}、{n}/{total}',
}
const zh: typeof ko = {
  folders: '我的文件夹', menu: '文件夹菜单', add: '添加文件夹', unfiled: '未分类', name: '文件夹名称', rename: '重命名文件夹', remove: '删除文件夹',
  deleteHint: '删除文件夹后，其中的任务将移至未分类。', move: '移至文件夹', order: '调整顺序', custom: '自定义顺序',
  editing: '编辑任务顺序', hint: '拖动手柄或使用前后移动按钮调整顺序。', before: '向前移动', after: '向后移动', drag: '拖动以移动',
  done: '完成', cancel: '取消', save: '保存', empty: '此文件夹中没有任务', emptyHint: '创建新任务，或通过卡片菜单移入任务。',
  failed: '无法加载任务整理信息。', retry: '重试', conflict: '列表已在其他设备上更改。请在最新列表中重新编辑。',
  saveFailed: '保存失败，请重试。', folderGone: '文件夹已被删除，现显示所有任务。', position: '{name}，{n}/{total}',
}
export const organizationCopy: Record<SiteLang, typeof ko> = { ko, en, ja, zh }
