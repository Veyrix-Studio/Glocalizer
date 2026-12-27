import type { NoticeCategory } from '../store/SiteStatusContext'

/** 공지 문구를 번역하지 않으므로 앞에 붙는 종류 이름도 한국어만 둔다. */
export const NOTICE_CATEGORY_LABELS: Record<NoticeCategory, string> = { info: '안내', update: '업데이트', event: '이벤트', caution: '주의' }
