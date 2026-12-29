/** 허용하지 않은 origin의 요청. 응답은 500 그대로지만, 아무나 만들 수 있어 오류 수집에서는 뺀다. */
export class DisallowedOriginError extends Error {
  constructor() {
    super('허용되지 않은 frontend origin입니다.');
    this.name = 'DisallowedOriginError';
  }
}
