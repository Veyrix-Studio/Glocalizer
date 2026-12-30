import type { SiteLang } from './translations'

/** 앱 창 데모와 "작업 과정" 카드가 함께 쓰는 기능 순서 */
export type LandingFeature = 'create' | 'caption' | 'localize' | 'review'

type LandingCopy = {
  heroDescription: string
  heroCta: string
  scrollLabel: string
  /** 앱 창에서 보여 주는 기능에 맞춰 제목이 바뀐다. */
  headline: Record<LandingFeature, { noun: string; verb: string }>
  demo: {
    navLabel: string
    nav: Record<LandingFeature, string>
    pause: string
    play: string
    titles: { home: string; work: string; done: string }
    question: string
    placeholder: string
    say: string
    make: string
    drawing: string
    captionHeading: string
    translationHeading: string
    specHeading: string
    specs: [label: string, value: string][]
    passed: string
    languages: { ko: string; en: string; ja: string }
    recent: [name: string, status: string][]
    works: string
    archive: string
  }
  workflowTitle: string
  workflowDescription: string
  workflowNavLabel: string
  workflowPause: string
  workflowPlay: string
  scenes: Record<LandingFeature, { title: string; description: string; linkLabel: string }>
}

export const landingCopy: Record<SiteLang, LandingCopy> = {
  ko: {
    heroDescription: '이모티콘 생성부터 현지화, 출시 전 검토까지 한곳에서 할 수 있어요.',
    heroCta: '워크스페이스 열기',
    scrollLabel: '둘러보기',
    headline: {
      create: { noun: '이모티콘을', verb: '만드세요' },
      caption: { noun: '어울리는 문구를', verb: 'AI로 추천받으세요' },
      localize: { noun: '이모티콘을', verb: '현지화하세요' },
      review: { noun: '이모티콘을', verb: '검토하세요' },
    },
    demo: {
      navLabel: '데모에서 볼 기능',
      nav: { create: '생성', caption: '문구 추천', localize: '현지화', review: '검토' },
      pause: '데모 멈추기',
      play: '데모 재생',
      titles: { home: '새 이모티콘', work: '인사하는 햄스터', done: '3개 언어 검토 완료' },
      question: '어떤 캐릭터를 만들까요?',
      placeholder: '표정과 동작을 적어 주세요',
      say: '손을 흔들며 반갑게 인사하는 햄스터',
      make: '만들기',
      drawing: '그리는 중',
      captionHeading: '어울리는 문구',
      translationHeading: '번역 고르기',
      specHeading: 'OGQ 규격',
      specs: [['이미지 크기', '740×640'], ['파일 용량', '1MB 이하'], ['투명 배경', 'PNG']],
      passed: '규격 통과',
      languages: { ko: '한국어', en: '영어', ja: '일본어' },
      recent: [['한국어 인사 모음', '완료'], ['영어 인사 모음', '번역하는 중'], ['일본어 인사 모음', '2개 확인 필요']],
      works: '작업',
      archive: '보관함',
    },
    workflowTitle: '이모티콘 작업 과정',
    workflowDescription: '필요한 단계부터 시작할 수 있어요.',
    workflowNavLabel: '작업 과정 단계',
    workflowPause: '영상 멈추기',
    workflowPlay: '영상 재생',
    scenes: {
      create: { title: '이모티콘 생성', description: '캐릭터와 표정을 글로 설명하면 이모티콘이 만들어져요.', linkLabel: '생성 시작하기' },
      localize: { title: '다국어 현지화', description: '한국어 문구를 영어·일본어·중국어로 바꿔요.', linkLabel: '현지화 시작하기' },
      caption: { title: 'AI 문구 추천', description: '문구 없는 이모티콘도 AI가 표정과 동작을 보고 한국어 문구를 추천해요.', linkLabel: '문구 추천받기' },
      review: { title: '출시 전 검토', description: 'OGQ 규격과 이미지·문구를 확인해요.', linkLabel: '검토 시작하기' },
    },
  },
  en: {
    heroDescription: 'Create stickers, localize captions and review before release, all in one place.',
    heroCta: 'Open workspace',
    scrollLabel: 'Explore',
    headline: {
      create: { noun: 'Your stickers', verb: 'Create them' },
      caption: { noun: 'Your stickers', verb: 'Caption them with AI' },
      localize: { noun: 'Your stickers', verb: 'Localize them' },
      review: { noun: 'Your stickers', verb: 'Review them' },
    },
    demo: {
      navLabel: 'Features in this demo',
      nav: { create: 'Create', caption: 'Captions', localize: 'Localize', review: 'Review' },
      pause: 'Pause demo',
      play: 'Play demo',
      titles: { home: 'New stickers', work: 'Hello hamster', done: '3 languages reviewed' },
      question: 'What character should we make?',
      placeholder: 'Describe the expression and pose',
      say: 'A hamster waving a cheerful hello',
      make: 'Create',
      drawing: 'Drawing',
      captionHeading: 'Suggested captions',
      translationHeading: 'Pick a translation',
      specHeading: 'OGQ specs',
      specs: [['Image size', '740×640'], ['File size', 'Up to 1MB'], ['Transparent', 'PNG']],
      passed: 'Specs passed',
      languages: { ko: 'Korean', en: 'English', ja: 'Japanese' },
      recent: [['Korean greetings', 'Done'], ['English greetings', 'Translating'], ['Japanese greetings', '2 to check']],
      works: 'Projects',
      archive: 'Archive',
    },
    workflowTitle: 'The sticker workflow',
    workflowDescription: 'Start with the step you need.',
    workflowNavLabel: 'Workflow steps',
    workflowPause: 'Pause video',
    workflowPlay: 'Play video',
    scenes: {
      create: { title: 'Sticker creation', description: 'Generate stickers from character and expression descriptions.', linkLabel: 'Start creating' },
      localize: { title: 'Caption localization', description: 'Adapt Korean captions into English, Japanese and Chinese.', linkLabel: 'Start localizing' },
      caption: { title: 'AI caption suggestions', description: 'AI reads the expression and pose, then suggests a Korean caption for stickers with no text.', linkLabel: 'Get suggestions' },
      review: { title: 'Pre-release review', description: 'Check OGQ specifications, images and captions.', linkLabel: 'Start reviewing' },
    },
  },
  ja: {
    heroDescription: 'スタンプの生成からローカライズ、公開前チェックまで、一か所でできます。',
    heroCta: 'ワークスペースを開く',
    scrollLabel: '見る',
    headline: {
      create: { noun: 'スタンプを', verb: '生成しましょう' },
      caption: { noun: 'ぴったりの文言を', verb: 'AIで見つけましょう' },
      localize: { noun: 'スタンプを', verb: '翻訳しましょう' },
      review: { noun: 'スタンプを', verb: '確認しましょう' },
    },
    demo: {
      navLabel: 'デモで見る機能',
      nav: { create: '生成', caption: '文言提案', localize: '翻訳', review: 'チェック' },
      pause: 'デモを止める',
      play: 'デモを再生',
      titles: { home: '新しいスタンプ', work: 'あいさつするハムスター', done: '3言語のチェック完了' },
      question: 'どんなキャラクターを作りますか？',
      placeholder: '表情と動作を書いてください',
      say: '手を振って元気にあいさつするハムスター',
      make: '作る',
      drawing: '描いています',
      captionHeading: 'ぴったりの文言',
      translationHeading: '翻訳を選ぶ',
      specHeading: 'OGQの規格',
      specs: [['画像サイズ', '740×640'], ['ファイル容量', '1MB以下'], ['透過背景', 'PNG']],
      passed: '規格クリア',
      languages: { ko: '韓国語', en: '英語', ja: '日本語' },
      recent: [['韓国語のあいさつ', '完了'], ['英語のあいさつ', '翻訳中'], ['日本語のあいさつ', '2件を確認']],
      works: '作業',
      archive: '保管箱',
    },
    workflowTitle: 'スタンプの制作手順',
    workflowDescription: '必要なステップから始められます。',
    workflowNavLabel: '制作手順のステップ',
    workflowPause: '動画を止める',
    workflowPlay: '動画を再生',
    scenes: {
      create: { title: 'スタンプ生成', description: 'キャラクターと表情の説明からスタンプを生成します。', linkLabel: '生成を始める' },
      localize: { title: '多言語ローカライズ', description: '韓国語の文言を英語・日本語・中国語に変換します。', linkLabel: 'ローカライズを始める' },
      caption: { title: 'AI文言の提案', description: '文言のないスタンプも、AIが表情と動作を分析して韓国語の文言を提案します。', linkLabel: '文言を提案してもらう' },
      review: { title: '公開前チェック', description: 'OGQの規格と画像・文言を確認します。', linkLabel: 'チェックを始める' },
    },
  },
  zh: {
    heroDescription: '从表情生成、多语言本地化到发布前检查，都在同一处完成。',
    heroCta: '打开工作区',
    scrollLabel: '浏览',
    headline: {
      create: { noun: '你的表情', verb: '开始生成' },
      caption: { noun: '合适的文案', verb: '由 AI 推荐' },
      localize: { noun: '你的表情', verb: '翻译成多语言' },
      review: { noun: '你的表情', verb: '发布前检查' },
    },
    demo: {
      navLabel: '演示中的功能',
      nav: { create: '生成', caption: '文案推荐', localize: '本地化', review: '检查' },
      pause: '暂停演示',
      play: '播放演示',
      titles: { home: '新表情', work: '打招呼的仓鼠', done: '3种语言检查完成' },
      question: '想做什么样的角色？',
      placeholder: '请描述表情和动作',
      say: '挥着手开心打招呼的仓鼠',
      make: '生成',
      drawing: '正在绘制',
      captionHeading: '合适的文案',
      translationHeading: '选择译文',
      specHeading: 'OGQ规格',
      specs: [['图片尺寸', '740×640'], ['文件大小', '1MB以内'], ['透明背景', 'PNG']],
      passed: '符合规格',
      languages: { ko: '韩语', en: '英语', ja: '日语' },
      recent: [['韩语问候合集', '已完成'], ['英语问候合集', '正在翻译'], ['日语问候合集', '2张待确认']],
      works: '项目',
      archive: '收藏库',
    },
    workflowTitle: '表情制作流程',
    workflowDescription: '从需要的步骤开始。',
    workflowNavLabel: '制作流程步骤',
    workflowPause: '暂停视频',
    workflowPlay: '播放视频',
    scenes: {
      create: { title: '表情生成', description: '根据角色和表情描述生成图片。', linkLabel: '开始生成' },
      localize: { title: '多语言本地化', description: '将韩语文案转换为英语、日语和中文。', linkLabel: '开始本地化' },
      caption: { title: 'AI文案推荐', description: '没有文字的表情也没关系，AI会分析表情和动作，推荐合适的韩语文案。', linkLabel: '获取文案推荐' },
      review: { title: '发布前检查', description: '检查OGQ规格、图片和文案。', linkLabel: '开始检查' },
    },
  },
}
