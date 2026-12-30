import type { SiteLang } from './translations'

export interface EditorDict {
  aiEditor: string
  backToDash: string
  undo: string
  redo: string
  savePng: string
  making: string
  statusDone: string
  statusEditing: string
  statusWait: string
  deleteEmoji: string
  canvasOriginal: string
  original: string
  foundText: string
  notFoundText: string
  enterTextTitle: string
  hintManualBg: string
  hintManualOcr: string
  hintComposite: string
  hintDrag: string
  shortcutsHint: string
  hintTextOverflowsOriginalArea: string
  autoFit: string
  autoFitAll: string
  autoFitApplied: string
  autoFitUndone: string
  autoFitDone: string
  autoFitStillOverflows: string
  autoFitConfirmTitle: string
  autoFitConfirmBody: string
  autoFitConfirmAction: string
  qaLoadFailed: string
  qaReturnBanner: string
  qaBackToResults: string
  qaReinspect: string
  qaInspecting: string
  qaPassed: string
  qaStillFailing: string
  qaInspectFailed: string
  canvasAuto: string
  canvasAutoChangedHint: string
  canvasAutoUnchangedHint: string
  aiSuggestDisclosure: string
  cultureRiskBadge: string
  cultureRiskTitle: string
  cultureRiskAlternatives: string
  cultureRiskReasonLabel: string
  cultureRiskReasonPlaceholder: string
  tabTranslate: string
  tabFont: string
  tabStyle: string
  ocrEditTitle: string
  ocrNeedCheck: string
  ocrEditHint: string
  ocrResave: string
  detectedCaptions: string
  captionReview: string
  deleteCaption: string
  copyTextAll: string
  copyTextDone: string
  copyTextEmpty: string
  copyTextFailed: string
  translationMissing: string
  translationNeeded: string
  retryTranslation: string
  retryingTranslation: string
  reselectArea: string
  addCaption: string
  selectionHint: string
  detectingArea: string
  detectedAreaTitle: string
  confirmArea: string
  cancelArea: string
  aiSuggest: string
  customPlaceholder: string
  font: string
  fontAiRec: string
  apply: string
  recSuffix: string
  weight: string
  size: string
  rotation: string
  textColor: string
  darkCheckTitle: string
  darkCheckHint: string
  previewBgTransparent: string
  previewBgLight: string
  previewBgDark: string
  darkCheckWarning: string
  darkCheckAddStroke: string
  pickColor: string
  textBg: string
  opacity: string
  padding: string
  corner: string
  stroke: string
  shadow: string
  blur: string
  horizontal: string
  vertical: string
  transparency: string
  align: string
  alignLeft: string
  alignCenter: string
  alignRight: string
  alignTop: string
  alignBottom: string
  outputSpec: string
  outputDefault: string
  outputOgqMain: string
  outputOgqSticker: string
  outputOgqTab: string
  outputOgqHint: string
  outputOgqOpaqueWarn: string
  background: string
  bgTransparent: string
  bgWhite: string
  eraseOriginal: string
  eraseHintManual: string
  eraseHintAuto: string
  eraseTransparent: string
  eraseSolid: string
  bgColor: string
  cornerRound: string
  eraseShapeRect: string
  eraseShapeBrush: string
  brushSize: string
  brushClear: string
  posX: string
  posY: string
  sizeX: string
  sizeY: string
  aiLocalizationApplied: string
  download: string
  saveStateSaved: string
  saveStateSaving: string
  saveStateFailed: string
  saveFailedKept: string
  editLanguage: string
  frames: string
  doneCount: string
  canvasLabel: string
  canvasView: string
  canvasEdit: string
  hideMarks: string
  zoom: string
  zoomIn: string
  zoomOut: string
  previousImage: string
  nextImage: string
  finishDownload: string
  zipName: string
  saveZip: string
  exportedImage: string
  ocrLabel: string
  customTitle: string
  customInUse: string
  imageGroup: string
  eraseTool: string
  eraseFill: string
  resetStyle: string
  waitBubble: string
}

export const editorDict: Record<SiteLang, EditorDict> = {
  ko: {
    aiEditor: 'AI 에디터', backToDash: '대시보드로 돌아가기', undo: '실행 취소', redo: '다시 실행',
    savePng: '이 이미지만 PNG 저장', making: '만드는 중…',
    statusDone: '완료', statusEditing: '편집 중', statusWait: '대기', deleteEmoji: '이모티콘 삭제',
    canvasOriginal: '원본', original: '원본',
    foundText: '텍스트를 찾았어요', notFoundText: '텍스트를 찾지 못했어요', enterTextTitle: '직접 문구를 입력해보세요',
    shortcutsHint: '단축키: ⌘/Ctrl+Z 실행 취소, ⌘/Ctrl+Shift+Z 다시 실행, ⌘/Ctrl+S 저장, 방향키로 글자 이동(Shift는 10px)',
    hintManualBg: '복잡한 배경은 수동 보정이 필요할 수 있어요.', hintManualOcr: '인식된 문구를 먼저 확인해주세요.', hintComposite: 'AI가 정리한 이미지 위에 번역을 합성해요.', hintDrag: '텍스트를 끌어서 옮기고, 모서리와 위 핸들로 다듬어보세요', hintTextOverflowsOriginalArea: '텍스트가 원래 문구 자리에서 많이 벗어났어요 — 캐릭터를 가릴 수 있어요.',
    autoFit: '자동 배치', autoFitAll: '모든 이모티콘에 자동 배치 적용', autoFitApplied: '{n}개 이미지에 자동 배치를 적용했어요', autoFitUndone: '자동 배치를 되돌렸어요', autoFitDone: '박스 안에 맞게 배치했어요', autoFitStillOverflows: '최소 글자 크기로도 박스를 넘쳐요. 직접 조정해주세요.', autoFitConfirmTitle: '전체 이미지에 자동 배치할까요?', autoFitConfirmBody: '모든 이미지의 글자 크기가 박스에 맞게 자동으로 바뀌어요. 직접 조정한 내용도 덮어씌워질 수 있어요.', autoFitConfirmAction: '적용', qaLoadFailed: '검사 결과에서 넘어온 프로젝트를 불러오지 못했어요.', qaReturnBanner: '검사 결과에서 왔어요', qaBackToResults: '검사 결과로 돌아가기', qaReinspect: '재검사', qaInspecting: '재검사하는 중…', qaPassed: '통과했어요', qaStillFailing: '아직 문제가 남아있어요', qaInspectFailed: '재검사에 실패했어요. 편집 내용은 그대로 있으니 다시 시도해주세요.', canvasAuto: '자동', canvasAutoChangedHint: '노란 테두리 {n}곳을 직접 고쳤어요', canvasAutoUnchangedHint: 'AI 추천 그대로예요 — 아직 고친 곳이 없어요', aiSuggestDisclosure: 'AI가 생성한 추천이에요. 참고해서 고를 수 있어요.', cultureRiskBadge: '확인 필요', cultureRiskTitle: '이 문구는 확인이 필요해요', cultureRiskAlternatives: '대안 표현', cultureRiskReasonLabel: '왜 이렇게 골랐나요? (선택)', cultureRiskReasonPlaceholder: '예: 대상 국가에서 더 자연스러운 표현이라서',
    tabTranslate: '번역', tabFont: '폰트', tabStyle: '스타일',
    ocrEditTitle: '문구 수정', ocrNeedCheck: '확인해 주세요', ocrEditHint: '저장하면 이 이미지만 다시 번역하고 정리해요.', ocrResave: '저장하고 다시 번역', detectedCaptions: '찾은 문구', captionReview: '검수 필요', deleteCaption: '문구 삭제', copyTextAll: '번역 텍스트 복사', copyTextDone: '번역 텍스트를 복사했어요', copyTextEmpty: '복사할 번역 텍스트가 없어요', copyTextFailed: '복사에 실패했어요. 직접 선택해서 복사해주세요.',
    translationMissing: '번역이 누락됐어요. 다시 시도하거나 직접 입력해주세요.', translationNeeded: '번역 필요', retryTranslation: '번역 다시 시도', retryingTranslation: '번역 중…', reselectArea: '영역 다시 지정', addCaption: '빠진 문구 추가', selectionHint: '그림에서 문구가 있는 곳을 드래그해 주세요.', detectingArea: '선택한 영역을 읽고 있어요…', detectedAreaTitle: '감지된 문구 확인', confirmArea: '확정 후 재처리', cancelArea: '취소',
    aiSuggest: '번역 고르기', customPlaceholder: '원하는 문구를 직접 입력해보세요',
    font: '폰트', fontAiRec: '원본 글씨체와 어울리는 AI 추천', apply: '적용', recSuffix: '추천',
    weight: '굵기', size: '크기', rotation: '회전',
    darkCheckTitle: '배경 바꿔 보기', darkCheckHint: 'OGQ는 어두운 화면에서도 잘 보이는지 심사해요. 다크로 바꿔 직접 확인해 보세요. 미리보기만 바뀌고 내보내는 이미지는 그대로예요.', previewBgTransparent: '투명', previewBgLight: '라이트', previewBgDark: '다크', darkCheckWarning: '선택한 글자가 어두워서 다크모드에서 안 보일 수 있어요.', darkCheckAddStroke: '흰 외곽선 켜기',
    textColor: '글자 색', pickColor: '원하는 색 직접 고르기', textBg: '글자 배경', opacity: '불투명도', padding: '여백', corner: '모서리',
    stroke: '테두리', shadow: '그림자', blur: '흐림', horizontal: '가로', vertical: '세로', transparency: '투명도',
    align: '정렬', alignLeft: '좌', alignCenter: '가운데', alignRight: '우', alignTop: '상', alignBottom: '하',
    outputSpec: '출력 규격', outputDefault: '기본', outputOgqMain: 'OGQ 메인', outputOgqSticker: 'OGQ 스티커', outputOgqTab: 'OGQ 탭', outputOgqHint: 'OGQ 배포 규격 크기로 내보내요. 남는 공간은 배경으로 채워져요.', outputOgqOpaqueWarn: 'OGQ는 투명 배경이 필요해요. 배경을 투명으로 바꿔주세요.', background: '배경', bgTransparent: '투명', bgWhite: '화이트',
    eraseOriginal: '원문 지우기', eraseHintManual: '자동 정리가 어려운 배경이에요. 지울 영역을 직접 보정해주세요.', eraseHintAuto: '자동 정리 결과가 어색할 때만 직접 보정해주세요.',
    eraseTransparent: '투명 처리', eraseSolid: '배경색 채우기', bgColor: '배경색', cornerRound: '모서리 둥글기',
    eraseShapeRect: '사각형', eraseShapeBrush: '브러시', brushSize: '브러시 굵기', brushClear: '전체 지우기',
    posX: '가로 위치', posY: '세로 위치', sizeX: '가로 크기', sizeY: '세로 크기', aiLocalizationApplied: 'AI 로컬라이징이 적용됐어요.', download: '다운로드',
    saveStateSaved: '저장됨', saveStateSaving: '저장 중…', saveStateFailed: '저장 안 됨', saveFailedKept: '바꾼 내용은 이 화면에 남아 있어요.', editLanguage: '편집할 언어',
    frames: '이모티콘 목록', doneCount: '{n}개 중 {d}개 완료', canvasLabel: '그림', canvasView: '보기 방식', canvasEdit: '편집',
    hideMarks: '편집 표시 숨기기', zoom: '확대 비율', zoomIn: '확대', zoomOut: '축소', previousImage: '이전 이모티콘',
    nextImage: '다음 이모티콘', finishDownload: '저장할 파일 고르기', zipName: 'ZIP 파일 이름', saveZip: '전체 ZIP 저장', exportedImage: '저장할 이미지',
    ocrLabel: '인식한 문구', customTitle: '직접 쓰기', customInUse: '지금 쓰는 문구예요', imageGroup: '이미지', eraseTool: '도구',
    eraseFill: '채우기', resetStyle: '이 글자 편집 초기화', waitBubble: '잠깐만요!',
  },
  en: {
    aiEditor: 'AI Editor', backToDash: 'Back to dashboard', undo: 'Undo', redo: 'Redo',
    savePng: 'Save this image as PNG', making: 'Working…',
    statusDone: 'Done', statusEditing: 'Editing', statusWait: 'Waiting', deleteEmoji: 'Delete emoji',
    canvasOriginal: 'Original', original: 'Original',
    foundText: 'Text found', notFoundText: 'No text found', enterTextTitle: 'Type your own text',
    shortcutsHint: 'Shortcuts: ⌘/Ctrl+Z undo, ⌘/Ctrl+Shift+Z redo, ⌘/Ctrl+S save, arrow keys move text (Shift moves 10px)',
    hintManualBg: 'Complex backgrounds may need manual touch-up.', hintManualOcr: 'Please review the detected text first.', hintComposite: 'Translation is composited on the cleaned image.', hintDrag: 'Drag the text to move it; use the corner and top handles to adjust.', hintTextOverflowsOriginalArea: 'The text has drifted far from where the original caption was — it may cover the character.',
    autoFit: 'Auto-fit', autoFitAll: 'Auto-fit every emoticon', autoFitApplied: 'Auto-fit applied to {n} image(s)', autoFitUndone: 'Auto-fit undone', autoFitDone: 'Fit to the box', autoFitStillOverflows: 'Still overflows even at the smallest size. Please adjust it manually.', autoFitConfirmTitle: 'Auto-fit all images?', autoFitConfirmBody: 'The text size will be automatically adjusted to fit the box on every image. This may overwrite sizes you set manually.', autoFitConfirmAction: 'Apply', qaLoadFailed: 'Could not load the project from the QA result.', qaReturnBanner: 'From QA results', qaBackToResults: 'Back to QA results', qaReinspect: 'Re-inspect', qaInspecting: 'Re-inspecting…', qaPassed: 'Passed', qaStillFailing: 'Still has issues', qaInspectFailed: 'Re-inspection failed. Your edits are kept — please try again.', canvasAuto: 'Auto', canvasAutoChangedHint: 'You\'ve edited {n} highlighted region(s)', canvasAutoUnchangedHint: 'Still the AI recommendation — nothing edited yet', aiSuggestDisclosure: 'These are AI-generated suggestions — use them as a reference.', cultureRiskBadge: 'Review needed', cultureRiskTitle: 'This phrase may need review', cultureRiskAlternatives: 'Alternative phrasings', cultureRiskReasonLabel: 'Why did you pick this? (optional)', cultureRiskReasonPlaceholder: 'e.g. this reads more naturally in the target locale',
    tabTranslate: 'Translate', tabFont: 'Font', tabStyle: 'Style',
    ocrEditTitle: 'Edit text', ocrNeedCheck: 'Please check', ocrEditHint: 'Saving translates and cleans up only this image again.', ocrResave: 'Save and translate again', detectedCaptions: 'Found text', captionReview: 'Review', deleteCaption: 'Delete text', copyTextAll: 'Copy translated text', copyTextDone: 'Copied the translated text', copyTextEmpty: 'No translated text to copy', copyTextFailed: 'Copy failed. Please select and copy it manually.',
    translationMissing: 'Translation is missing. Retry or enter it yourself.', translationNeeded: 'Needs translation', retryTranslation: 'Retry translation', retryingTranslation: 'Translating…', reselectArea: 'Redraw area', addCaption: 'Add missing text', selectionHint: 'Drag over the text in the picture.', detectingArea: 'Reading the selected area…', detectedAreaTitle: 'Check detected text', confirmArea: 'Confirm & reprocess', cancelArea: 'Cancel',
    aiSuggest: 'Choose a translation', customPlaceholder: 'Type the text you want',
    font: 'Font', fontAiRec: 'AI pick matching the original', apply: 'Apply', recSuffix: 'recommended',
    weight: 'Weight', size: 'Size', rotation: 'Rotation',
    darkCheckTitle: 'Try a background', darkCheckHint: 'OGQ reviews whether stickers stay visible on dark screens. Switch to Dark to check. Only the preview changes, not the exported image.', previewBgTransparent: 'Transparent', previewBgLight: 'Light', previewBgDark: 'Dark', darkCheckWarning: 'The selected text is dark and may be hard to see in dark mode.', darkCheckAddStroke: 'Add white outline',
    textColor: 'Text color', pickColor: 'Pick a custom color', textBg: 'Text background', opacity: 'Opacity', padding: 'Padding', corner: 'Corner',
    stroke: 'Stroke', shadow: 'Shadow', blur: 'Blur', horizontal: 'X', vertical: 'Y', transparency: 'Transparency',
    align: 'Align', alignLeft: 'L', alignCenter: 'C', alignRight: 'R', alignTop: 'T', alignBottom: 'B',
    outputSpec: 'Output size', outputDefault: 'Default', outputOgqMain: 'OGQ Main', outputOgqSticker: 'OGQ Sticker', outputOgqTab: 'OGQ Tab', outputOgqHint: 'Exports at the OGQ publishing size. Leftover space is filled with the background.', outputOgqOpaqueWarn: 'OGQ requires a transparent background. Switch the background to transparent.', background: 'Background', bgTransparent: 'Transparent', bgWhite: 'White',
    eraseOriginal: 'Erase original', eraseHintManual: 'This background is hard to auto-clean. Please adjust the erase area.', eraseHintAuto: 'Only touch up if the auto result looks off.',
    eraseTransparent: 'Transparent', eraseSolid: 'Fill with color', bgColor: 'Fill color', cornerRound: 'Corner radius',
    eraseShapeRect: 'Rectangle', eraseShapeBrush: 'Brush', brushSize: 'Brush size', brushClear: 'Clear all',
    posX: 'X position', posY: 'Y position', sizeX: 'Width', sizeY: 'Height', aiLocalizationApplied: 'AI localization has been applied.', download: 'Download',
    saveStateSaved: 'Saved', saveStateSaving: 'Saving…', saveStateFailed: 'Not saved', saveFailedKept: 'Your changes are still on this screen.', editLanguage: 'Language to edit',
    frames: 'Emoticons', doneCount: '{d} of {n} done', canvasLabel: 'Artwork', canvasView: 'View', canvasEdit: 'Edit',
    hideMarks: 'Hide editing marks', zoom: 'Zoom level', zoomIn: 'Zoom in', zoomOut: 'Zoom out', previousImage: 'Previous emoticon',
    nextImage: 'Next emoticon', finishDownload: 'Choose files to save', zipName: 'ZIP file name', saveZip: 'Save all as ZIP', exportedImage: 'Image to save',
    ocrLabel: 'Detected text', customTitle: 'Write your own', customInUse: 'In use', imageGroup: 'Image', eraseTool: 'Tool',
    eraseFill: 'Fill', resetStyle: 'Reset this text', waitBubble: 'One moment!',
  },
  ja: {
    aiEditor: 'AIエディター', backToDash: 'ダッシュボードに戻る', undo: '元に戻す', redo: 'やり直し',
    savePng: 'この画像だけPNGで保存', making: '作成中…',
    statusDone: '完了', statusEditing: '編集中', statusWait: '待機', deleteEmoji: '絵文字を削除',
    canvasOriginal: '原本', original: '原本',
    foundText: 'テキストを検出しました', notFoundText: 'テキストが見つかりません', enterTextTitle: '文言を直接入力できます',
    shortcutsHint: 'ショートカット: ⌘/Ctrl+Z 元に戻す、⌘/Ctrl+Shift+Z やり直し、⌘/Ctrl+S 保存、矢印キーで文字を移動（Shiftは10px）',
    hintManualBg: '複雑な背景は手動調整が必要な場合があります。', hintManualOcr: '認識された文言をまず確認してください。', hintComposite: 'AIが整理した画像に翻訳を合成します。', hintDrag: 'テキストをドラッグして移動し、角と上のハンドルで調整してください。', hintTextOverflowsOriginalArea: 'テキストが元の文言の位置から大きく外れています — キャラクターを覆ってしまう可能性があります。',
    autoFit: '自動配置', autoFitAll: 'すべてのスタンプに自動配置を適用', autoFitApplied: '{n}枚の画像に自動配置を適用しました', autoFitUndone: '自動配置を元に戻しました', autoFitDone: 'ボックスに収まるよう配置しました', autoFitStillOverflows: '最小サイズでもボックスを超えています。手動で調整してください。', autoFitConfirmTitle: '全画像に自動配置しますか？', autoFitConfirmBody: 'すべての画像の文字サイズがボックスに合わせて自動調整されます。手動で調整した内容も上書きされる場合があります。', autoFitConfirmAction: '適用', qaLoadFailed: '検査結果から来たプロジェクトを読み込めませんでした。', qaReturnBanner: '検査結果から来ました', qaBackToResults: '検査結果に戻る', qaReinspect: '再検査', qaInspecting: '再検査中…', qaPassed: '合格しました', qaStillFailing: 'まだ問題が残っています', qaInspectFailed: '再検査に失敗しました。編集内容はそのまま残っているので、もう一度お試しください。', canvasAuto: '自動', canvasAutoChangedHint: '黄色い枠 {n}箇所を編集しました', canvasAutoUnchangedHint: 'まだAIのおすすめのままです — 編集していません', aiSuggestDisclosure: 'AIが生成したおすすめです。参考にして選べます。', cultureRiskBadge: '要確認', cultureRiskTitle: 'この文言は確認が必要かもしれません', cultureRiskAlternatives: '代替表現', cultureRiskReasonLabel: 'なぜこれを選びましたか？（任意）', cultureRiskReasonPlaceholder: '例：対象地域でより自然な表現だから',
    tabTranslate: '翻訳', tabFont: 'フォント', tabStyle: 'スタイル',
    ocrEditTitle: '文言を修正', ocrNeedCheck: '確認してください', ocrEditHint: '保存すると、この画像だけ翻訳と整理をやり直します。', ocrResave: '保存して再翻訳', detectedCaptions: '見つけた文言', captionReview: '要確認', deleteCaption: '文言を削除', copyTextAll: '翻訳テキストをコピー', copyTextDone: '翻訳テキストをコピーしました', copyTextEmpty: 'コピーできる翻訳テキストがありません', copyTextFailed: 'コピーに失敗しました。手動で選択してコピーしてください。',
    translationMissing: '翻訳がありません。再試行するか直接入力してください。', translationNeeded: '翻訳が必要', retryTranslation: '翻訳を再試行', retryingTranslation: '翻訳中…', reselectArea: '範囲を再指定', addCaption: '抜けた文言を追加', selectionHint: '画像の文言がある場所をドラッグしてください。', detectingArea: '選択範囲を読み取っています…', detectedAreaTitle: '検出文言を確認', confirmArea: '確定して再処理', cancelArea: 'キャンセル',
    aiSuggest: '翻訳を選ぶ', customPlaceholder: '入力したい文言を書いてください',
    font: 'フォント', fontAiRec: '原本の書体に合うAIおすすめ', apply: '適用', recSuffix: 'おすすめ',
    weight: '太さ', size: 'サイズ', rotation: '回転',
    darkCheckTitle: '背景を変えて見る', darkCheckHint: 'OGQは暗い画面でも見やすいかを審査します。ダークに切り替えて確認してください。変わるのはプレビューだけで、書き出す画像はそのままです。', previewBgTransparent: '透明', previewBgLight: 'ライト', previewBgDark: 'ダーク', darkCheckWarning: '選択した文字が暗いため、ダークモードでは見えにくい可能性があります。', darkCheckAddStroke: '白いフチを付ける',
    textColor: '文字色', pickColor: '好きな色を選ぶ', textBg: '文字背景', opacity: '不透明度', padding: '余白', corner: '角',
    stroke: '縁取り', shadow: '影', blur: 'ぼかし', horizontal: '横', vertical: '縦', transparency: '透明度',
    align: '配置', alignLeft: '左', alignCenter: '中央', alignRight: '右', alignTop: '上', alignBottom: '下',
    outputSpec: '出力サイズ', outputDefault: '標準', outputOgqMain: 'OGQ メイン', outputOgqSticker: 'OGQ スタンプ', outputOgqTab: 'OGQ タブ', outputOgqHint: 'OGQ 配信規格のサイズで書き出します。余った部分は背景で埋められます。', outputOgqOpaqueWarn: 'OGQ には透明な背景が必要です。背景を透明にしてください。', background: '背景', bgTransparent: '透明', bgWhite: '白',
    eraseOriginal: '原文消去', eraseHintManual: '自動整理が難しい背景です。消す領域を直接調整してください。', eraseHintAuto: '自動整理の結果が不自然なときだけ調整してください。',
    eraseTransparent: '透明処理', eraseSolid: '背景色で塗る', bgColor: '背景色', cornerRound: '角の丸み',
    eraseShapeRect: '四角形', eraseShapeBrush: 'ブラシ', brushSize: 'ブラシの太さ', brushClear: 'すべて消去',
    posX: '横位置', posY: '縦位置', sizeX: '横サイズ', sizeY: '縦サイズ', aiLocalizationApplied: 'AIローカライズを適用しました。', download: 'ダウンロード',
    saveStateSaved: '保存済み', saveStateSaving: '保存中…', saveStateFailed: '未保存', saveFailedKept: '変更した内容はこの画面に残っています。', editLanguage: '編集する言語',
    frames: 'スタンプ一覧', doneCount: '{n}個中{d}個完了', canvasLabel: '画像', canvasView: '表示方法', canvasEdit: '編集',
    hideMarks: '編集の枠を隠す', zoom: '表示倍率', zoomIn: '拡大', zoomOut: '縮小', previousImage: '前のスタンプ',
    nextImage: '次のスタンプ', finishDownload: '保存するファイルを選ぶ', zipName: 'ZIPファイル名', saveZip: 'すべてZIPで保存', exportedImage: '保存する画像',
    ocrLabel: '認識した文言', customTitle: '自分で書く', customInUse: '使用中の文言です', imageGroup: '画像', eraseTool: 'ツール',
    eraseFill: '塗り方', resetStyle: 'この文字の編集をリセット', waitBubble: '少々お待ちを！',
  },
  zh: {
    aiEditor: 'AI 编辑器', backToDash: '返回仪表板', undo: '撤销', redo: '重做',
    savePng: '仅将此图保存为 PNG', making: '生成中…',
    statusDone: '完成', statusEditing: '编辑中', statusWait: '等待', deleteEmoji: '删除表情包',
    canvasOriginal: '原图', original: '原图',
    foundText: '已找到文字', notFoundText: '未找到文字', enterTextTitle: '直接输入文字',
    shortcutsHint: '快捷键：⌘/Ctrl+Z 撤销，⌘/Ctrl+Shift+Z 重做，⌘/Ctrl+S 保存，方向键移动文字（Shift 为 10px）',
    hintManualBg: '复杂背景可能需要手动修整。', hintManualOcr: '请先确认识别到的文字。', hintComposite: '在 AI 整理后的图片上合成翻译。', hintDrag: '拖动文字移动，用四角和顶部手柄调整。', hintTextOverflowsOriginalArea: '文字偏离原文位置太多 —— 可能会遮住角色。',
    autoFit: '自动排版', autoFitAll: '对所有表情应用自动排版', autoFitApplied: '已对 {n} 张图片应用自动排版', autoFitUndone: '已撤销自动排版', autoFitDone: '已适配到框内', autoFitStillOverflows: '即使用最小字号仍超出框，请手动调整。', autoFitConfirmTitle: '要对全部图片应用自动排版吗？', autoFitConfirmBody: '所有图片的文字大小都会自动调整以适配框。可能会覆盖你手动调整过的内容。', autoFitConfirmAction: '应用', qaLoadFailed: '未能加载来自检查结果的项目。', qaReturnBanner: '来自检查结果', qaBackToResults: '返回检查结果', qaReinspect: '重新检查', qaInspecting: '正在重新检查…', qaPassed: '已通过', qaStillFailing: '仍有问题', qaInspectFailed: '重新检查失败。编辑内容已保留，请重试。', canvasAuto: '自动', canvasAutoChangedHint: '已修改 {n} 处高亮区域', canvasAutoUnchangedHint: '仍是 AI 推荐 —— 还没有修改过', aiSuggestDisclosure: '这是 AI 生成的推荐，仅供参考选择。', cultureRiskBadge: '需确认', cultureRiskTitle: '这句话可能需要确认', cultureRiskAlternatives: '备选表达', cultureRiskReasonLabel: '为什么选择这个？（可选）', cultureRiskReasonPlaceholder: '例如：在目标地区这样表达更自然',
    tabTranslate: '翻译', tabFont: '字体', tabStyle: '样式',
    ocrEditTitle: '修改文字', ocrNeedCheck: '请确认', ocrEditHint: '保存后只会重新翻译并整理这张图片。', ocrResave: '保存并重新翻译', detectedCaptions: '找到的文字', captionReview: '需确认', deleteCaption: '删除文字', copyTextAll: '复制翻译文字', copyTextDone: '已复制翻译文字', copyTextEmpty: '没有可复制的翻译文字', copyTextFailed: '复制失败，请手动选中后复制。',
    translationMissing: '翻译缺失，请重试或直接输入。', translationNeeded: '需要翻译', retryTranslation: '重试翻译', retryingTranslation: '翻译中…', reselectArea: '重新框选', addCaption: '添加遗漏文字', selectionHint: '请在图片上拖动选中文字所在位置。', detectingArea: '正在识别所选区域…', detectedAreaTitle: '确认识别文字', confirmArea: '确认并重新处理', cancelArea: '取消',
    aiSuggest: '选择翻译', customPlaceholder: '输入你想要的文字',
    font: '字体', fontAiRec: '与原字体相配的 AI 推荐', apply: '应用', recSuffix: '推荐',
    weight: '粗细', size: '大小', rotation: '旋转',
    darkCheckTitle: '切换背景预览', darkCheckHint: 'OGQ 会审核表情在深色屏幕上是否清晰可见。请切换到深色进行确认。只有预览会变化，导出的图片不变。', previewBgTransparent: '透明', previewBgLight: '浅色', previewBgDark: '深色', darkCheckWarning: '所选文字颜色较深，在深色模式下可能看不清。', darkCheckAddStroke: '添加白色描边',
    textColor: '文字颜色', pickColor: '自选颜色', textBg: '文字背景', opacity: '不透明度', padding: '内边距', corner: '圆角',
    stroke: '描边', shadow: '阴影', blur: '模糊', horizontal: '横', vertical: '纵', transparency: '透明度',
    align: '对齐', alignLeft: '左', alignCenter: '居中', alignRight: '右', alignTop: '上', alignBottom: '下',
    outputSpec: '输出规格', outputDefault: '默认', outputOgqMain: 'OGQ 主图', outputOgqSticker: 'OGQ 贴图', outputOgqTab: 'OGQ 标签', outputOgqHint: '按 OGQ 发布规格的尺寸导出，多出的空间会用背景填充。', outputOgqOpaqueWarn: 'OGQ 需要透明背景，请将背景改为透明。', background: '背景', bgTransparent: '透明', bgWhite: '白色',
    eraseOriginal: '擦除原文', eraseHintManual: '此背景难以自动清理，请手动调整擦除区域。', eraseHintAuto: '仅当自动清理效果不佳时再手动调整。',
    eraseTransparent: '透明处理', eraseSolid: '填充背景色', bgColor: '背景色', cornerRound: '圆角程度',
    eraseShapeRect: '矩形', eraseShapeBrush: '画笔', brushSize: '画笔粗细', brushClear: '全部清除',
    posX: '横向位置', posY: '纵向位置', sizeX: '横向大小', sizeY: '纵向大小', aiLocalizationApplied: '已应用 AI 本地化。', download: '下载',
    saveStateSaved: '已保存', saveStateSaving: '保存中…', saveStateFailed: '未保存', saveFailedKept: '修改的内容仍保留在此页面。', editLanguage: '编辑语言',
    frames: '表情列表', doneCount: '共{n}个，已完成{d}个', canvasLabel: '图片', canvasView: '查看方式', canvasEdit: '编辑',
    hideMarks: '隐藏编辑标记', zoom: '缩放比例', zoomIn: '放大', zoomOut: '缩小', previousImage: '上一个表情',
    nextImage: '下一个表情', finishDownload: '选择要保存的文件', zipName: 'ZIP 文件名', saveZip: '全部保存为 ZIP', exportedImage: '要保存的图片',
    ocrLabel: '识别的文字', customTitle: '自己输入', customInUse: '正在使用', imageGroup: '图片', eraseTool: '工具',
    eraseFill: '填充方式', resetStyle: '重置此文字的编辑', waitBubble: '请稍等！',
  },
}
