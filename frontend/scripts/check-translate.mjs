// 조건에 따라 나타나는 요소 바로 뒤에 글자를 그대로 두지 않았는지 확인한다.
// 번역기가 글자 노드를 바꾸면, React가 그 앞에 요소를 끼울 때 화면이 죽는다(insertBefore NotFoundError).
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = fileURLToPath(new URL('..', import.meta.url))
const config = ts.readConfigFile(`${root}tsconfig.app.json`, ts.sys.readFile).config
const { fileNames, options } = ts.parseJsonConfigFileContent(config, ts.sys, root)
const program = ts.createProgram(fileNames, options)
const checker = program.getTypeChecker()

const unwrap = (node) => (ts.isParenthesizedExpression(node) ? unwrap(node.expression) : node)
const isElement = (node) => ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isJsxFragment(node)

/** `{a && <X />}`와 `{a ? <X /> : <Y />}`처럼 나중에 새 요소가 끼어드는 자리. */
function appears(child) {
  if (!ts.isJsxExpression(child) || !child.expression) return false
  const expression = unwrap(child.expression)
  if (ts.isBinaryExpression(expression) && expression.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) return isElement(unwrap(expression.right))
  if (ts.isConditionalExpression(expression)) return isElement(unwrap(expression.whenTrue)) || isElement(unwrap(expression.whenFalse))
  return false
}

const TEXT = ts.TypeFlags.StringLike | ts.TypeFlags.NumberLike
const EMPTY = ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.BooleanLike
const LOGICAL = [ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken]

/** 이 식이 글자를 그대로 그릴 수 있는지 갈래마다 본다. ReactNode처럼 요소도 올 수 있는 값은 가를 수 없어 뺀다. */
function rendersText(node) {
  const expression = unwrap(node)
  if (isElement(expression)) return false
  if (ts.isConditionalExpression(expression)) return rendersText(expression.whenTrue) || rendersText(expression.whenFalse)
  if (ts.isBinaryExpression(expression)) {
    if (expression.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) return rendersText(expression.right)
    if (LOGICAL.includes(expression.operatorToken.kind)) return rendersText(expression.left) || rendersText(expression.right)
  }
  const type = checker.getTypeAtLocation(expression)
  const parts = (type.isUnion() ? type.types : [type]).filter((part) => !(part.flags & EMPTY))
  return parts.length > 0 && parts.every((part) => part.flags & TEXT)
}

const isText = (child) => (ts.isJsxText(child) ? !child.containsOnlyTriviaWhiteSpaces : ts.isJsxExpression(child) && Boolean(child.expression) && rendersText(child.expression))
// 값에 따라 아무것도 안 그릴 수 있는 자리. 끼워 넣는 기준은 그 다음 형제가 된다.
const mayBeAbsent = (child) => ts.isJsxExpression(child) && !rendersText(child.expression)

const found = []
for (const file of program.getSourceFiles()) {
  if (!file.fileName.endsWith('.tsx') || file.fileName.includes('/node_modules/')) continue
  const visit = (node) => {
    if (ts.isJsxElement(node) || ts.isJsxFragment(node)) {
      const children = node.children.filter((child) => !(ts.isJsxText(child) && child.containsOnlyTriviaWhiteSpaces) && !(ts.isJsxExpression(child) && !child.expression))
      children.forEach((child, index) => {
        if (!appears(child)) return
        for (const next of children.slice(index + 1)) {
          if (isText(next)) found.push(`${file.fileName.slice(root.length)}:${file.getLineAndCharacterOfPosition(next.getStart()).line + 1}`)
          if (isText(next) || !mayBeAbsent(next)) break
        }
      })
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
}

assert.ok(program.getSourceFiles().some((file) => file.fileName.endsWith('/src/pages/Dashboard.tsx')), '검사할 화면 파일을 읽지 못했습니다')
assert.deepEqual(found, [], `글자를 <span>으로 감싸 주세요:\n${found.join('\n')}`)
console.log('translate check passed')
