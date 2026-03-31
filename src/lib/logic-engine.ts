
export type NodeType = 'variable' | 'unary' | 'binary';

export interface LogicNode {
  type: NodeType;
  value: string;
  left?: LogicNode;
  right?: LogicNode;
}

export class Parser {
  private tokens: string[];
  private pos: number = 0;

  constructor(input: string) {
    this.tokens = [...input].filter(c => c !== ' ');
  }

  private peek() {
    return this.tokens[this.pos] || null;
  }

  private consume() {
    return this.tokens[this.pos++];
  }

  parse(): LogicNode {
    const node = this.parseBiconditional();
    if (this.peek()) {
      throw new Error('Unexpected character: ' + this.peek());
    }
    return node;
  }

  private parseBiconditional(): LogicNode {
    let left = this.parseImplication();
    while (this.peek() === '≡') {
      this.consume();
      left = { type: 'binary', value: '≡', left, right: this.parseImplication() };
    }
    return left;
  }

  private parseImplication(): LogicNode {
    let left = this.parseOr();
    while (this.peek() === '⊃') {
      this.consume();
      left = { type: 'binary', value: '⊃', left, right: this.parseOr() };
    }
    return left;
  }

  private parseOr(): LogicNode {
    let left = this.parseAnd();
    while (this.peek() === '∨' || this.peek() === 'v') {
      this.consume();
      left = { type: 'binary', value: '∨', left, right: this.parseAnd() };
    }
    return left;
  }

  private parseAnd(): LogicNode {
    let left = this.parseNot();
    while (this.peek() === '•') {
      this.consume();
      left = { type: 'binary', value: '•', left, right: this.parseNot() };
    }
    return left;
  }

  private parseNot(): LogicNode {
    if (this.peek() === '~') {
      this.consume();
      return { type: 'unary', value: '~', right: this.parseNot() };
    }
    return this.parseAtom();
  }

  private parseAtom(): LogicNode {
    const token = this.peek();
    if (!token) throw new Error('Unexpected end of expression');

    if ('PQRS'.includes(token)) {
      this.consume();
      return { type: 'variable', value: token };
    }

    if (token === '(') {
      this.consume();
      const node = this.parseBiconditional();
      if (this.peek() !== ')') {
        throw new Error('Missing closing parenthesis');
      }
      this.consume();
      return node;
    }

    throw new Error('Unexpected character: ' + token);
  }
}

export function evaluate(node: LogicNode, env: Record<string, boolean>): boolean {
  if (node.type === 'variable') {
    return env[node.value];
  }
  if (node.type === 'unary') {
    if (node.value === '~') return !evaluate(node.right!, env);
  }
  if (node.type === 'binary') {
    const left = evaluate(node.left!, env);
    const right = evaluate(node.right!, env);
    switch (node.value) {
      case '•': return left && right;
      case '∨': return left || right;
      case 'v': return left || right;
      case '⊃': return !left || right;
      case '≡': return left === right;
    }
  }
  return false;
}

export function nodeToString(node: LogicNode): string {
  if (node.type === 'variable') return node.value;
  if (node.type === 'unary') return `~${nodeToParenString(node.right!)}`;
  return `${nodeToParenString(node.left!)}${node.value}${nodeToParenString(node.right!)}`;
}

function nodeToParenString(node: LogicNode): string {
  if (node.type === 'variable') return node.value;
  const s = nodeToString(node);
  return node.type === 'binary' ? `(${s})` : s;
}

export function getSubExpressions(node: LogicNode): LogicNode[] {
  if (node.type === 'variable') return [];
  const children = node.type === 'unary' 
    ? getSubExpressions(node.right!) 
    : [...getSubExpressions(node.left!), ...getSubExpressions(node.right!)];
  
  return [...children, node];
}

export function getUniqueSubExpressions(node: LogicNode, vars: string[]): { label: string, node: LogicNode }[] {
  const subs = getSubExpressions(node);
  const seen = new Set(vars);
  const result: { label: string, node: LogicNode }[] = [];

  for (const sub of subs) {
    const label = nodeToString(sub);
    if (!seen.has(label)) {
      seen.add(label);
      result.push({ label, node: sub });
    }
  }
  return result;
}
