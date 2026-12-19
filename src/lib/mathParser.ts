type Token =
  | { type: 'number'; value: number }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '%' | '^' }
  | { type: 'paren'; value: '(' | ')' }
  | { type: 'sqrt' };

function tokenize(input: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (input.startsWith('SQRT', i)) {
      tokens.push({ type: 'sqrt' });
      i += 4;
      continue;
    }

    if (input.startsWith('**', i)) {
      tokens.push({ type: 'op', value: '^' });
      i += 2;
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '%' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }

    if (ch === '(' || ch === ')') {
      tokens.push({ type: 'paren', value: ch });
      i += 1;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === '.') {
          dotCount += 1;
          if (dotCount > 1) return null;
        }
        numStr += input[i];
        i += 1;
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) return null;
      tokens.push({ type: 'number', value });
      continue;
    }

    return null;
  }

  return tokens;
}

class Parser {
  private pos = 0;

  constructor(private readonly tokens: Token[]) {}

  parse(): number | null {
    if (this.tokens.length === 0) return null;
    const value = this.parseExpression();
    if (this.pos !== this.tokens.length) return null;
    return Number.isFinite(value) ? value : null;
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(): Token | undefined {
    const token = this.tokens[this.pos];
    this.pos += 1;
    return token;
  }

  private parseExpression(): number {
    let left = this.parseTerm();
    while (true) {
      const tok = this.peek();
      if (tok && tok.type === 'op' && (tok.value === '+' || tok.value === '-')) {
        this.consume();
        const right = this.parseTerm();
        left = tok.value === '+' ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  private parseTerm(): number {
    let left = this.parsePower();
    while (true) {
      const tok = this.peek();
      if (tok && tok.type === 'op' && (tok.value === '*' || tok.value === '/' || tok.value === '%')) {
        this.consume();
        const right = this.parsePower();
        if (tok.value === '*') left *= right;
        else if (tok.value === '/') {
          if (right === 0) return Number.NaN;
          left /= right;
        } else {
          if (right === 0) return Number.NaN;
          left %= right;
        }
      } else {
        break;
      }
    }
    return left;
  }

  private parsePower(): number {
    const base = this.parseUnary();
    const tok = this.peek();
    if (tok && tok.type === 'op' && tok.value === '^') {
      this.consume();
      const exponent = this.parsePower();
      return Math.pow(base, exponent);
    }
    return base;
  }

  private parseUnary(): number {
    const tok = this.peek();
    if (tok && tok.type === 'op' && (tok.value === '+' || tok.value === '-')) {
      this.consume();
      const val = this.parseUnary();
      return tok.value === '-' ? -val : val;
    }
    if (tok && tok.type === 'sqrt') {
      this.consume();
      const next = this.peek();
      let val: number;
      if (next && next.type === 'paren' && next.value === '(') {
        val = this.parsePrimary();
      } else {
        val = this.parseUnary();
      }
      if (val < 0) return Number.NaN;
      return Math.sqrt(val);
    }
    return this.parsePrimary();
  }

  private parsePrimary(): number {
    const tok = this.consume();
    if (!tok) return Number.NaN;

    if (tok.type === 'number') {
      return tok.value;
    }

    if (tok.type === 'paren' && tok.value === '(') {
      const val = this.parseExpression();
      const closing = this.consume();
      if (!closing || closing.type !== 'paren' || closing.value !== ')') {
        return Number.NaN;
      }
      return val;
    }

    return Number.NaN;
  }
}

export function evaluateTurkishMath(raw: string): number | null {
  const normalized = raw
    .toLocaleLowerCase('tr-TR')
    .replace(/\b(kaç\s*eder|kaçtır|nedir|hesapla|sonuç|sonucu|eşittir)\b/g, ' ')
    .replace(/çarpı|kere|×/g, '*')
    .replace(/(\d)\s*[xX]\s*(\d)/g, '$1 * $2')
    .replace(/bölü|÷/g, '/')
    .replace(/artı/g, '+')
    .replace(/eksi/g, '-')
    .replace(/üssü/g, '**')
    .replace(/\^/g, '**')
    .replace(/,/g, '.')
    .replace(/karekökü|karekök|sqrt/g, 'SQRT')
    .replace(/[^0-9+\-*/().%\sSQRT^]/g, '')
    .trim();

  if (!/[0-9]/.test(normalized)) return null;
  if (!/[+\-*/%^]|SQRT/.test(normalized)) return null;

  // Reject bare wordy queries that only contain a single hyphenated number like "1990-yılı"
  const tokens = tokenize(normalized);
  if (!tokens || tokens.length < 2) return null;

  const hasOperator = tokens.some((t) => t.type === 'op' || t.type === 'sqrt');
  if (!hasOperator) return null;

  const parser = new Parser(tokens);
  const result = parser.parse();
  if (result === null || !Number.isFinite(result)) return null;

  return Number.isInteger(result) ? result : parseFloat(result.toFixed(6));
}
