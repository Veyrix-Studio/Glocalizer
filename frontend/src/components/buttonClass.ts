export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger'
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg'

const variantClass: Record<ButtonVariant, string> = {
  primary: 'border-transparent bg-action text-on-action enabled:hover:opacity-85',
  secondary: 'border-line bg-card text-ink enabled:hover:bg-hover',
  outline: 'border-line bg-card text-ink enabled:hover:bg-hover',
  ghost: 'border-transparent bg-transparent text-sub enabled:hover:bg-hover enabled:hover:text-ink',
  danger: 'border-transparent bg-danger text-on-action enabled:hover:opacity-85',
}

const sizeClass: Record<ButtonSize, string> = {
  xs: 'min-h-11 px-2 py-2 text-sm rounded-small',
  sm: 'min-h-11 px-3.5 py-2 text-sm rounded-small',
  md: 'min-h-12 px-5 py-2.5 text-[15px] rounded-control',
  lg: 'min-h-14 px-7 py-3 text-base rounded-control',
}

/** 버튼 모양의 기준. <button>은 Button 컴포넌트를 쓰고, 링크처럼 다른 태그일 때만 직접 부른다. */
export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className = '') {
  return `inline-flex items-center justify-center gap-2 border studio-button text-center leading-snug font-semibold transition-[color,background-color,border-color,opacity,scale] enabled:active:scale-[0.97] motion-reduce:enabled:active:scale-100 disabled:cursor-not-allowed disabled:border-transparent disabled:bg-surface disabled:text-sub ${variantClass[variant]} ${sizeClass[size]} ${className}`
}
